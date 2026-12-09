export interface Mensaje {
  idMensaje: number;
  emisorId: number;
  texto: string;
  creadoEn: string;
}

export interface Conversacion {
  idConversacion: number;
  nombre: string;
  foto: string | null;
  noLeidos: number;
  mensajes: Mensaje[];
}
