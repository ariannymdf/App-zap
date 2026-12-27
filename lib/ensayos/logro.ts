export function totalPreguntas(buenas: number, malas: number, omitidas: number): number {
  return buenas + malas + omitidas;
}

export function porcentajeLogro(buenas: number, total: number): number | null {
  if (total <= 0) return null;
  return (buenas / total) * 100;
}

export function formatoNumero(valor: number): string {
  return valor.toLocaleString("es-CL", { maximumFractionDigits: 1, minimumFractionDigits: 0 });
}

export function formatoPorcentaje(valor: number): string {
  return `${valor.toLocaleString("es-CL", { maximumFractionDigits: 1, minimumFractionDigits: 0 })}%`;
}
