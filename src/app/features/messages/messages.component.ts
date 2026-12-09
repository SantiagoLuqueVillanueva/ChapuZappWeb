import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { MensajesService } from '../../core/services/mensajes.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { Conversacion, Mensaje } from '../../shared/models/mensaje.model';

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [DatePipe, AvatarComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 class="font-display text-h1 font-bold text-ink">Mensajes</h1>

      @if (estado === 'cargando') {
        <p class="mt-6 text-body text-muted">Cargando tus conversaciones...</p>
      } @else if (estado === 'error') {
        <div class="mt-6 rounded-lg border border-line bg-white p-4">
          <p class="text-body text-ink">No hemos podido cargar tus mensajes.</p>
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
                  (click)="abierta = c"
                >
                  <app-avatar [nombre]="c.nombre" [foto]="c.foto" />
                  <span class="min-w-0 flex-1">
                    <span class="block font-semibold text-ink">{{ c.nombre }}</span>
                    <span class="block truncate text-body text-muted">
                      {{ c.mensajes[c.mensajes.length - 1].texto }}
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
                @for (m of abierta.mensajes; track m.idMensaje) {
                  <li
                    class="max-w-[80%] rounded-lg px-3 py-2"
                    [class]="esMio(m) ? 'self-end bg-ink text-white' : 'self-start bg-card text-ink'"
                  >
                    {{ m.texto }}
                    <span class="block text-chip opacity-70">{{ m.creadoEn | date: 'HH:mm' }}</span>
                  </li>
                }
              </ul>

              <!-- De momento solo se ve; todavía no envía nada -->
              <div class="flex gap-2 border-t border-line p-3">
                <input
                  placeholder="Escribe un mensaje"
                  aria-label="Mensaje"
                  class="min-w-0 flex-1 rounded-lg border border-line px-3 py-2.5 text-body"
                />
                <button type="button" class="rounded-lg bg-ink px-4 py-2.5 font-semibold text-white">
                  Enviar
                </button>
              </div>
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
      error: () => (this.estado = 'error'),
    });
  }

  esMio(mensaje: Mensaje): boolean {
    return mensaje.emisorId === this.auth.usuario()?.idUsuario;
  }
}
