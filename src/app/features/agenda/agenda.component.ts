import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, forkJoin } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { CitasService } from '../../core/services/citas.service';
import { mensajeDeError } from '../../core/utils/api-error';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { CitaAgenda, EstadoCita } from '../../shared/models/cita.model';
import { DiaBloqueado, Horario, TramoHorario } from '../../shared/models/horario.model';
import { aTextoDia, lunesDe, mismoDia, sumarDias } from './fechas';
import { fechaNoPasada, finDespuesDeInicio, hastaNoAnteriorADesde } from './horario.validators';

const NOMBRES_DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

@Component({
  selector: 'app-agenda',
  imports: [DatePipe, ReactiveFormsModule, ButtonComponent],
  templateUrl: './agenda.component.html',
})
export class AgendaComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private citasService = inject(CitasService);

  nombreDias = NOMBRES_DIAS;
  usuario = computed(() => this.auth.usuario()!);

  estado = signal<'cargando' | 'error' | 'listo'>('cargando');
  errorAccion = signal<string | null>(null);
  citas = signal<CitaAgenda[]>([]);
  lunes = signal(lunesDe(new Date()));
  hoy = new Date();

  dias = computed(() => [0, 1, 2, 3, 4, 5, 6].map((i) => sumarDias(this.lunes(), i)));
  domingo = computed(() => this.dias()[6]);

  citasDeLaSemana = computed(() => {
    const desde = this.lunes();
    const hasta = sumarDias(desde, 7);
    return this.citas().filter((cita) => {
      const inicio = new Date(cita.inicio);
      return inicio >= desde && inicio < hasta;
    });
  });

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.estado.set('cargando');
    this.errorAccion.set(null);
    forkJoin({
      citas: this.citasService.agenda(),
      horario: this.citasService.horario(),
      bloqueados: this.citasService.diasBloqueados(),
    }).subscribe({
      next: ({ citas, horario, bloqueados }) => {
        this.diasBloqueados.set(bloqueados);
        this.citas.set(citas);
        this.horario.set(horario);
        this.rellenarFormulario();
        this.estado.set('listo');
      },
      error: (e) => {
        this.errorAccion.set(mensajeDeError(e));
        this.estado.set('error');
      },
    });
  }

  semanaAnterior(): void {
    this.lunes.update((lunes) => sumarDias(lunes, -7));
  }

  semanaSiguiente(): void {
    this.lunes.update((lunes) => sumarDias(lunes, 7));
  }

  irAHoy(): void {
    this.lunes.set(lunesDe(new Date()));
  }

  citasDelDia(dia: Date): CitaAgenda[] {
    return this.citasDeLaSemana()
      .filter((cita) => mismoDia(new Date(cita.inicio), dia))
      .sort((a, b) => a.inicio.localeCompare(b.inicio));
  }

  esHoy(dia: Date): boolean {
    return mismoDia(dia, this.hoy);
  }

  solicitudes = computed(() => this.citas().filter((cita) => cita.estado === 'PENDIENTE'));

  aceptar(cita: CitaAgenda): void {
    if (confirm(`¿Aceptar la cita de ${cita.clienteNombre} (${cita.servicioNombre})?`)) {
      this.responder(this.citasService.aceptar(cita.idCita));
    }
  }

  rechazar(cita: CitaAgenda): void {
    if (confirm(`¿Rechazar la cita de ${cita.clienteNombre} (${cita.servicioNombre})?`)) {
      this.responder(this.citasService.rechazar(cita.idCita));
    }
  }

  private responder(peticion: Observable<CitaAgenda>): void {
    this.errorAccion.set(null);
    peticion.subscribe({
      next: (cita) => this.actualizarCita(cita),
      error: (e) => this.errorAccion.set(mensajeDeError(e)),
    });
  }

  private actualizarCita(cita: CitaAgenda): void {
    this.citas.update((lista) => lista.map((c) => (c.idCita === cita.idCita ? cita : c)));
    if (this.citaSeleccionada()?.idCita === cita.idCita) {
      this.citaSeleccionada.set(cita);
    }
  }

  // ---- Detalle ----
  citaSeleccionada = signal<CitaAgenda | null>(null);

  abrirDetalle(cita: CitaAgenda): void {
    this.citaSeleccionada.set(cita);
  }

  cerrarDetalle(): void {
    this.citaSeleccionada.set(null);
  }

  textoEstado(estado: EstadoCita): string {
    const textos: Record<EstadoCita, string> = {
      PENDIENTE: 'Pendiente de aceptar',
      PROGRAMADA: 'Confirmada',
      COMPLETADA: 'Completada',
      CANCELADA: 'Cancelada',
    };
    return textos[estado];
  }

  // ---- Horario ----
  horario = signal<Horario[]>([]);
  editandoHorario = signal(false);
  guardandoHorario = signal(false);
  horarioGuardado = signal(false);

  horarioForm = this.fb.nonNullable.group({
    dias: this.fb.nonNullable.array(NOMBRES_DIAS.map((_, i) => this.crearDia(i + 1))),
  });

  get diasForm() {
    return this.horarioForm.controls.dias;
  }

  private crearDia(diaSemana: number) {
    const tramo = this.horario().find((h) => h.diaSemana === diaSemana);
    return this.fb.nonNullable.group(
      {
        activo: tramo !== undefined,
        horaInicio: tramo?.horaInicio ?? '09:00',
        horaFin: tramo?.horaFin ?? '14:00',
      },
      { validators: finDespuesDeInicio },
    );
  }

  tramoDe(diaSemana: number): Horario | undefined {
    return this.horario().find((h) => h.diaSemana === diaSemana);
  }

  private rellenarFormulario(): void {
    this.diasForm.clear();
    NOMBRES_DIAS.forEach((_, i) => this.diasForm.push(this.crearDia(i + 1)));
  }

  guardarHorario(): void {
    if (this.horarioForm.invalid) {
      this.horarioForm.markAllAsTouched();
      return;
    }
    const tramos: TramoHorario[] = [];
    this.diasForm.getRawValue().forEach((dia, i) => {
      if (dia.activo) {
        tramos.push({ diaSemana: i + 1, horaInicio: dia.horaInicio, horaFin: dia.horaFin });
      }
    });
    this.guardandoHorario.set(true);
    this.errorAccion.set(null);
    this.citasService.guardarHorario(tramos).subscribe({
      next: (guardado) => {
        this.horario.set(guardado);
        this.guardandoHorario.set(false);
        this.editandoHorario.set(false);
        this.horarioGuardado.set(true);
      },
      error: (e) => {
        this.guardandoHorario.set(false);
        this.errorAccion.set(mensajeDeError(e));
      },
    });
  }

  editarHorario(): void {
    this.horarioGuardado.set(false);
    this.editandoHorario.set(true);
  }

  // ---- Días libres ----
  diasBloqueados = signal<DiaBloqueado[]>([]);
  guardandoBloqueo = signal(false);
  hoyTexto = aTextoDia(new Date());

  proximosBloqueados = computed(() =>
    this.diasBloqueados().filter((dia) => dia.fecha >= this.hoyTexto),
  );

  bloqueoForm = this.fb.nonNullable.group(
    {
      desde: ['', [Validators.required, fechaNoPasada]],
      hasta: [''],
      motivo: ['', Validators.maxLength(200)],
    },
    { validators: hastaNoAnteriorADesde },
  );

  // Una semana sin citas pero con días bloqueados también se dibuja.
  semanaVacia(): boolean {
    return this.citasDeLaSemana().length === 0 && !this.dias().some((d) => this.estaBloqueado(d));
  }

  estaBloqueado(dia: Date): boolean {
    const fecha = aTextoDia(dia);
    return this.diasBloqueados().some((d) => d.fecha === fecha);
  }

  bloquear(): void {
    if (this.bloqueoForm.invalid) {
      this.bloqueoForm.markAllAsTouched();
      return;
    }
    const { desde, hasta, motivo } = this.bloqueoForm.getRawValue();
    const fin = hasta || desde;

    const aceptadas = this.citasAceptadasEntre(desde, fin);
    if (
      aceptadas > 0 &&
      !confirm(
        `Hay ${aceptadas} cita(s) aceptada(s) en esas fechas y no se cancelan solas. ¿Bloquear igualmente?`,
      )
    ) {
      return;
    }

    this.guardandoBloqueo.set(true);
    this.errorAccion.set(null);
    this.citasService.bloquearDias(desde, fin, motivo.trim() || null).subscribe({
      next: (bloqueados) => {
        this.diasBloqueados.set(bloqueados);
        this.guardandoBloqueo.set(false);
        this.bloqueoForm.reset();
      },
      error: (e) => {
        this.guardandoBloqueo.set(false);
        this.errorAccion.set(mensajeDeError(e));
      },
    });
  }

  desbloquear(fecha: string): void {
    if (!confirm('¿Desbloquear este día?')) return;
    this.errorAccion.set(null);
    this.citasService.desbloquearDia(fecha).subscribe({
      next: (bloqueados) => this.diasBloqueados.set(bloqueados),
      error: (e) => this.errorAccion.set(mensajeDeError(e)),
    });
  }

  private citasAceptadasEntre(desde: string, hasta: string): number {
    return this.citas().filter((cita) => {
      const fecha = aTextoDia(new Date(cita.inicio));
      return cita.estado === 'PROGRAMADA' && fecha >= desde && fecha <= hasta;
    }).length;
  }
}
