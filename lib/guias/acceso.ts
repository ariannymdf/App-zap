import { db } from "@/lib/db";
import { esEquipo } from "@/lib/auth/roles";
import type { UsuarioSesion } from "@/lib/auth/session";

export async function puedeVerImagen(usuario: UsuarioSesion, preguntaId: string): Promise<boolean> {
  const pregunta = await db.pregunta.findUnique({
    where: { id: preguntaId },
    select: {
      imagenRuta: true,
      guia: {
        select: {
          publicada: true,
          cursos: { select: { cursoId: true } },
        },
      },
    },
  });
  if (!pregunta?.imagenRuta) return false;
  if (esEquipo(usuario.rol)) return true;
  if (!pregunta.guia.publicada) return false;

  const cursoIds = pregunta.guia.cursos.map((curso) => curso.cursoId);
  if (cursoIds.length === 0) return false;

  const inscrito = await db.inscripcion.findFirst({
    where: { alumnoId: usuario.id, hasta: null, cursoId: { in: cursoIds } },
    select: { id: true },
  });
  return Boolean(inscrito);
}

export async function alumnoPuedeVerGuia(alumnoId: string, guiaId: string): Promise<boolean> {
  const guia = await db.guia.findUnique({
    where: { id: guiaId },
    select: {
      publicada: true,
      cursos: { select: { cursoId: true } },
    },
  });
  if (!guia?.publicada) return false;

  const cursoIds = guia.cursos.map((curso) => curso.cursoId);
  if (cursoIds.length === 0) return false;

  const inscrito = await db.inscripcion.findFirst({
    where: { alumnoId, hasta: null, cursoId: { in: cursoIds } },
    select: { id: true },
  });
  return Boolean(inscrito);
}
