import { Injectable } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import {
  BuscarProfesionalesParams,
  OrdenProfesionales,
  ProfesionalDetalle,
  ProfesionalesPaginados,
} from '../../shared/models/professional.model';
import { NuevaResena, Resena, ResenasPaginadas } from '../../shared/models/resena.model';
import { Sector } from '../../shared/models/sector.model';
import {
  JAVIER_MORENO_DETALLE,
  PROFESIONALES_DETALLE_MOCK,
  PROFESIONALES_RESUMEN_MOCK,
  RESENAS_MOCK,
  SECTORES_MOCK,
} from './professional.mock';

const DELAY_MS = 300;

@Injectable({ providedIn: 'root' })
export class ProfessionalService {
  private resenas: Resena[] = [...RESENAS_MOCK];
  buscar(params: BuscarProfesionalesParams = {}): Observable<ProfesionalesPaginados> {
    const q = (params.q ?? '').trim().toLowerCase();
    const sectorId = params.sectorId;
    const sector = (params.sector ?? '').trim().toLowerCase();
    const precioMax = params.precioMax ?? 0;
    const valoracionMin = params.valoracionMin ?? 0;
    const orden: OrdenProfesionales = params.orden ?? 'valoracion';
    const page = params.page ?? 1;
    const limit = params.limit ?? 10;

    let resultado = PROFESIONALES_RESUMEN_MOCK.filter((prof) => {
      if (q) {
        const enNombre = prof.nombre.toLowerCase().includes(q);
        const enDescripcion = (prof.descripcion ?? '').toLowerCase().includes(q);
        const enDireccion = (prof.direccion ?? '').toLowerCase().includes(q);
        const enSector = prof.sector.nombre.toLowerCase().includes(q);
        const enServicios = prof.servicios.some((s) => s.nombre.toLowerCase().includes(q));
        if (!enNombre && !enDescripcion && !enDireccion && !enSector && !enServicios) {
          return false;
        }
      }

      if (sectorId !== undefined && prof.sector.idSector !== sectorId) {
        return false;
      }

      if (sector && sector !== 'todos' && prof.sector.nombre.toLowerCase() !== sector) {
        return false;
      }

      if (precioMax > 0 && !prof.servicios.some((s) => s.precio <= precioMax)) {
        return false;
      }

      if (valoracionMin > 0 && prof.valoracionMedia < valoracionMin) {
        return false;
      }

      return true;
    });

    resultado = [...resultado].sort((a, b) => {
      if (orden === 'nombre') {
        return a.nombre.localeCompare(b.nombre, 'es');
      }
      if (orden === 'recientes') {
        return b.idProfesional - a.idProfesional;
      }
      return b.valoracionMedia - a.valoracionMedia;
    });

    const total = resultado.length;
    const totalPages = total === 0 ? 1 : Math.ceil(total / limit);
    const safePage = Math.min(Math.max(page, 1), totalPages);
    const start = (safePage - 1) * limit;
    const data = resultado.slice(start, start + limit);

    return of({
      data,
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages,
      },
    }).pipe(delay(DELAY_MS));
  }

  obtenerPorId(id: number): Observable<ProfesionalDetalle> {
    const resumen = PROFESIONALES_RESUMEN_MOCK.find((p) => p.idProfesional === id);
    if (!resumen) {
      return throwError(() => new Error('Profesional no encontrado'));
    }

    const detalle = PROFESIONALES_DETALLE_MOCK[id];
    if (detalle) {
      return of(detalle).pipe(delay(DELAY_MS));
    }

    return of({
      ...JAVIER_MORENO_DETALLE,
      idProfesional: resumen.idProfesional,
      nombre: resumen.nombre,
      ciudad: resumen.ciudad,
      foto: resumen.foto,
      sector: resumen.sector,
      descripcion: resumen.descripcion,
      direccion: resumen.direccion,
      valoracionMedia: resumen.valoracionMedia,
      servicios: resumen.servicios,
    }).pipe(delay(DELAY_MS));
  }

  listarSectores(): Observable<Sector[]> {
    const ordenados = [...SECTORES_MOCK].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    return of(ordenados).pipe(delay(DELAY_MS));
  }

  listarResenas(profesionalId: number, page = 1, limit = 10): Observable<ResenasPaginadas> {
    const filtradas = this.resenas
      .filter((r) => r.profesionalId === profesionalId)
      .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));

    const total = filtradas.length;
    const totalPages = total === 0 ? 1 : Math.ceil(total / limit);
    const safePage = Math.min(Math.max(page, 1), totalPages);
    const start = (safePage - 1) * limit;
    const data = filtradas.slice(start, start + limit);

    return of({
      data,
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages,
      },
    }).pipe(delay(DELAY_MS));
  }

  crearResena(
    citaId: number,
    profesionalId: number,
    clienteId: number,
    datos: NuevaResena,
  ): Observable<Resena> {
    if (this.estaValorada(citaId)) {
      return throwError(() => new Error('Esta cita ya ha sido valorada'));
    }

    const nueva: Resena = {
      idResena: this.resenas.reduce((max, r) => Math.max(max, r.idResena), 0) + 1,
      citaId,
      clienteId,
      profesionalId,
      puntuacion: datos.puntuacion,
      comentario: datos.comentario,
      creadoEn: new Date().toISOString(),
    };

    this.resenas = [nueva, ...this.resenas];
    return of(nueva).pipe(delay(DELAY_MS));
  }

  estaValorada(citaId: number): boolean {
    return this.resenas.some((r) => r.citaId === citaId);
  }
}
