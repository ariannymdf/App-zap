import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { obtenerUsuarioActual } from "@/lib/auth/session";
import { esEquipo } from "@/lib/auth/roles";
import { corregirEnsayo, leerFilas, leerNombre, leerTotalPreguntas } from "@/lib/ensayos/guardar";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return Response.json({ error: "Inicia sesión." }, { status: 401 });
  if (!esEquipo(usuario.rol)) return Response.json({ error: "No puedes corregir ensayos." }, { status: 403 });

  const { id } = await params;
  const ensayo = await db.ensayo.findUnique({ where: { id }, select: { cursoId: true } });
  if (!ensayo) return Response.json({ error: "El ensayo no existe." }, { status: 404 });

  let cuerpo: { nombre?: unknown; filas?: unknown; totalPreguntas?: unknown };
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "No se pudo leer el ensayo." }, { status: 400 });
  }

  try {
    await corregirEnsayo(
      id,
      leerNombre(cuerpo.nombre),
      leerFilas(cuerpo.filas),
      leerTotalPreguntas(cuerpo.totalPreguntas),
    );
    revalidatePath("/panel/ensayos");
    revalidatePath(`/panel/ensayos/${ensayo.cursoId}`);
    revalidatePath("/alumno");
    return Response.json({ ok: true });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No se pudo corregir el ensayo.";
    return Response.json({ error: mensaje }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return Response.json({ error: "Inicia sesión." }, { status: 401 });
  if (!esEquipo(usuario.rol)) return Response.json({ error: "No puedes eliminar ensayos." }, { status: 403 });

  const { id } = await params;
  const ensayo = await db.ensayo.findUnique({ where: { id }, select: { id: true, cursoId: true } });
  if (!ensayo) return Response.json({ error: "El ensayo ya no existe." }, { status: 404 });

  await db.conteoEnsayo.deleteMany({ where: { ensayoId: id } });
  await db.ensayo.delete({ where: { id } });

  revalidatePath("/panel/ensayos");
  revalidatePath(`/panel/ensayos/${ensayo.cursoId}`);
  revalidatePath(`/panel/ensayos/${ensayo.cursoId}/${id}`);
  revalidatePath(`/panel/ensayos/${ensayo.cursoId}/${id}/ver`);
  revalidatePath("/alumno");
  return Response.json({ ok: true });
}
