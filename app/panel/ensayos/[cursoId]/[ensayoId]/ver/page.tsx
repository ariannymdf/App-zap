import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import AnilloLogro from "@/components/ensayos/AnilloLogro";
import { formatoNumero, porcentajeLogro, totalPreguntas } from "@/lib/ensayos/logro";

type FilaVista = {
  id: string;
  nombre: string;
  buenas: number | null;
  malas: number | null;
  omitidas: number | null;
  fuera: boolean;
};

function BarraConteo({ buenas, malas, omitidas }: { buenas: number; malas: number; omitidas: number }) {
  const total = buenas + malas + omitidas;
  if (total === 0) {
    return <div className="mt-2 h-1.5 rounded-full bg-slate-100" />;
  }
  return (
    <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-slate-100">
      <span className="bg-verde-700" style={{ width: `${(buenas / total) * 100}%` }} />
      <span className="bg-rey-700" style={{ width: `${(malas / total) * 100}%` }} />
      <span className="bg-slate-300" style={{ width: `${(omitidas / total) * 100}%` }} />
    </div>
  );
}

export default async function VerEnsayo({
  params,
}: {
  params: Promise<{ cursoId: string; ensayoId: string }>;
}) {
  await requerirRol(esEquipo);
  const { cursoId, ensayoId } = await params;

  const ensayo = await db.ensayo.findUnique({
    where: { id: ensayoId },
    include: { curso: true, conteos: true },
  });
  if (!ensayo || ensayo.cursoId !== cursoId) notFound();

  const inscripciones = await db.inscripcion.findMany({
    where: { cursoId, hasta: null, alumno: { rol: "alumno", activo: true } },
    include: { alumno: { select: { id: true, nombreCompleto: true } } },
    orderBy: { alumno: { nombreCompleto: "asc" } },
  });

  const conteoPorAlumno = new Map(ensayo.conteos.map((conteo) => [conteo.alumnoId, conteo]));
  const alumnosActuales = new Set(inscripciones.map((inscripcion) => inscripcion.alumnoId));
  const idsFuera = ensayo.conteos
    .filter((conteo) => !alumnosActuales.has(conteo.alumnoId))
    .map((conteo) => conteo.alumnoId);
  const alumnosFuera =
    idsFuera.length === 0
      ? []
      : await db.usuario.findMany({
          where: { id: { in: idsFuera } },
          select: { id: true, nombreCompleto: true },
          orderBy: { nombreCompleto: "asc" },
        });

  const filas: FilaVista[] = [
    ...inscripciones.map(({ alumno }) => {
      const conteo = conteoPorAlumno.get(alumno.id);
      return {
        id: alumno.id,
        nombre: alumno.nombreCompleto,
        buenas: conteo?.buenas ?? null,
        malas: conteo?.malas ?? null,
        omitidas: conteo?.omitidas ?? null,
        fuera: false,
      };
    }),
    ...alumnosFuera.map((alumno) => {
      const conteo = conteoPorAlumno.get(alumno.id);
      return {
        id: alumno.id,
        nombre: alumno.nombreCompleto,
        buenas: conteo?.buenas ?? null,
        malas: conteo?.malas ?? null,
        omitidas: conteo?.omitidas ?? null,
        fuera: true,
      };
    }),
  ];

  const conConteo = filas.filter(
    (fila): fila is FilaVista & { buenas: number; malas: number; omitidas: number } =>
      fila.buenas !== null && fila.malas !== null && fila.omitidas !== null,
  );
  const rindieron = conConteo.length;
  const noRindieron = filas.filter((fila) => !fila.fuera && fila.buenas === null).length;
  const promedioBuenas = rindieron === 0 ? 0 : conConteo.reduce((suma, fila) => suma + fila.buenas, 0) / rindieron;
  const promedioMalas = rindieron === 0 ? 0 : conConteo.reduce((suma, fila) => suma + fila.malas, 0) / rindieron;
  const promedioOmitidas = rindieron === 0 ? 0 : conConteo.reduce((suma, fila) => suma + fila.omitidas, 0) / rindieron;
  const logroCurso = porcentajeLogro(
    promedioBuenas,
    ensayo.totalPreguntas ?? totalPreguntas(promedioBuenas, promedioMalas, promedioOmitidas),
  );
  const esM1 = ensayo.curso.prueba === "M1";

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link href={`/panel/ensayos/${cursoId}`} className="text-sm font-semibold text-rey-800">
        Volver al curso
      </Link>

      <section
        className={`mt-4 overflow-hidden rounded-3xl px-5 py-5 text-white shadow-sm ${esM1 ? "bg-rey-700" : "bg-verde-700"}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold">
              {ensayo.curso.prueba} · {ensayo.curso.codigo}
            </span>
            <h1 className="mt-3 break-words text-2xl font-bold">{ensayo.nombre}</h1>
            <p className="mt-1 text-sm text-white/80">
              {ensayo.totalPreguntas
                ? `Total: ${ensayo.totalPreguntas} ${ensayo.totalPreguntas === 1 ? "pregunta" : "preguntas"}`
                : "Total de preguntas sin indicar"}
            </p>
          </div>
          <Link
            href={`/panel/ensayos/${cursoId}/${ensayo.id}`}
            className="ml-auto shrink-0 rounded-full bg-lima px-4 py-2 text-sm font-bold text-verde-800"
          >
            Corregir
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white/10 px-3 py-3">
            <p className="text-xs font-semibold text-white/70">Rindieron</p>
            <p className="mt-1 text-2xl font-bold">{rindieron}</p>
          </div>
          <div className="rounded-2xl bg-white/10 px-3 py-3">
            <p className="text-xs font-semibold text-white/70">No rindieron</p>
            <p className="mt-1 text-2xl font-bold">{noRindieron}</p>
          </div>
          <div className="rounded-2xl bg-white/10 px-3 py-3">
            <p className="text-xs font-semibold text-white/70">En la lista</p>
            <p className="mt-1 text-2xl font-bold">{filas.length}</p>
          </div>
        </div>
      </section>

      <section className="mt-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-lg font-bold text-slate-900">Estadística del curso</h2>
        {rindieron === 0 ? (
          <p className="mt-2 text-sm text-slate-600">Todavía no hay conteos para calcular el promedio.</p>
        ) : (
          <div className="mt-4 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <p className="text-sm text-slate-600">Promedio de quienes rindieron.</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-emerald-50 px-3 py-3 text-center">
                  <p className="text-xs font-semibold text-verde-800">Buenas</p>
                  <p className="mt-1 text-2xl font-bold text-verde-800">{formatoNumero(promedioBuenas)}</p>
                </div>
                <div className="rounded-2xl bg-rey-50 px-3 py-3 text-center">
                  <p className="text-xs font-semibold text-rey-800">Malas</p>
                  <p className="mt-1 text-2xl font-bold text-rey-800">{formatoNumero(promedioMalas)}</p>
                </div>
                <div className="rounded-2xl bg-slate-100 px-3 py-3 text-center">
                  <p className="text-xs font-semibold text-slate-600">Omitidas</p>
                  <p className="mt-1 text-2xl font-bold text-slate-700">{formatoNumero(promedioOmitidas)}</p>
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-600">
                {ensayo.totalPreguntas
                  ? `El logro es el promedio de buenas respecto del total de ${ensayo.totalPreguntas} preguntas.`
                  : "El logro es el promedio de buenas respecto del total promedio de preguntas."}
              </p>
            </div>
            <AnilloLogro porcentaje={logroCurso} etiqueta="Logro del curso" />
          </div>
        )}
      </section>

      <section className="mt-5 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">
        <div className="hidden grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(4.5rem,0.6fr))] gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500 sm:grid">
          <span>Alumno</span>
          <span className="text-center text-verde-800">Buenas</span>
          <span className="text-center text-rey-800">Malas</span>
          <span className="text-center">Omitidas</span>
        </div>

        {filas.length === 0 ? (
          <p className="px-4 py-6 text-slate-600">Este curso no tiene alumnos.</p>
        ) : (
          <ul>
            {filas.map((fila, indice) => {
              const rindio = fila.buenas !== null && fila.malas !== null && fila.omitidas !== null;
              return (
                <li
                  key={fila.id}
                  className={`px-4 py-4 ${indice > 0 ? "border-t border-slate-100" : ""} ${rindio ? "" : "bg-slate-50/80"}`}
                >
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(4.5rem,0.6fr))] sm:items-center">
                    <div>
                      <p className="font-semibold text-slate-900">{fila.nombre}</p>
                      {fila.fuera && <p className="text-xs font-medium text-slate-500">Ya no está en el curso</p>}
                      {!rindio && <p className="text-xs font-medium text-slate-500">No rindió</p>}
                      {rindio && (
                        <BarraConteo buenas={fila.buenas ?? 0} malas={fila.malas ?? 0} omitidas={fila.omitidas ?? 0} />
                      )}
                    </div>
                    {rindio ? (
                      <div className="grid grid-cols-3 gap-2 sm:contents">
                        <p className="rounded-xl bg-emerald-50 px-2 py-2 text-center text-lg font-bold text-verde-800">
                          <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide sm:hidden">
                            Buenas
                          </span>
                          {fila.buenas}
                        </p>
                        <p className="rounded-xl bg-rey-50 px-2 py-2 text-center text-lg font-bold text-rey-800">
                          <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide sm:hidden">
                            Malas
                          </span>
                          {fila.malas}
                        </p>
                        <p className="rounded-xl bg-slate-100 px-2 py-2 text-center text-lg font-bold text-slate-700">
                          <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide sm:hidden">
                            Omitidas
                          </span>
                          {fila.omitidas}
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 sm:contents">
                        <p className="rounded-xl bg-white px-2 py-2 text-center text-lg font-bold text-slate-300 ring-1 ring-slate-100">
                          —
                        </p>
                        <p className="rounded-xl bg-white px-2 py-2 text-center text-lg font-bold text-slate-300 ring-1 ring-slate-100">
                          —
                        </p>
                        <p className="rounded-xl bg-white px-2 py-2 text-center text-lg font-bold text-slate-300 ring-1 ring-slate-100">
                          —
                        </p>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-verde-700" /> Buenas
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rey-700" /> Malas
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-slate-300" /> Omitidas
        </span>
      </p>
    </main>
  );
}
