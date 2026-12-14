import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { aTextoDia } from './fechas';

export const finDespuesDeInicio: ValidatorFn = (
  grupo: AbstractControl,
): ValidationErrors | null => {
  const activo = grupo.get('activo')?.value;
  const inicio = grupo.get('horaInicio')?.value;
  const fin = grupo.get('horaFin')?.value;

  if (!activo || !inicio || !fin) {
    return null;
  }

  return fin > inicio ? null : { finAntesDeInicio: true };
};

export const fechaNoPasada: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const fecha = control.value;
  return !fecha || fecha >= aTextoDia(new Date()) ? null : { fechaPasada: true };
};

// "hasta" es opcional: vacío significa que solo se bloquea un día.
export const hastaNoAnteriorADesde: ValidatorFn = (
  grupo: AbstractControl,
): ValidationErrors | null => {
  const desde = grupo.get('desde')?.value;
  const hasta = grupo.get('hasta')?.value;
  return !desde || !hasta || hasta >= desde ? null : { rangoInvertido: true };
};
