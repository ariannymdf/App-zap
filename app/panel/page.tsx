import Link from "next/link";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import { diaSemanaChile } from "@/lib/horario";
import { porcentajeLogro, totalPreguntas } from "@/lib/ensayos/logro";
import HorarioAlumno from "@/components/HorarioAlumno";
import CursosPanel, { type CursoPanel } from "@/components/CursosPanel";

export default async function InicioPanel({
  searchParams,
}: {
  searchParams: Promise<{ curso?: string | string[]; ensayo?: string | string[] }>;
}) {
  await requerirRol(esEquipo);
  const { curso: cursoInicial, ensayo: ensayoInicial } = await searchParams;

  const [totalAlumnos, cursos] = await Promise.all([
    db.usuario.count({ where: { rol: "alumno", activo: true } }),
    db.curso.findMany({
      orderBy: [{ prueba: "asc" }, { codigo: "asc" }],
      include: {
        bloques: { orderBy: { orden: "asc" } },
        _count: { select: { inscripciones: { where: { hasta: null } } } },
        inscripciones: {
          where: { hasta: null, alumno: { rol: "alumno", activo: true } },
          orderBy: { alumno: { nombreCompleto: "asc" } },
          select: {
            alumno: {
              select: {
                id: true,
                nombreCompleto: true,
                resultados: { select: { prueba: true, puntaje: true } },
              },
            },
          },
        },
        ensayos: {
          orderBy: { creadoEn: "desc" },
          select: {
            id: true,
            nombre: true,
            totalPreguntas: true,
            conteos: {
              orderBy: { alumno: { nombreCompleto: "asc" } },
              select: {
                alumnoId: true,
                buenas: true,
                malas: true,
                omitidas: true,
                alumno: { select: { nombreCompleto: true } },
              },
            },
          },
        },
      },
    }),
  ]);
  const cursosM1 = cursos.filter((curso) => curso.prueba === "M1");
  const cursosM2 = cursos.filter((curso) => curso.prueba === "M2");
  const totalCursos = cursos.length;
  const porcentajeM1 = totalCursos === 0 ? 0 : Math.round((cursosM1.length / totalCursos) * 100);
  const porcentajeM2 = totalCursos === 0 ? 0 : 100 - porcentajeM1;
  const cuposLibres = cursos.reduce(
    (total, curso) => total + Math.max(0, curso.cupo - curso._count.inscripciones),
    0,
  );
  const clases = cursos.flatMap((curso) =>
    curso.bloques.map((bloque) => ({
      id: bloque.id,
      prueba: curso.prueba,
      codigo: curso.codigo,
      diaSemana: bloque.diaSemana,
      horaInicio: bloque.horaInicio,
      horaFin: bloque.horaFin,
      ocupacion: { inscritos: curso._count.inscripciones, cupo: curso.cupo },
    })),
  );

  const cursosPanel: CursoPanel[] = cursos.map((curso) => ({
    id: curso.id,
    codigo: curso.codigo,
    prueba: curso.prueba,
    cupo: curso.cupo,
    inscritos: curso._count.inscripciones,
    bloques: curso.bloques.map(({ id, diaSemana, horaInicio, horaFin }) => ({ id, diaSemana, horaInicio, horaFin })),
    alumnos: curso.inscripciones.map(({ alumno }) => ({
      id: alumno.id,
      nombre: alumno.nombreCompleto,
      diagnostico: alumno.resultados.find((r) => r.prueba === curso.prueba)?.puntaje ?? null,
    })),
    ensayos: curso.ensayos.map((ensayo) => {
      const conteos = ensayo.conteos.map(({ alumno, ...conteo }) => ({
        ...conteo,
        nombre: alumno.nombreCompleto,
        total: ensayo.totalPreguntas ?? totalPreguntas(conteo.buenas, conteo.malas, conteo.omitidas),
      }));
      return {
        id: ensayo.id,
        nombre: ensayo.nombre,
        total: ensayo.totalPreguntas,
        logro: porcentajeLogro(
          conteos.reduce((suma, c) => suma + c.buenas, 0),
          conteos.reduce((suma, c) => suma + c.total, 0),
        ),
        conteos,
      };
    }),
  }));

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <section className="mb-8" aria-label="Horario">
        <HorarioAlumno clases={clases} hoyInicial={diaSemanaChile()} equipo />
      </section>

      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <Link
          href="/panel/guias"
          className="flex items-center justify-between rounded-2xl bg-rey-700 px-5 py-4 text-white shadow-sm"
        >
          <span>
            <span className="block text-lg font-bold">Guías de práctica</span>
            <span className="text-sm text-white/80">Crea preguntas y envíalas a tus cursos.</span>
          </span>
          <span className="rounded-full bg-lima px-3 py-1 text-sm font-bold text-verde-800">Abrir</span>
        </Link>
        <Link
          href="/panel/ensayos"
          className="flex items-center justify-between rounded-2xl bg-verde-700 px-5 py-4 text-white shadow-sm"
        >
          <span>
            <span className="block text-lg font-bold">Ensayos</span>
            <span className="text-sm text-white/80">Carga buenas, malas y omitidas por curso.</span>
          </span>
          <span className="rounded-full bg-lima px-3 py-1 text-sm font-bold text-verde-800">Abrir</span>
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="relative flex flex-col justify-between gap-5 overflow-hidden rounded-xl bg-gradient-to-br from-rey-700 to-rey-900 p-5 text-white shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-8 w-8 text-lima"
                  aria-hidden="true"
                >
                  <circle cx="9" cy="8" r="4" />
                  <path d="M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2" />
                  <path d="M19 8v6M16 11h6" />
                </svg>
              </span>
              <div>
                <p className="text-sm text-white/80">Alumnos activos</p>
                <p className="mt-1 text-3xl font-bold">{totalAlumnos}</p>
              </div>
            </div>
            <div className="rounded-lg bg-white/10 px-3 py-2 text-right">
              <p className="text-xl font-bold">{cuposLibres}</p>
              <p className="text-xs text-white/80">{cuposLibres === 1 ? "cupo libre" : "cupos libres"}</p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href="/panel/alumnos/nuevo"
              className="whitespace-nowrap rounded-lg sm:flex-1 bg-lima px-4 py-3 text-center text-base font-bold text-verde-800 shadow-sm transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              + Agregar alumno
            </Link>
            <Link
              href="/panel/alumnos"
              className="rounded-lg px-2 py-1 text-center text-sm font-semibold text-white underline decoration-white/50 underline-offset-4 hover:decoration-white"
            >
              Ver todos los alumnos
            </Link>
          </div>
        </div>

        <div className="rounded-xl bg-white p-5 ring-1 ring-slate-200">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-slate-600">Cursos</p>
              <p className="mt-1 text-3xl font-bold text-rey-800">{totalCursos}</p>
            </div>
            <p className="text-sm text-slate-500">Total</p>
          </div>

          <div
            className="mt-4 flex h-3 overflow-hidden rounded-full bg-slate-100"
            role="img"
            aria-label={`${cursosM1.length} cursos de M1 y ${cursosM2.length} cursos de M2`}
          >
            {cursosM1.length > 0 && <span className="bg-rey-700" style={{ width: `${porcentajeM1}%` }} />}
            {cursosM2.length > 0 && <span className="bg-verde-700" style={{ width: `${porcentajeM2}%` }} />}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-rey-50 px-3 py-2">
              <p className="flex items-center gap-2 text-sm font-medium text-rey-800">
                <span className="h-2.5 w-2.5 rounded-full bg-rey-700" />
                M1
              </p>
              <p className="mt-1 text-xl font-bold text-rey-800">{cursosM1.length}</p>
            </div>
            <div className="rounded-lg bg-emerald-50 px-3 py-2">
              <p className="flex items-center gap-2 text-sm font-medium text-verde-800">
                <span className="h-2.5 w-2.5 rounded-full bg-verde-700" />
                M2
              </p>
              <p className="mt-1 text-xl font-bold text-verde-800">{cursosM2.length}</p>
            </div>
          </div>
        </div>
      </div>

      <CursosPanel
        cursos={cursosPanel}
        cursoInicial={typeof cursoInicial === "string" ? cursoInicial : undefined}
        ensayoInicial={typeof ensayoInicial === "string" ? ensayoInicial : undefined}
      />
    </main>
  );
}
