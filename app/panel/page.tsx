import Link from "next/link";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import { diaSemanaChile, nombreDia } from "@/lib/horario";

type CursoPanel = {
  id: string;
  codigo: string;
  prueba: string;
  cupo: number;
  bloques: { id: string; diaSemana: number; horaInicio: string; horaFin: string }[];
  _count: { inscripciones: number };
};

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
  const hoy = diaSemanaChile();
  const nombreHoy = hoy === 7 ? "domingo" : nombreDia(hoy).toLowerCase();

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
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
        <div className="rounded-xl bg-rey-50 p-5 ring-1 ring-rey-100">
          <p className="text-sm text-rey-800">Alumnos activos</p>
          <p className="mt-1 text-3xl font-bold text-rey-800">{totalAlumnos}</p>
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

      <p className="mt-6 text-sm text-slate-600">
        Hoy es {nombreHoy}. Los cursos con clase hoy quedan marcados.
      </p>

      <ListaCursos titulo="Cursos M1" cursos={cursosM1} tono="m1" hoy={hoy} />
      <ListaCursos titulo="Cursos M2" cursos={cursosM2} tono="m2" hoy={hoy} />
    </main>
  );
}

function ListaCursos({
  titulo,
  cursos,
  tono,
  hoy,
}: {
  titulo: string;
  cursos: CursoPanel[];
  tono: "m1" | "m2";
  hoy: number;
}) {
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
          {cursos.map((curso) => {
            const inscritos = curso._count.inscripciones;
            const libres = Math.max(0, curso.cupo - inscritos);
            const ocupacion = curso.cupo === 0 ? 0 : Math.min(100, Math.round((inscritos / curso.cupo) * 100));
            const esHoy = curso.bloques.some((bloque) => bloque.diaSemana === hoy);

            return (
              <li
                key={curso.id}
                className={`rounded-2xl p-4 shadow-sm ${
                  esHoy
                    ? esM1
                      ? "bg-rey-50 ring-2 ring-rey-700"
                      : "bg-emerald-50 ring-2 ring-verde-700"
                    : "bg-white ring-1 ring-slate-200"
                }`}
              >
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
                      {esHoy && (
                        <span className="rounded-full bg-lima px-2.5 py-0.5 text-xs font-bold text-verde-800">Hoy</span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {curso.bloques.map((bloque) => {
                        const bloqueHoy = bloque.diaSemana === hoy;
                        return (
                          <span
                            key={bloque.id}
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              bloqueHoy
                                ? esM1
                                  ? "bg-rey-700 text-white"
                                  : "bg-verde-700 text-white"
                                : esM1
                                  ? "bg-rey-50 text-rey-800"
                                  : "bg-emerald-50 text-verde-800"
                            }`}
                          >
                            {nombreDia(bloque.diaSemana)} {bloque.horaInicio}-{bloque.horaFin}
                          </span>
                        );
                      })}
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
          })}
        </ul>
      )}
    </section>
  );
}
