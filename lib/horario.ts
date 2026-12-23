export const NOMBRES_DIA = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"] as const;

const NOMBRES_TIPO: Record<string, string> = {
  M1: "M1",
  M2: "M2",
  REFORZAMIENTO: "Reforzamiento",
};

export function nombreDia(diaSemana: number): string {
  return NOMBRES_DIA[diaSemana] ?? "";
}

export function nombreTipo(tipo: string): string {
  return NOMBRES_TIPO[tipo] ?? tipo;
}
