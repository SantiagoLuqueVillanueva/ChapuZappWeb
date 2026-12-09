import { Servicio } from './servicio.model';
// Estados de la cita. PROGRAMADA y CANCELADA ya existen en la API.
// PENDIENTE lo usa la agenda (aceptar/rechazar) y se añade a la base de datos en H7 (SCRUM-96).
export type EstadoCita = 'PENDIENTE' | 'PROGRAMADA' | 'CANCELADA';

export interface Cita {
  idCita: number;
  clienteId: number;
  profesionalId: number;
  servicioId: number;
  inicio: string;
  fin: string;
  estado: EstadoCita;
  creadoEn: string;
}

export interface CitaAgenda extends Cita {
  clienteNombre: string;
  servicioNombre: string;
  direccion: string;
  nota: string | null;
}

export type TipoCitas = 'proximas' | 'pasadas';

export interface ProfesionalDeCitaDetalle {
  idProfesional: number;
  nombre: string;
  direccion: string | null;
}

// Forma que devuelve GET /api/citas/mias
export interface CitaDetalle {
  idCita: number;
  inicio: string;
  fin: string;
  estado: EstadoCita;
  servicio: Servicio;
  profesional: ProfesionalDeCitaDetalle;
}

// Cuerpo de POST /api/citas (igual que el contrato)
export interface NuevaCita {
  profesionalId: number;
  servicioId: number;
  inicio: string;
}

// Diferencia con la API (H6): la API todavía no recoge estos dos campos
// y responde 400 si sobran. Al conectar la API en H9 hay que quitarlos
// del envío o añadirlos al contrato.
export interface NuevaCitaReserva extends NuevaCita {
  direccion: string;
  nota: string | null;
}
