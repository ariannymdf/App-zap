export type Rol = "admin" | "profesor" | "alumno";

export function esEquipo(rol: string): boolean {
  return rol === "admin" || rol === "profesor";
}

export function esAlumno(rol: string): boolean {
  return rol === "alumno";
}

export function inicioPorRol(rol: string): string {
  return esEquipo(rol) ? "/panel" : "/alumno";
}

const ETIQUETAS: Record<Rol, string> = {
  admin: "Administración",
  profesor: "Profesora",
  alumno: "Alumno",
};

export function etiquetaRol(rol: string): string {
  return ETIQUETAS[rol as Rol] ?? rol;
}
