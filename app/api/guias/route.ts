import { revalidatePath } from "next/cache";
import { obtenerUsuarioActual } from "@/lib/auth/session";
import { esEquipo } from "@/lib/auth/roles";
import { crearGuiaPublicada, guardarBorrador, leerGuiaEntrada } from "@/lib/guias/crear";

export async function POST(request: Request) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return Response.json({ error: "Inicia sesión." }, { status: 401 });
  if (!esEquipo(usuario.rol)) return Response.json({ error: "No puedes crear guías." }, { status: 403 });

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
    const id = borrador
      ? await guardarBorrador(entrada, imagenes, usuario.id)
      : await crearGuiaPublicada(entrada, imagenes, usuario.id);
    revalidatePath("/panel/guias");
    if (!borrador) revalidatePath("/alumno");
    return Response.json({ id, borrador });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No se pudo guardar la guía.";
    return Response.json({ error: mensaje }, { status: 400 });
  }
}
