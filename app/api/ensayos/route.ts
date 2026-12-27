import { revalidatePath } from "next/cache";
import { obtenerUsuarioActual } from "@/lib/auth/session";
import { esEquipo } from "@/lib/auth/roles";
import { crearEnsayo, leerFilas, leerNombre, leerTotalPreguntas } from "@/lib/ensayos/guardar";

export async function POST(request: Request) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return Response.json({ error: "Inicia sesión." }, { status: 401 });
  if (!esEquipo(usuario.rol)) return Response.json({ error: "No puedes cargar ensayos." }, { status: 403 });

  let cuerpo: { cursoId?: unknown; nombre?: unknown; filas?: unknown; totalPreguntas?: unknown };
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "No se pudo leer el ensayo." }, { status: 400 });
  }

  if (typeof cuerpo.cursoId !== "string" || !cuerpo.cursoId) {
    return Response.json({ error: "Elige un curso." }, { status: 400 });
  }

  try {
    const id = await crearEnsayo(
      cuerpo.cursoId,
      leerNombre(cuerpo.nombre),
      leerFilas(cuerpo.filas),
      leerTotalPreguntas(cuerpo.totalPreguntas),
    );
    revalidatePath("/panel/ensayos");
    revalidatePath(`/panel/ensayos/${cuerpo.cursoId}`);
    revalidatePath("/alumno");
    return Response.json({ id });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No se pudo guardar el ensayo.";
    return Response.json({ error: mensaje }, { status: 400 });
  }
}
