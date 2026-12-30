import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import { iniciales } from "@/lib/nombres";
import { resultadosDeAlumno } from "@/lib/resultados";
import ResultadosAlumno from "@/components/ResultadosAlumno";

export default async function PerfilAlumno({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ curso?: string | string[]; ensayo?: string | string[] }>;
}) {
  await requerirRol(esEquipo);
  const { id } = await params;
  const { curso, ensayo } = await searchParams;

  const [alumno, origen] = await Promise.all([
    db.usuario.findFirst({
      where: { id, rol: "alumno" },
      select: {
        id: true,
        nombreCompleto: true,
        inscripciones: {
          where: { hasta: null },
          orderBy: { curso: { prueba: "asc" } },
          select: { curso: { select: { id: true, codigo: true, prueba: true } } },
        },
      },
    }),
    typeof curso === "string"
      ? db.curso.findUnique({ where: { id: curso }, select: { id: true, codigo: true, prueba: true } })
      : null,
  ]);
  if (!alumno) notFound();

  const cursos = alumno.inscripciones.map((inscripcion) => inscripcion.curso);
  const grupos = await resultadosDeAlumno(alumno.id, cursos);
  const inicial = origen?.prueba ?? grupos[0]?.prueba;

  const volver = new URLSearchParams();
  if (origen) {
    volver.set("curso", origen.id);
    if (typeof ensayo === "string") volver.set("ensayo", ensayo);
  }

  return (
    <main className="mx-auto max-w-5xl scroll-mt-20 px-4 py-8">
      <Link
        href={origen ? `/panel?${volver.toString()}` : "/panel"}
        scroll={!origen}
        className="inline-flex items-center gap-2 rounded-full bg-rey-50 px-4 py-2 text-sm font-semibold text-rey-800 ring-1 ring-rey-100 transition hover:bg-rey-100"
      >
        <span aria-hidden="true">←</span>
        {origen ? `Volver al curso ${origen.codigo}` : "Volver a cursos"}
      </Link>

      <section
        className={`desplegar relative mt-5 overflow-clip rounded-3xl p-5 text-white shadow-md sm:p-7 ${
          inicial === "M2"
            ? "bg-gradient-to-br from-verde-600 via-verde-700 to-verde-800"
            : "bg-gradient-to-br from-rey-700 via-rey-800 to-rey-900"
        }`}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[32px] border-white/5" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 h-52 w-52 rounded-full bg-white/5" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
          <span aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-lima text-2xl font-bold text-verde-800 shadow-sm">
            {iniciales(alumno.nombreCompleto)}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lima">Perfil del alumno</p>
            <h1 className="mt-1 break-words text-2xl font-bold leading-tight sm:text-3xl">{alumno.nombreCompleto}</h1>
            <div className="mt-3 flex flex-wrap gap-2">
              {cursos.length === 0 && <p className="text-sm text-white/80">Sin cursos activos</p>}
              {cursos.map((c) => (
                <span key={c.id} className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20">
                  {c.prueba} · Curso {c.codigo}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-8">
        <ResultadosAlumno grupos={grupos} perfil inicial={inicial} />
      </section>
    </main>
  );
}
