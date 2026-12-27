import Link from "next/link";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import { diaSemanaChile, nombreDia } from "@/lib/horario";

type BloquePanel = { id: string; diaSemana: number; horaInicio: string; horaFin: string };

type CursoPanel = {
  id: string;
  codigo: string;
  prueba: string;
  cupo: number;
  bloques: BloquePanel[];
  _count: { inscripciones: number };
};

function minutos(hora: string): number {
  const [horas, mins] = hora.split(":").map(Number);
  return horas * 60 + mins;
}

export default async function InicioPanel() {
  await requerirRol(esEquipo);

  const [totalAlumnos, cursos] = await Promise.all([
    db.usuario.count({ where: { rol: "alumno", activo: true } }),
    db.curso.findMany({
      orderBy: [{ prueba: "asc" }, { codigo: "asc" }],
      include: {
        bloques: { orderBy: { orden: "asc" } },
        _count: { select: { inscripciones: { where: { hasta: null } } } },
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
  const hoy = diaSemanaChile();
  const nombreHoy = hoy === 7 ? "domingo" : nombreDia(hoy).toLowerCase();
  const clasesHoy = cursos
    .flatMap((curso) =>
      curso.bloques.filter((bloque) => bloque.diaSemana === hoy).map((bloque) => ({ curso, bloque })),
    )
    .sort(
      (a, b) =>
        minutos(a.bloque.horaInicio) - minutos(b.bloque.horaInicio) ||
        minutos(a.bloque.horaFin) - minutos(b.bloque.horaFin) ||
        a.curso.prueba.localeCompare(b.curso.prueba) ||
        a.curso.codigo.localeCompare(b.curso.codigo),
    );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <section className="mb-8" aria-labelledby="clases-hoy">
        <div className="flex items-center gap-3">
          <span className="h-8 w-1.5 shrink-0 rounded-full bg-rey-700" />
          <h1 id="clases-hoy" className="text-2xl font-bold text-rey-800">
            {clasesHoy.length > 0 ? `Hoy ${nombreHoy} tus clases son` : `Hoy ${nombreHoy} no tienes clases.`}
          </h1>
        </div>
        {clasesHoy.length > 0 && (
          <ol className="mt-4 grid gap-4 sm:grid-cols-2">
            {clasesHoy.map(({ curso, bloque }) => (
              <TarjetaCurso key={bloque.id} curso={curso} claseHoy={bloque} />
            ))}
          </ol>
        )}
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

      <ListaCursos titulo="Cursos M1" cursos={cursosM1} tono="m1" />
      <ListaCursos titulo="Cursos M2" cursos={cursosM2} tono="m2" />
    </main>
  );
}

function ListaCursos({ titulo, cursos, tono }: { titulo: string; cursos: CursoPanel[]; tono: "m1" | "m2" }) {
  const esM1 = tono === "m1";

  return (
    <section className="py-8">
      <div className="flex items-center gap-3">
        <span className={`h-8 w-1.5 rounded-full ${esM1 ? "bg-rey-700" : "bg-verde-700"}`} />
        <h2 className={`text-2xl font-bold ${esM1 ? "text-rey-800" : "text-verde-800"}`}>{titulo}</h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${
            esM1 ? "bg-rey-50 text-rey-800" : "bg-emerald-50 text-verde-800"
          }`}
        >
          {cursos.length}
        </span>
      </div>

      {cursos.length === 0 ? (
        <p className="mt-3 text-slate-600">Todavía no hay cursos cargados.</p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {cursos.map((curso) => (
            <TarjetaCurso key={curso.id} curso={curso} />
          ))}
        </ul>
      )}
    </section>
  );
}

function TarjetaCurso({ curso, claseHoy }: { curso: CursoPanel; claseHoy?: BloquePanel }) {
  const esM1 = curso.prueba === "M1";
  const inscritos = curso._count.inscripciones;
  const libres = Math.max(0, curso.cupo - inscritos);
  const ocupacion = curso.cupo === 0 ? 0 : Math.min(100, Math.round((inscritos / curso.cupo) * 100));
  const bloques = claseHoy ? [claseHoy] : curso.bloques;

  return (
    <li className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start gap-3">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${
            esM1 ? "bg-rey-700" : "bg-verde-700"
          }`}
        >
          {curso.prueba}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-lg font-bold text-slate-900">{curso.codigo}</p>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {bloques.map((bloque) => (
              <span
                key={bloque.id}
                className={`rounded-full px-2.5 py-1 text-xs ${
                  claseHoy
                    ? esM1
                      ? "bg-rey-700 font-semibold text-white"
                      : "bg-verde-700 font-semibold text-white"
                    : esM1
                      ? "bg-rey-50 font-medium text-rey-800"
                      : "bg-emerald-50 font-medium text-verde-800"
                }`}
              >
                {nombreDia(bloque.diaSemana)} {bloque.horaInicio}-{bloque.horaFin}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-slate-700">
            {inscritos} / {curso.cupo} alumnos
          </span>
          <span className={libres === 0 ? "font-semibold text-rey-800" : "text-slate-500"}>
            {libres === 0 ? "Completo" : `${libres} ${libres === 1 ? "cupo libre" : "cupos libres"}`}
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${esM1 ? "bg-rey-700" : "bg-verde-700"}`}
            style={{ width: `${ocupacion}%` }}
          />
        </div>
      </div>
    </li>
  );
}
