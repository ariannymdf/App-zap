import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import BotonEliminarEnsayo from "@/components/ensayos/BotonEliminarEnsayo";

export default async function CursoEnsayos({ params }: { params: Promise<{ cursoId: string }> }) {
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
      ensayos: {
        orderBy: { creadoEn: "desc" },
        include: { _count: { select: { conteos: true } } },
      },
    },
  });
  if (!curso) notFound();

  const esM1 = curso.prueba === "M1";

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/panel/ensayos" className="text-sm font-semibold text-rey-800">
        Volver a cursos
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${esM1 ? "bg-rey-700" : "bg-verde-700"}`}
          >
            {curso.prueba}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{curso.codigo}</h1>
          <p className="mt-1 text-slate-600">
            {curso.inscripciones.length} {curso.inscripciones.length === 1 ? "alumno" : "alumnos"}
          </p>
        </div>
        <Link
          href={`/panel/ensayos/${curso.id}/nuevo`}
          className="rounded-lg bg-rey-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Subir ensayo
        </Link>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-rey-800">Alumnos</h2>
        {curso.inscripciones.length === 0 ? (
          <p className="mt-2 text-slate-600">Este curso no tiene alumnos.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-200 rounded-2xl bg-white ring-1 ring-slate-200">
            {curso.inscripciones.map(({ alumno }) => (
              <li key={alumno.id} className="px-4 py-3 font-medium text-slate-800">
                {alumno.nombreCompleto}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-rey-800">Ensayos cargados</h2>
        {curso.ensayos.length === 0 ? (
          <p className="mt-2 text-slate-600">Todavía no hay ensayos en este curso.</p>
        ) : (
          <ul className="mt-3 grid gap-3">
            {curso.ensayos.map((ensayo) => (
              <li key={ensayo.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
                <div>
                  <p className="font-bold text-slate-900">{ensayo.nombre}</p>
                  <p className="text-sm text-slate-600">
                    {ensayo._count.conteos} {ensayo._count.conteos === 1 ? "alumno con conteo" : "alumnos con conteo"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/panel/ensayos/${curso.id}/${ensayo.id}/ver`}
                    className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-rey-800 ring-1 ring-rey-200"
                  >
                    Ver
                  </Link>
                  <Link
                    href={`/panel/ensayos/${curso.id}/${ensayo.id}`}
                    className="rounded-lg bg-rey-50 px-3 py-2 text-sm font-semibold text-rey-800 ring-1 ring-rey-100"
                  >
                    Corregir
                  </Link>
                  <BotonEliminarEnsayo ensayoId={ensayo.id} nombre={ensayo.nombre} cursoId={curso.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
