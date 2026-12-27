import { revalidatePath } from "next/cache";
import { obtenerUsuarioActual } from "@/lib/auth/session";
import { esEquipo } from "@/lib/auth/roles";
import { ErrorAlumno, inscribirAlumno } from "@/lib/alumnos";

export async function POST(request: Request) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return Response.json({ error: "Inicia sesión." }, { status: 401 });
  if (!esEquipo(usuario.rol)) return Response.json({ error: "No puedes inscribir alumnos." }, { status: 403 });

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "No se pudieron leer los datos del alumno." }, { status: 400 });
  }

  try {
    const id = await inscribirAlumno(cuerpo);
    revalidatePath("/panel", "layout");
    revalidatePath("/alumno", "layout");
    return Response.json({ id }, { status: 201 });
  } catch (error) {
    if (error instanceof ErrorAlumno) return Response.json({ error: error.message }, { status: error.estado });
    return Response.json({ error: "No se pudo inscribir al alumno." }, { status: 500 });
  }
}
