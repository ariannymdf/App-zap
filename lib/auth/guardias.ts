import { redirect } from "next/navigation";
import { obtenerUsuarioActual, type UsuarioSesion } from "@/lib/auth/session";
import { inicioPorRol } from "@/lib/auth/roles";

/** Devuelve el usuario si su rol está permitido; si no, lo manda al login o a su propia área. */
export async function requerirRol(permitido: (rol: string) => boolean): Promise<UsuarioSesion> {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) redirect("/login");
  if (!permitido(usuario.rol)) redirect(inicioPorRol(usuario.rol));
  return usuario;
}
