import { Injectable } from '@angular/core';
import { Observable, defer, delay, of, throwError } from 'rxjs';
import { Conversacion } from '../../shared/models/mensaje.model';

// Datos temporales hasta que la API de mensajes esté lista.
const CONVERSACIONES_MOCK: Conversacion[] = [
  {
    idConversacion: 1,
    nombre: 'Antonio Ruiz',
    foto: null,
    noLeidos: 1,
    mensajes: [
      { idMensaje: 1, emisorId: 1, texto: 'Hola Antonio, ¿puedes venir el lunes a revisar una fuga?', creadoEn: '2026-12-07T10:00:00Z' },
      { idMensaje: 2, emisorId: 2, texto: 'Hola, sí, el lunes a las 9 me viene bien. ¿Me pasas la dirección?', creadoEn: '2026-12-07T10:05:00Z' },
    ],
  },
  {
    idConversacion: 2,
    nombre: 'Marta López',
    foto: null,
    noLeidos: 0,
    mensajes: [
      { idMensaje: 3, emisorId: 1, texto: 'Buenas tardes, necesito un punto de luz nuevo en el salón.', creadoEn: '2026-12-06T16:30:00Z' },
    ],
  },
];

@Injectable({ providedIn: 'root' })
export class MensajesService {
  private conversaciones = [...CONVERSACIONES_MOCK];

  // Ponlo en true para comprobar que la página muestra el error.
  simularError = false;

  listar(): Observable<Conversacion[]> {
    return this.responder(() => this.conversaciones);
  }

    enviar(idConversacion: number, texto: string, emisorId: number): Observable<void> {
    return this.responder(() => {
      const conversacion = this.conversaciones.find((c) => c.idConversacion === idConversacion)!;
      conversacion.mensajes.push({
        idMensaje: Date.now(),
        emisorId,
        texto,
        creadoEn: new Date().toISOString(),
      });
    });
  }

  // Espera un poco, como una API, y falla si simularError está activado.
  private responder<T>(accion: () => T): Observable<T> {
    return defer(() =>
      this.simularError ? throwError(() => new Error('Error simulado')) : of(accion()),
    ).pipe(delay(600));
  }
}
