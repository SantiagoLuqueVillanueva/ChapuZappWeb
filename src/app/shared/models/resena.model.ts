import { Paginacion } from './professional.model';

export interface Resena {
  idResena: number;
  citaId: number;
  clienteId: number;
  profesionalId: number;
  puntuacion: number;
  comentario: string | null;
  creadoEn: string;
}

export interface NuevaResena {
  puntuacion: number;
  comentario: string | null;
}

export interface ResenasPaginadas {
  data: Resena[];
  pagination: Paginacion;
}
