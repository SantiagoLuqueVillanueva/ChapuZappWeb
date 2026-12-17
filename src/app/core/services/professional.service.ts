import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BuscarProfesionalesParams,
  ProfesionalDetalle,
  ProfesionalesPaginados,
} from '../../shared/models/professional.model';
import { NuevaResena, Resena, ResenasPaginadas } from '../../shared/models/resena.model';
import { Sector } from '../../shared/models/sector.model';

const PROFESIONALES = `${environment.apiUrl}/profesionales`;
const SECTORES = `${environment.apiUrl}/sectores`;
const CITAS = `${environment.apiUrl}/citas`;

@Injectable({ providedIn: 'root' })
export class ProfessionalService {
  private http = inject(HttpClient);
  private citasValoradas = new Set<number>();

  buscar(params: BuscarProfesionalesParams = {}): Observable<ProfesionalesPaginados> {
    let httpParams = new HttpParams();

    const q = params.q?.trim();
    if (q) {
      httpParams = httpParams.set('q', q);
    }
    if (params.sectorId !== undefined) {
      httpParams = httpParams.set('sectorId', params.sectorId);
    }
    const sector = params.sector?.trim();
    if (sector && sector.toLowerCase() !== 'todos') {
      httpParams = httpParams.set('sector', sector);
    }
    if (params.precioMax !== undefined && params.precioMax > 0) {
      httpParams = httpParams.set('precioMax', params.precioMax);
    }
    if (params.valoracionMin !== undefined && params.valoracionMin > 0) {
      httpParams = httpParams.set('valoracionMin', params.valoracionMin);
    }
    if (params.orden) {
      httpParams = httpParams.set('orden', params.orden);
    }
    if (params.page !== undefined) {
      httpParams = httpParams.set('page', params.page);
    }
    if (params.limit !== undefined) {
      httpParams = httpParams.set('limit', params.limit);
    }

    return this.http.get<ProfesionalesPaginados>(PROFESIONALES, { params: httpParams });
  }

  obtenerPorId(id: number): Observable<ProfesionalDetalle> {
    return this.http.get<ProfesionalDetalle>(`${PROFESIONALES}/${id}`).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 404) {
          return throwError(() => new Error(err.error?.message || 'Profesional no encontrado'));
        }
        return throwError(() => err);
      }),
    );
  }

  listarSectores(): Observable<Sector[]> {
    return this.http.get<Sector[]>(SECTORES);
  }

  listarResenas(profesionalId: number, page = 1, limit = 10): Observable<ResenasPaginadas> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<ResenasPaginadas>(`${PROFESIONALES}/${profesionalId}/resenas`, {
      params,
    });
  }

  crearResena(
    citaId: number,
    _profesionalId: number,
    _clienteId: number,
    datos: NuevaResena,
  ): Observable<Resena> {
    return this.http.post<Resena>(`${CITAS}/${citaId}/resena`, datos).pipe(
      tap(() => this.citasValoradas.add(citaId)),
      catchError((err: HttpErrorResponse) => {
        if (err.status === 409) {
          this.citasValoradas.add(citaId);
        }
        return throwError(() => err);
      }),
    );
  }

  estaValorada(citaId: number): boolean {
    return this.citasValoradas.has(citaId);
  }
}
