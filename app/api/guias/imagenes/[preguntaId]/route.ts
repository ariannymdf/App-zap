import { db } from "@/lib/db";
import { obtenerUsuarioActual } from "@/lib/auth/session";
import { puedeVerImagen } from "@/lib/guias/acceso";
import { leerImagen } from "@/lib/guias/almacen";

export async function GET(_request: Request, { params }: { params: Promise<{ preguntaId: string }> }) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return new Response("No autorizado", { status: 401 });

  const { preguntaId } = await params;
  if (!(await puedeVerImagen(usuario, preguntaId))) return new Response("No encontrado", { status: 404 });

  const pregunta = await db.pregunta.findUnique({
    where: { id: preguntaId },
    select: { imagenRuta: true, imagenMime: true },
  });
  if (!pregunta?.imagenRuta) return new Response("No encontrado", { status: 404 });

  const imagen = await leerImagen(pregunta.imagenRuta);
  if (!imagen) return new Response("No encontrado", { status: 404 });

  return new Response(new Uint8Array(imagen.datos), {
    headers: {
      "Content-Type": pregunta.imagenMime || imagen.mime,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
