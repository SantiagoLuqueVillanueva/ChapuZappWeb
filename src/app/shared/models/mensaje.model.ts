export interface Mensaje {
  idMensaje: number;
  emisorId: number;
  texto: string;
  creadoEn: string;
}

export interface Conversacion {
  idConversacion: number;
  interlocutorId: number;
  nombre: string;
  foto: string | null;
  noLeidos: number;
  ultimoMensaje: Mensaje | null;
}

export interface MensajesPaginados {
  data: Mensaje[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
