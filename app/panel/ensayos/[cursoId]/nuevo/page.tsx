import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import FormularioEnsayo from "@/components/ensayos/FormularioEnsayo";

export default async function NuevoEnsayo({ params }: { params: Promise<{ cursoId: string }> }) {
  await requerirRol(esEquipo);
  const { cursoId } = await params;

  const curso = await db.curso.findUnique({
    where: { id: cursoId },
    include: {
      inscripciones: {
        where: { hasta: null, alumno: { rol: "alumno", activo: true } },
        include: { alumno: { select: { id: true, nombreCompleto: true } } },
        orderBy: { alumno: { nombreCompleto: "asc" } },
      },
    },
  });
  if (!curso) notFound();

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link href={`/panel/ensayos/${curso.id}`} className="text-sm font-semibold text-rey-800">
        Volver al curso
      </Link>
      <h1 className="mt-3 text-2xl font-bold text-rey-800">Subir ensayo</h1>
      <p className="mt-1 text-slate-600">
        {curso.prueba} · {curso.codigo}. Anota buenas, malas y omitidas. Si un alumno no rindió, deja su fila vacía.
      </p>
      <div className="mt-6">
        <FormularioEnsayo
          cursoId={curso.id}
          alumnos={curso.inscripciones.map(({ alumno }) => ({
            id: alumno.id,
            nombreCompleto: alumno.nombreCompleto,
          }))}
        />
      </div>
    </main>
  );
}
