import Link from "next/link";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";

export default async function ListaEnsayosPanel() {
  await requerirRol(esEquipo);

  const cursos = await db.curso.findMany({
    orderBy: [{ prueba: "asc" }, { codigo: "asc" }],
    include: {
      _count: {
        select: {
          inscripciones: { where: { hasta: null } },
          ensayos: true,
        },
      },
    },
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-rey-800">Ensayos</h1>
      <p className="mt-1 text-slate-600">Elige un curso para ver a sus alumnos y cargar buenas, malas y omitidas.</p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {cursos.map((curso) => {
          const esM1 = curso.prueba === "M1";
          return (
            <li key={curso.id}>
              <Link
                href={`/panel/ensayos/${curso.id}`}
                className={`block rounded-2xl bg-white p-4 shadow-sm ring-1 ${
                  esM1 ? "ring-rey-100 hover:ring-rey-700" : "ring-emerald-100 hover:ring-verde-700"
                }`}
              >
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${
                    esM1 ? "bg-rey-700" : "bg-verde-700"
                  }`}
                >
                  {curso.prueba}
                </span>
                <p className="mt-2 text-lg font-bold text-slate-900">{curso.codigo}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {curso._count.inscripciones} {curso._count.inscripciones === 1 ? "alumno" : "alumnos"} ·{" "}
                  {curso._count.ensayos} {curso._count.ensayos === 1 ? "ensayo" : "ensayos"}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
