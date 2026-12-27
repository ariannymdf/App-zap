import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { obtenerUsuarioActual } from "@/lib/auth/session";
import { esAlumno } from "@/lib/auth/roles";
import { alumnoPuedeVerGuia } from "@/lib/guias/acceso";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return Response.json({ error: "Inicia sesión." }, { status: 401 });
  if (!esAlumno(usuario.rol)) return Response.json({ error: "Solo un alumno puede responder." }, { status: 403 });

  const { id } = await params;
  if (!(await alumnoPuedeVerGuia(usuario.id, id))) {
    return Response.json({ error: "Esta guía no está disponible." }, { status: 404 });
  }

  const yaRespondio = await db.intentoGuia.findUnique({
    where: { guiaId_alumnoId: { guiaId: id, alumnoId: usuario.id } },
    select: { id: true },
  });
  if (yaRespondio) return Response.json({ error: "Ya respondiste esta guía." }, { status: 409 });

  let cuerpo: { respuestas?: unknown };
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "No se pudieron leer las respuestas." }, { status: 400 });
  }

  const elegidas = cuerpo.respuestas;
  if (!elegidas || typeof elegidas !== "object" || Array.isArray(elegidas)) {
    return Response.json({ error: "Marca una alternativa en cada pregunta." }, { status: 400 });
  }
  const mapa = elegidas as Record<string, unknown>;

  const preguntas = await db.pregunta.findMany({
    where: { guiaId: id },
    orderBy: { orden: "asc" },
    select: {
      id: true,
      alternativas: { select: { id: true, esCorrecta: true } },
    },
  });
  if (preguntas.length === 0) return Response.json({ error: "La guía no tiene preguntas." }, { status: 400 });

  const respuestas: { preguntaId: string; alternativaId: string; correcta: boolean }[] = [];
  for (const pregunta of preguntas) {
    const alternativaId = mapa[pregunta.id];
    if (typeof alternativaId !== "string") {
      return Response.json({ error: "Marca una alternativa en cada pregunta." }, { status: 400 });
    }
    const alternativa = pregunta.alternativas.find((item) => item.id === alternativaId);
    if (!alternativa) return Response.json({ error: "Hay una alternativa que no pertenece a la guía." }, { status: 400 });
    respuestas.push({ preguntaId: pregunta.id, alternativaId, correcta: alternativa.esCorrecta });
  }

  const correctas = respuestas.filter((respuesta) => respuesta.correcta).length;

  try {
    await db.intentoGuia.create({
      data: {
        guiaId: id,
        alumnoId: usuario.id,
        correctas,
        total: preguntas.length,
        respuestas: {
          create: respuestas.map((respuesta) => ({
            preguntaId: respuesta.preguntaId,
            alternativaId: respuesta.alternativaId,
          })),
        },
      },
    });
  } catch {
    return Response.json({ error: "Ya respondiste esta guía." }, { status: 409 });
  }

  revalidatePath("/alumno");
  revalidatePath(`/alumno/guias/${id}`);
  return Response.json({ correctas, total: preguntas.length });
}
