import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { MensajesService } from '../../core/services/mensajes.service';
import { mensajeDeError } from '../../core/utils/api-error';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { Conversacion, Mensaje } from '../../shared/models/mensaje.model';

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, AvatarComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 class="font-display text-h1 font-bold text-ink">Mensajes</h1>

      @if (estado === 'cargando') {
        <p class="mt-6 text-body text-muted">Cargando tus conversaciones...</p>
      } @else if (estado === 'error') {
        <div class="mt-6 rounded-lg border border-line bg-white p-4">
          <p class="text-body text-ink">No hemos podido cargar tus mensajes. {{ mensajeError }}.</p>
          <button
            type="button"
            class="mt-3 rounded-lg bg-ink px-4 py-2.5 font-semibold text-white"
            (click)="cargar()"
          >
            Reintentar
          </button>
        </div>
      } @else if (conversaciones.length === 0) {
        <p class="mt-6 text-body text-muted">Todavía no tienes conversaciones.</p>
      } @else {
        <div class="mt-6 grid grid-cols-[320px_1fr] gap-4">
          <!-- Bandeja -->
          <ul class="space-y-2">
            @for (c of conversaciones; track c.idConversacion) {
              <li>
                <button
                  type="button"
                  class="flex w-full items-center gap-3 rounded-lg border border-line bg-white p-3 text-left"
                  (click)="abrir(c)"
                >
                  <app-avatar [nombre]="c.nombre" [foto]="c.foto" />
                  <span class="min-w-0 flex-1">
                    <span class="block font-semibold text-ink">{{ c.nombre }}</span>
                    <span class="block truncate text-body text-muted">
                      {{ c.ultimoMensaje?.texto }}
                    </span>
                  </span>
                  @if (c.noLeidos > 0) {
                    <span class="rounded-full bg-primary px-2 text-chip font-semibold text-ink">
                      {{ c.noLeidos }}
                    </span>
                  }
                </button>
              </li>
            }
          </ul>

          <!-- Conversación -->
          <section class="rounded-lg border border-line bg-white">
            @if (abierta) {
              <div class="flex items-center gap-3 border-b border-line p-3">
                <app-avatar [nombre]="abierta.nombre" [foto]="abierta.foto" />
                <p class="font-semibold text-ink">{{ abierta.nombre }}</p>
              </div>

              <ul class="flex h-[50vh] flex-col gap-2 overflow-y-auto p-4">
                @for (m of mensajes; track m.idMensaje) {
                  <li
                    class="max-w-[80%] rounded-lg px-3 py-2"
                    [class]="esMio(m) ? 'self-end bg-ink text-white' : 'self-start bg-card text-ink'"
                  >
                    {{ m.texto }}
                    <span class="block text-chip opacity-70">{{ m.creadoEn | date: 'HH:mm' }}</span>
                  </li>
                }
              </ul>

              @if (errorChat) {
                <p role="alert" class="px-4 py-2 text-body text-red-600">{{ errorChat }}</p>
              }

              <form class="flex gap-2 border-t border-line p-3" (submit)="$event.preventDefault(); enviar()">
                <input
                  [formControl]="texto"
                  placeholder="Escribe un mensaje"
                  aria-label="Mensaje"
                  class="min-w-0 flex-1 rounded-lg border border-line px-3 py-2.5 text-body"
                />
                <button
                  type="submit"
                  [disabled]="enviando"
                  class="rounded-lg bg-ink px-4 py-2.5 font-semibold text-white disabled:opacity-50"
                >
                  Enviar
                </button>
              </form>
            } @else {
              <p class="p-6 text-center text-body text-muted">Elige una conversación.</p>
            }
          </section>
        </div>
      }
    </div>
  `,
})
export class MessagesComponent {
  private mensajesService = inject(MensajesService);
  private auth = inject(AuthService);

  estado: 'cargando' | 'error' | 'listo' = 'cargando';
  conversaciones: Conversacion[] = [];
  abierta: Conversacion | null = null;
  mensajes: Mensaje[] = [];
  texto = new FormControl('', { nonNullable: true });
  enviando = false;
  mensajeError = '';
  errorChat: string | null = null;

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.estado = 'cargando';
    this.mensajesService.listar().subscribe({
      next: (conversaciones) => {
        this.conversaciones = conversaciones;
        this.estado = 'listo';
      },
      error: (e) => {
        this.mensajeError = mensajeDeError(e);
        this.estado = 'error';
      },
    });
  }

  abrir(conversacion: Conversacion): void {
    this.abierta = conversacion;
    this.mensajes = [];
    this.errorChat = null;
    this.mensajesService.mensajes(conversacion.idConversacion).subscribe({
      next: (mensajes) => {
        // Si mientras tanto se ha abierto otra conversación, se descarta
        if (this.abierta !== conversacion) return;
        this.mensajes = mensajes;
        this.mensajesService.marcarLeidos(conversacion.idConversacion).subscribe({
          next: () => (conversacion.noLeidos = 0),
          error: (e) => (this.errorChat = mensajeDeError(e)),
        });
      },
      error: (e) => (this.errorChat = mensajeDeError(e)),
    });
  }

  enviar(): void {
    const conversacion = this.abierta;
    const texto = this.texto.value.trim();
    if (!conversacion || !texto || this.enviando) return;
    this.enviando = true;
    this.errorChat = null;
    this.mensajesService.enviar(conversacion.idConversacion, texto).subscribe({
      next: (mensaje) => {
        this.enviando = false;
        this.texto.reset();
        conversacion.ultimoMensaje = mensaje;
        if (this.abierta === conversacion) this.mensajes = [...this.mensajes, mensaje];
      },
      error: (e) => {
        this.enviando = false;
        this.errorChat = mensajeDeError(e);
      },
    });
  }

  esMio(mensaje: Mensaje): boolean {
    return mensaje.emisorId === this.auth.usuario()?.idUsuario;
  }
}
