/**
 * Convierte lo que la persona escribe en el campo Usuario en el cuerpo del RUT.
 * Acepta "21345678" y también el RUT pegado con formato, como "21.345.678-9".
 */
export function normalizarUsuario(entrada: string): string | null {
  const sinFormato = entrada.trim().replace(/[.\s]/g, "");
  const cuerpo = sinFormato.split("-")[0];
  return /^\d{7,8}$/.test(cuerpo) ? cuerpo : null;
}

/** Separa un RUT completo ("21.345.678-9", "21345678-9" o "213456789") en cuerpo y dígito verificador. */
export function parsearRut(rut: string): { cuerpo: string; dv: string } | null {
  const limpio = rut.trim().replace(/[.\s]/g, "").toUpperCase();
  const coincidencia = limpio.match(/^(\d{7,8})-?([\dK])$/);
  return coincidencia ? { cuerpo: coincidencia[1], dv: coincidencia[2] } : null;
}

/** Clave de un alumno: últimos 3 dígitos del cuerpo del RUT seguidos de "#". */
export function claveInicialAlumno(rutCuerpo: string): string {
  return `${rutCuerpo.slice(-3)}#`;
}
