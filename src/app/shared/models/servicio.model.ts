export interface Servicio {
  idServicio: number;
  nombre: string;
  descripcion?: string | null;
  precio: number;
  duracionMin?: number;
}
