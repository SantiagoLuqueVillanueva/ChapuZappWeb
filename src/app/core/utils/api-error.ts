import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, ErrorValidacion } from '../../shared/models/api-error.model';

export function errorApi(status: number, message: string): HttpErrorResponse {
  const cuerpo: ApiError = { message };
  return new HttpErrorResponse({ status, error: cuerpo });
}

export function errorValidacion(fieldErrors: Record<string, string[]>): HttpErrorResponse {
  const cuerpo: ErrorValidacion = { errors: { formErrors: [], fieldErrors } };
  return new HttpErrorResponse({ status: 400, error: cuerpo });
}

export function mensajeDeError(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) return 'Ha ocurrido un error inesperado';
  if (err.status === 0) return 'No se puede conectar con el servidor';

  const cuerpo = err.error as Partial<ApiError & ErrorValidacion> | null;
  if (cuerpo?.message) return cuerpo.message;

  const primerCampo = Object.values(cuerpo?.errors?.fieldErrors ?? {})[0];
  if (primerCampo?.length) return primerCampo[0];

  return 'Ha ocurrido un error inesperado';
}
