import { Horario } from './horario.model';
import { Sector } from './sector.model';
import { Servicio } from './servicio.model';

export interface ServicioResumen {
  idServicio: number;
  nombre: string;
  precio: number;
  duracionMin: number;
}

export interface ProfesionalResumen {
  idProfesional: number;
  nombre: string;
  ciudad: string | null;
  foto: string | null;
  sector: Sector;
  descripcion: string | null;
  direccion: string | null;
  valoracionMedia: number;
  servicios: ServicioResumen[];
}

export interface ProfesionalDetalle {
  idProfesional: number;
  nombre: string;
  telefono: string | null;
  ciudad: string | null;
  foto: string | null;
  sector: Sector;
  descripcion: string | null;
  direccion: string | null;
  valoracionMedia: number;
  creadoEn: string;
  servicios: Servicio[];
  horarios: Horario[];
}

export type OrdenProfesionales = 'valoracion' | 'nombre' | 'recientes';

export interface BuscarProfesionalesParams {
  q?: string;
  sectorId?: number;
  sector?: string;
  precioMax?: number;
  valoracionMin?: number;
  orden?: OrdenProfesionales;
  page?: number;
  limit?: number;
}

export interface Paginacion {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProfesionalesPaginados {
  data: ProfesionalResumen[];
  pagination: Paginacion;
}
