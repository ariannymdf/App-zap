import { revalidatePath } from "next/cache";
import { obtenerUsuarioActual } from "@/lib/auth/session";
import { esEquipo } from "@/lib/auth/roles";
import { eliminarAlumno, ErrorAlumno } from "@/lib/alumnos";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return Response.json({ error: "Inicia sesión." }, { status: 401 });
  if (!esEquipo(usuario.rol)) return Response.json({ error: "No puedes eliminar alumnos." }, { status: 403 });

  try {
    const { id } = await params;
    await eliminarAlumno(id);
    revalidatePath("/panel", "layout");
    revalidatePath("/alumno", "layout");
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof ErrorAlumno) return Response.json({ error: error.message }, { status: error.estado });
    return Response.json({ error: "No se pudo eliminar al alumno." }, { status: 500 });
  }
}
