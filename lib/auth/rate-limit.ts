import { db } from "@/lib/db";

const MAX_FALLOS = 5;
const VENTANA_MS = 15 * 60 * 1000;

function inicioVentana(): Date {
  return new Date(Date.now() - VENTANA_MS);
}

export async function estaBloqueado(rutCuerpo: string): Promise<boolean> {
  const fallos = await db.intentoLogin.count({
    where: { rutCuerpo, creadoEn: { gte: inicioVentana() } },
  });
  return fallos >= MAX_FALLOS;
}

export async function registrarFallo(rutCuerpo: string): Promise<void> {
  await db.intentoLogin.deleteMany({ where: { rutCuerpo, creadoEn: { lt: inicioVentana() } } });
  await db.intentoLogin.create({ data: { rutCuerpo } });
}

export async function limpiarFallos(rutCuerpo: string): Promise<void> {
  await db.intentoLogin.deleteMany({ where: { rutCuerpo } });
}
