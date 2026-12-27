import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { obtenerUsuarioActual } from "@/lib/auth/session";
import { esEquipo } from "@/lib/auth/roles";
import { borrarImagenes } from "@/lib/guias/almacen";
import { guardarBorrador, leerGuiaEntrada, publicarBorrador } from "@/lib/guias/crear";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return Response.json({ error: "Inicia sesión." }, { status: 401 });
  if (!esEquipo(usuario.rol)) return Response.json({ error: "No puedes editar guías." }, { status: 403 });

  const { id } = await params;
  let formulario: FormData;
  try {
    formulario = await request.formData();
  } catch {
    return Response.json({ error: "No se pudo leer la guía." }, { status: 400 });
  }

  const crudo = formulario.get("datos");
  if (typeof crudo !== "string") return Response.json({ error: "Faltan los datos de la guía." }, { status: 400 });

  try {
    const entrada = leerGuiaEntrada(JSON.parse(crudo));
    const imagenes = entrada.preguntas.map((_, indice) => {
      const archivo = formulario.get(`imagen-${indice}`);
      return archivo instanceof File && archivo.size > 0 ? archivo : null;
    });
    const borrador = formulario.get("accion") === "borrador";
    if (borrador) await guardarBorrador(entrada, imagenes, usuario.id, id);
    else await publicarBorrador(id, entrada, imagenes);
    revalidatePath("/panel/guias");
    revalidatePath(`/panel/guias/${id}`);
    revalidatePath(`/panel/guias/${id}/editar`);
    if (!borrador) revalidatePath("/alumno");
    return Response.json({ id, borrador });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No se pudo guardar la guía.";
    return Response.json({ error: mensaje }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return Response.json({ error: "Inicia sesión." }, { status: 401 });
  if (!esEquipo(usuario.rol)) return Response.json({ error: "No puedes eliminar guías." }, { status: 403 });

  const { id } = await params;
  const guia = await db.guia.findUnique({
    where: { id },
    select: { id: true, preguntas: { select: { imagenRuta: true } } },
  });
  if (!guia) return Response.json({ error: "La guía ya no existe." }, { status: 404 });

  const rutas = guia.preguntas.map((pregunta) => pregunta.imagenRuta).filter((ruta): ruta is string => Boolean(ruta));

  await db.guia.delete({ where: { id } });

  try {
    await borrarImagenes(rutas);
  } catch {
    return Response.json({
      ok: true,
      aviso: "La guía se borró de la base, pero alguna imagen no se pudo quitar del almacenamiento.",
    });
  }

  revalidatePath("/panel/guias");
  revalidatePath("/alumno");
  return Response.json({ ok: true });
}
