import { db } from "@/lib/db";
import { normalizarUsuario } from "@/lib/auth/credenciales";
import { verificarClave } from "@/lib/auth/password";
import { estaBloqueado, limpiarFallos, registrarFallo } from "@/lib/auth/rate-limit";
import { inicioPorRol } from "@/lib/auth/roles";
import { crearSesion } from "@/lib/auth/session";

const CREDENCIALES_INVALIDAS = "Usuario o clave incorrectos.";

function error(mensaje: string, status: number) {
  return Response.json({ error: mensaje }, { status });
}

export async function POST(request: Request) {
  let cuerpo: { usuario?: unknown; clave?: unknown };
  try {
    cuerpo = await request.json();
  } catch {
    return error("Solicitud inválida.", 400);
  }

  const usuarioTexto = typeof cuerpo.usuario === "string" ? cuerpo.usuario : "";
  const clave = typeof cuerpo.clave === "string" ? cuerpo.clave : "";
  if (!usuarioTexto.trim() || !clave) return error("Ingresa tu usuario y tu clave.", 400);

  const rutCuerpo = normalizarUsuario(usuarioTexto);
  if (!rutCuerpo) return error(CREDENCIALES_INVALIDAS, 401);

  if (await estaBloqueado(rutCuerpo)) {
    return error("Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo.", 429);
  }

  const usuario = await db.usuario.findUnique({ where: { rutCuerpo } });
  const claveCorrecta = await verificarClave(clave, usuario?.claveHash);

  if (!usuario || !usuario.activo || !claveCorrecta) {
    await registrarFallo(rutCuerpo);
    return error(CREDENCIALES_INVALIDAS, 401);
  }

  await limpiarFallos(rutCuerpo);
  await crearSesion(usuario.id);

  return Response.json({ destino: inicioPorRol(usuario.rol) });
}
