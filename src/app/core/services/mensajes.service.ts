import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Conversacion, Mensaje, MensajesPaginados } from '../../shared/models/mensaje.model';

const CONVERSACIONES = `${environment.apiUrl}/conversaciones`;

// Sigue el contrato de openapi.yaml (SCRUM-80, todavía sin implementar en la API)
@Injectable({ providedIn: 'root' })
export class MensajesService {
  private http = inject(HttpClient);

  listar(): Observable<Conversacion[]> {
    return this.http.get<Conversacion[]>(CONVERSACIONES);
  }

  // La API los devuelve del más reciente al más antiguo; el chat los pinta al revés
  mensajes(idConversacion: number): Observable<Mensaje[]> {
    const params = new HttpParams().set('limit', 50);
    return this.http
      .get<MensajesPaginados>(`${CONVERSACIONES}/${idConversacion}/mensajes`, { params })
      .pipe(map((pagina) => [...pagina.data].reverse()));
  }

  enviar(idConversacion: number, texto: string): Observable<Mensaje> {
    return this.http.post<Mensaje>(`${CONVERSACIONES}/${idConversacion}/mensajes`, { texto });
  }

  marcarLeidos(idConversacion: number): Observable<void> {
    return this.http.patch<void>(`${CONVERSACIONES}/${idConversacion}/leidos`, {});
  }
}
