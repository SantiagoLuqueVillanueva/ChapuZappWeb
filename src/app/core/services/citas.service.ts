import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, concatMap, from, map, switchMap, toArray } from 'rxjs';
import { environment } from '../../../environments/environment';
import { aTextoDia, sumarDias } from '../../features/agenda/fechas';
import { Cita, CitaAgenda, CitaDetalle, EstadoCita, NuevaCitaReserva, TipoCitas } from '../../shared/models/cita.model';
import { Disponibilidad, DisponibilidadReserva } from '../../shared/models/franja.model';
import { DiaBloqueado, Horario, TramoHorario } from '../../shared/models/horario.model';
import { Servicio } from '../../shared/models/servicio.model';

const CITAS = `${environment.apiUrl}/citas`;
const PROFESIONALES = `${environment.apiUrl}/profesionales`;
const YO = `${PROFESIONALES}/me`;

// La API numera los días de 0 (domingo) a 6; la agenda web, de 1 (lunes) a 7 (domingo)
const aDiaWeb = (horario: Horario): Horario => ({ ...horario, diaSemana: horario.diaSemana || 7 });
const aDiaApi = (tramo: TramoHorario): TramoHorario => ({ ...tramo, diaSemana: tramo.diaSemana % 7 });

@Injectable({ providedIn: 'root' })
export class CitasService {
  private http = inject(HttpClient);

  // ---- Cliente ----

  misCitas(tipo?: TipoCitas): Observable<CitaDetalle[]> {
    const params = tipo ? new HttpParams().set('tipo', tipo) : undefined;
    return this.http.get<CitaDetalle[]>(`${CITAS}/mias`, { params });
  }

  cancelar(idCita: number): Observable<Cita> {
    return this.http.patch<Cita>(`${CITAS}/${idCita}/cancelar`, {});
  }

  // ---- Reserva ----

  serviciosDe(profesionalId: number): Observable<Servicio[]> {
    return this.http
      .get<{ servicios: Servicio[] }>(`${PROFESIONALES}/${profesionalId}`)
      .pipe(map((profesional) => profesional.servicios));
  }

  // La API solo devuelve las franjas libres, así que ninguna llega ocupada
  franjasDisponibles(profesionalId: number, fecha: string): Observable<DisponibilidadReserva> {
    const params = new HttpParams().set('profesionalId', profesionalId).set('fecha', fecha);
    return this.http.get<Disponibilidad>(`${CITAS}/disponibilidad`, { params }).pipe(
      map((disponibilidad) => ({
        ...disponibilidad,
        franjas: disponibilidad.franjas.map((franja) => ({ ...franja, ocupada: false })),
      })),
    );
  }

  crearReserva(datos: NuevaCitaReserva): Observable<Cita> {
    return this.http.post<Cita>(CITAS, datos);
  }

  // ---- Profesional ----

  // Por defecto, desde hace 3 meses hasta dentro de 6
  agenda(
    desde = aTextoDia(sumarDias(new Date(), -90)),
    hasta = aTextoDia(sumarDias(new Date(), 180)),
  ): Observable<CitaAgenda[]> {
    const params = new HttpParams().set('desde', desde).set('hasta', hasta);
    return this.http.get<CitaAgenda[]>(`${YO}/agenda`, { params });
  }

  aceptar(idCita: number): Observable<CitaAgenda> {
    return this.cambiarEstado(idCita, 'PROGRAMADA');
  }

  rechazar(idCita: number): Observable<CitaAgenda> {
    return this.cambiarEstado(idCita, 'CANCELADA');
  }

  horario(): Observable<Horario[]> {
    return this.http.get<Horario[]>(`${YO}/horario`).pipe(map((lista) => lista.map(aDiaWeb)));
  }

  guardarHorario(tramos: TramoHorario[]): Observable<Horario[]> {
    return this.http
      .put<Horario[]>(`${YO}/horario`, { tramos: tramos.map(aDiaApi) })
      .pipe(map((lista) => lista.map(aDiaWeb)));
  }

  // ---- Días bloqueados ----

  diasBloqueados(): Observable<DiaBloqueado[]> {
    return this.http.get<DiaBloqueado[]>(`${YO}/dias-bloqueados`);
  }

  // La API bloquea de día en día: se manda una petición por cada día que falte
  bloquearDias(desde: string, hasta: string, motivo: string | null): Observable<DiaBloqueado[]> {
    return this.diasBloqueados().pipe(
      switchMap((bloqueados) => {
        const yaBloqueados = new Set(bloqueados.map((d) => d.fecha));
        const nuevos: string[] = [];
        for (let dia = new Date(`${desde}T00:00:00`); aTextoDia(dia) <= hasta; dia = sumarDias(dia, 1)) {
          if (!yaBloqueados.has(aTextoDia(dia))) nuevos.push(aTextoDia(dia));
        }
        return from(nuevos).pipe(
          concatMap((fecha) => this.http.post<DiaBloqueado>(`${YO}/dias-bloqueados`, { fecha, motivo })),
          toArray(),
        );
      }),
      switchMap(() => this.diasBloqueados()),
    );
  }

  desbloquearDia(fecha: string): Observable<DiaBloqueado[]> {
    return this.http
      .delete<void>(`${YO}/dias-bloqueados/${fecha}`)
      .pipe(switchMap(() => this.diasBloqueados()));
  }

  // ---- Interno ----

  private cambiarEstado(idCita: number, estado: EstadoCita): Observable<CitaAgenda> {
    return this.http.patch<CitaAgenda>(`${YO}/agenda/citas/${idCita}/estado`, { estado });
  }
}
