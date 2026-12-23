import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/lib/db";
import { COOKIE_SESION } from "@/lib/auth/constantes";

const DURACION_MS = 30 * 24 * 60 * 60 * 1000;

export type UsuarioSesion = {
  id: string;
  nombreCompleto: string;
  rol: string;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function crearSesion(usuarioId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiraEn = new Date(Date.now() + DURACION_MS);

  await db.sesionLogin.deleteMany({ where: { usuarioId, expiraEn: { lt: new Date() } } });
  await db.sesionLogin.create({ data: { id: hashToken(token), usuarioId, expiraEn } });

  (await cookies()).set(COOKIE_SESION, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiraEn,
  });
}

export const obtenerUsuarioActual = cache(async (): Promise<UsuarioSesion | null> => {
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  if (!token) return null;

  const sesion = await db.sesionLogin.findUnique({
    where: { id: hashToken(token) },
    include: { usuario: { select: { id: true, nombreCompleto: true, rol: true, activo: true } } },
  });
  if (!sesion || sesion.expiraEn <= new Date() || !sesion.usuario.activo) return null;

  const { id, nombreCompleto, rol } = sesion.usuario;
  return { id, nombreCompleto, rol };
});

export async function cerrarSesion(): Promise<void> {
  const almacen = await cookies();
  const token = almacen.get(COOKIE_SESION)?.value;
  if (token) await db.sesionLogin.deleteMany({ where: { id: hashToken(token) } });
  almacen.delete(COOKIE_SESION);
}
