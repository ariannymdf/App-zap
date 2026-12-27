import Link from "next/link";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import FormularioAlumno from "@/components/alumnos/FormularioAlumno";

export default async function NuevoAlumno() {
  await requerirRol(esEquipo);

  const cursos = await db.curso.findMany({
    orderBy: [{ prueba: "asc" }, { codigo: "asc" }],
    select: {
      id: true,
      codigo: true,
      prueba: true,
      cupo: true,
      _count: { select: { inscripciones: { where: { hasta: null } } } },
    },
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/panel/alumnos" className="text-sm font-semibold text-rey-800">
        Volver a alumnos
      </Link>
      <h1 className="mt-3 text-2xl font-bold text-rey-800">Agregar alumno</h1>
      <p className="mt-1 text-slate-600">Completa sus datos y elige los cursos en los que quedará inscrito.</p>
      <div className="mt-6">
        <FormularioAlumno
          cursos={cursos
            .filter((curso) => curso._count.inscripciones < curso.cupo)
            .map((curso) => ({
              id: curso.id,
              codigo: curso.codigo,
              prueba: curso.prueba,
              libres: curso.cupo - curso._count.inscripciones,
            }))}
        />
      </div>
    </main>
  );
}
