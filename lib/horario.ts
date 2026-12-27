export const NOMBRES_DIA = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"] as const;

const NOMBRES_TIPO: Record<string, string> = {
  M1: "M1",
  M2: "M2",
  REFORZAMIENTO: "Reforzamiento",
};

export function nombreDia(diaSemana: number): string {
  return NOMBRES_DIA[diaSemana] ?? "";
}

const DIA_CORTO: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

/** Día de la semana en Chile: 1 = lunes ... 7 = domingo. */
export function diaSemanaChile(fecha = new Date()): number {
  const corto = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Santiago",
    weekday: "short",
  }).format(fecha);
  return DIA_CORTO[corto] ?? 7;
}

export function nombreTipo(tipo: string): string {
  return NOMBRES_TIPO[tipo] ?? tipo;
}
