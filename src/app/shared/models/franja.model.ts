// Misma forma que el contrato de la API (GET /api/citas/disponibilidad)
export interface Franja {
  inicio: string;
  fin: string;
}

export interface Disponibilidad {
  profesionalId: number;
  fecha: string;
  franjas: Franja[];
}

// Diferencia con la API (H6): la API solo devuelve las franjas libres;
// aquí también llegan las ocupadas para poder enseñarlas tachadas.
export interface FranjaReserva extends Franja {
  ocupada: boolean;
}

export interface DisponibilidadReserva extends Disponibilidad {
  franjas: FranjaReserva[];
}
