import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CitasService } from '../../core/services/citas.service';
import { ProfessionalService } from '../../core/services/professional.service';
import { mensajeDeError } from '../../core/utils/api-error';
import { CitaDetalle, TipoCitas } from '../../shared/models/cita.model';

type Etiqueta = 'Pendiente' | 'Confirmada' | 'Completada' | 'Cancelada';
const MAX_COMENTARIO = 500;

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 class="font-display text-h1 font-bold text-ink">Mis citas</h1>

      <div class="mt-6 flex gap-2">
        <button
          type="button"
          class="rounded-lg px-4 py-2.5 font-display text-card-title font-semibold"
          [class]="
            pestana === 'proximas' ? 'bg-ink text-white' : 'bg-white text-ink border border-line'
          "
          (click)="cambiarPestana('proximas')"
        >
          Próximas
        </button>
        <button
          type="button"
          class="rounded-lg px-4 py-2.5 font-display text-card-title font-semibold"
          [class]="
            pestana === 'pasadas' ? 'bg-ink text-white' : 'bg-white text-ink border border-line'
          "
          (click)="cambiarPestana('pasadas')"
        >
          Pasadas
        </button>
      </div>

      @if (estado === 'cargando') {
        <p class="mt-6 text-body text-muted">Cargando tus citas...</p>
      } @else if (estado === 'error') {
        <div class="mt-6 rounded-lg border border-line bg-white p-4">
          <p class="text-body text-ink">No hemos podido cargar tus citas. {{ mensajeError }}.</p>
          <button
            type="button"
            class="mt-3 rounded-lg bg-ink px-4 py-2.5 font-semibold text-white"
            (click)="cargar()"
          >
            Reintentar
          </button>
        </div>
      } @else if (citas.length === 0) {
        <div class="mt-6 rounded-lg border border-line bg-card p-6 text-center">
          <p class="text-body text-ink">
            {{ pestana === 'proximas' ? 'No tienes citas próximas.' : 'No tienes citas pasadas.' }}
          </p>
          <a
            routerLink="/buscar"
            class="mt-4 inline-block rounded-lg bg-ink px-4 py-2.5 font-semibold text-white"
          >
            Buscar profesionales
          </a>
        </div>
      } @else {
        <ul class="mt-6 space-y-4">
          @for (cita of citas; track cita.idCita) {
            <li
              class="flex items-start justify-between gap-4 rounded-lg border border-line bg-card p-4"
            >
              <div>
                <p class="font-display text-card-title font-semibold text-ink">
                  {{ cita.profesional.nombre }}
                </p>
                <p class="text-body text-muted">
                  {{ cita.servicio.nombre }} · {{ cita.servicio.precio }} €
                </p>
                <p class="text-body text-muted">
                  {{ cita.inicio | date: 'dd/MM/yyyy' }} · {{ cita.inicio | date: 'HH:mm' }}
                </p>
              </div>
              <div class="flex flex-col items-end gap-2">
                <span
                  class="rounded-full px-3 py-1 text-chip font-semibold"
                  [class]="clasesEtiqueta[etiqueta(cita)]"
                >
                  {{ etiqueta(cita) }}
                </span>
                @if (pestana === 'proximas') {
                  <button
                    type="button"
                    class="rounded-lg border border-line bg-white px-4 py-2 text-body font-semibold text-ink cursor-pointer"
                    (click)="pedirCancelar(cita)"
                  >
                    Cancelar
                  </button>
                } @else if (etiqueta(cita) === 'Completada') {
                  @if (yaValorada(cita.idCita)) {
                    <span class="text-caption font-medium text-muted">Valorada</span>
                  } @else {
                    <button
                      type="button"
                      class="rounded-lg bg-ink px-4 py-2 text-body font-semibold text-white hover:opacity-90 cursor-pointer"
                      (click)="pedirValorar(cita)"
                    >
                      Valorar
                    </button>
                  }
                }
              </div>
            </li>
          }
        </ul>
      }

      @if (citaACancelar) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div class="w-full max-w-sm rounded-lg bg-white p-6">
            <h2 class="font-display text-h2 font-bold text-ink">¿Cancelar esta cita?</h2>
            <p class="mt-2 text-body text-muted">
              {{ citaACancelar.servicio.nombre }} con {{ citaACancelar.profesional.nombre }} el
              {{ citaACancelar.inicio | date: 'dd/MM/yyyy' }} a las
              {{ citaACancelar.inicio | date: 'HH:mm' }}.
            </p>

            @if (errorCancelar) {
              <p
                role="alert"
                class="mt-4 rounded-xl border border-red-500 bg-white px-4 py-2 text-body text-red-600"
              >
                No hemos podido cancelar la cita. {{ mensajeError }}.
              </p>
            }

            <div class="mt-6 flex justify-end gap-2">
              <button
                type="button"
                class="rounded-lg border border-line bg-white px-4 py-2.5 font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50"
                [disabled]="cancelando"
                (click)="cerrarDialogo()"
              >
                Volver
              </button>
              <button
                type="button"
                class="rounded-lg bg-ink px-4 py-2.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                [disabled]="cancelando"
                (click)="confirmarCancelar()"
              >
                {{ cancelando ? 'Cancelando...' : errorCancelar ? 'Reintentar' : 'Sí, cancelar' }}
              </button>
            </div>
          </div>
        </div>
      }

      @if (citaAValorar) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div class="w-full max-w-md rounded-2xl bg-white p-6">
            <h2 class="font-display text-h2 font-bold text-ink">Valorar servicio</h2>
            <p class="mt-1 text-body text-muted">
              {{ citaAValorar.servicio.nombre }} con {{ citaAValorar.profesional.nombre }}
            </p>

            <div class="mt-5 space-y-2">
              <p class="font-display text-caption font-semibold text-ink">Puntuación</p>
              <div
                class="flex items-center gap-2"
                role="radiogroup"
                aria-label="Puntuación de 1 a 5 estrellas"
              >
                @for (estrella of [1, 2, 3, 4, 5]; track estrella) {
                  <button
                    type="button"
                    (click)="seleccionarPuntuacion(estrella)"
                    [attr.aria-label]="estrella + ' estrellas'"
                    [attr.aria-checked]="puntuacion === estrella"
                    role="radio"
                    class="text-3xl transition-transform hover:scale-110 cursor-pointer"
                    [class]="estrella <= puntuacion ? 'text-accent' : 'text-line'"
                  >
                    ★
                  </button>
                }
              </div>
              @if (errorPuntuacion) {
                <p role="alert" class="text-caption text-red-600">
                  Selecciona una puntuación de 1 a 5 estrellas.
                </p>
              }
            </div>

            <div class="mt-5 space-y-1.5">
              <div class="flex items-center justify-between">
                <label
                  for="resena-comentario"
                  class="font-display text-caption font-semibold text-ink"
                >
                  Comentario (opcional)
                </label>
                <span
                  class="text-tiny"
                  [class]="
                    comentario.length > maxComentario ? 'font-semibold text-red-600' : 'text-muted'
                  "
                >
                  {{ comentario.length }} / {{ maxComentario }}
                </span>
              </div>
              <textarea
                id="resena-comentario"
                rows="4"
                [(ngModel)]="comentario"
                placeholder="Cuéntanos cómo fue el trabajo..."
                class="w-full rounded-xl border border-line bg-surface p-3 text-body text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              ></textarea>
              @if (comentario.length >= maxComentario) {
                <p
                  role="alert"
                  class="text-caption"
                  [class]="comentario.length > maxComentario ? 'text-red-600' : 'text-muted'"
                >
                  {{
                    comentario.length > maxComentario
                      ? 'Has superado el máximo de ' + maxComentario + ' caracteres.'
                      : 'Has alcanzado el límite de ' + maxComentario + ' caracteres.'
                  }}
                </p>
              }
            </div>

            @if (errorResena) {
              <p
                role="alert"
                class="mt-4 rounded-xl border border-red-500 bg-white px-4 py-2 text-body text-red-600"
              >
                No hemos podido enviar la reseña. {{ mensajeErrorResena }}
              </p>
            }

            <div class="mt-6 flex justify-end gap-2">
              <button
                type="button"
                class="rounded-lg border border-line bg-white px-4 py-2.5 font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                [disabled]="enviandoResena"
                (click)="cerrarValoracion()"
              >
                Cancelar
              </button>
              <button
                type="button"
                class="rounded-lg bg-ink px-4 py-2.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                [disabled]="enviandoResena || comentario.length > maxComentario"
                (click)="enviarResena()"
              >
                {{ enviandoResena ? 'Enviando...' : 'Enviar reseña' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class AppointmentsComponent {
  private citasService = inject(CitasService);
  private professionalService = inject(ProfessionalService);
  private authService = inject(AuthService);

  readonly maxComentario = MAX_COMENTARIO;

  estado: 'cargando' | 'error' | 'listo' = 'cargando';
  pestana: TipoCitas = 'proximas';
  citas: CitaDetalle[] = [];

  citaACancelar: CitaDetalle | null = null;
  cancelando = false;
  errorCancelar = false;
  mensajeError = '';

  citaAValorar: CitaDetalle | null = null;
  puntuacion = 0;
  comentario = '';
  errorPuntuacion = false;
  enviandoResena = false;
  errorResena = false;
  mensajeErrorResena = '';

  clasesEtiqueta: Record<Etiqueta, string> = {
    Pendiente: 'bg-primary-soft text-ink',
    Confirmada: 'bg-primary text-ink',
    Completada: 'bg-busy text-busy-text',
    Cancelada: 'bg-white text-muted border border-line',
  };

  constructor() {
    this.cargar();
  }

  cargar(): void {
    const pestana = this.pestana;
    this.estado = 'cargando';
    this.citasService.misCitas(pestana).subscribe({
      next: (citas) => {
        if (pestana !== this.pestana) return;
        this.citas = citas;
        this.estado = 'listo';
      },
      error: (e) => {
        if (pestana !== this.pestana) return;
        this.mensajeError = mensajeDeError(e);
        this.estado = 'error';
      },
    });
  }

  cambiarPestana(pestana: TipoCitas): void {
    this.pestana = pestana;
    this.cargar();
  }

  etiqueta(cita: CitaDetalle): Etiqueta {
    if (cita.estado === 'CANCELADA') return 'Cancelada';
    if (cita.estado === 'PENDIENTE') return 'Pendiente';
    if (cita.estado === 'COMPLETADA') return 'Completada';
    return new Date(cita.inicio) > new Date() ? 'Confirmada' : 'Completada';
  }

  pedirCancelar(cita: CitaDetalle): void {
    this.errorCancelar = false;
    this.citaACancelar = cita;
  }

  cerrarDialogo(): void {
    this.citaACancelar = null;
    this.errorCancelar = false;
  }

  confirmarCancelar(): void {
    const cita = this.citaACancelar;
    if (!cita) return;
    this.cancelando = true;
    this.errorCancelar = false;
    this.citasService.cancelar(cita.idCita).subscribe({
      next: () => {
        this.cancelando = false;
        this.citaACancelar = null;
        this.cargar();
      },
      error: (e) => {
        this.cancelando = false;
        this.mensajeError = mensajeDeError(e);
        this.errorCancelar = true;
      },
    });
  }

  yaValorada(idCita: number): boolean {
    return this.professionalService.estaValorada(idCita);
  }

  pedirValorar(cita: CitaDetalle): void {
    this.citaAValorar = cita;
    this.puntuacion = 0;
    this.comentario = '';
    this.errorPuntuacion = false;
    this.errorResena = false;
    this.mensajeErrorResena = '';
  }

  cerrarValoracion(): void {
    this.citaAValorar = null;
    this.errorPuntuacion = false;
    this.errorResena = false;
  }

  seleccionarPuntuacion(estrellas: number): void {
    this.puntuacion = estrellas;
    this.errorPuntuacion = false;
  }

  enviarResena(): void {
    const cita = this.citaAValorar;
    if (!cita) return;

    if (this.puntuacion < 1 || this.puntuacion > 5) {
      this.errorPuntuacion = true;
      return;
    }

    if (this.comentario.length > this.maxComentario) {
      return;
    }

    this.enviandoResena = true;
    this.errorResena = false;
    const clienteId = this.authService.usuario()?.idUsuario ?? 1;

    this.professionalService
      .crearResena(cita.idCita, cita.profesional.idProfesional, clienteId, {
        puntuacion: this.puntuacion,
        comentario: this.comentario.trim() || null,
      })
      .subscribe({
        next: () => {
          this.enviandoResena = false;
          this.citaAValorar = null;
        },
        error: (e) => {
          this.enviandoResena = false;
          this.mensajeErrorResena = mensajeDeError(e);
          this.errorResena = true;
        },
      });
  }
}
