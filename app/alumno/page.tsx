import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esAlumno } from "@/lib/auth/roles";
import Link from "next/link";
import { diaSemanaChile, nombreTipo } from "@/lib/horario";
import HorarioAlumno from "@/components/HorarioAlumno";
import ResultadosAlumno, { type GrupoResultados } from "@/components/ResultadosAlumno";
import { porcentajeLogro, totalPreguntas } from "@/lib/ensayos/logro";

const INDICE = [
  { id: "horario", titulo: "Horario" },
  { id: "resultados", titulo: "Resultados" },
  { id: "ensayos", titulo: "Ensayos" },
  { id: "materiales", titulo: "Materiales" },
];

export default async function InicioAlumno() {
  const usuario = await requerirRol(esAlumno);
  const [inscripciones, resultados] = await Promise.all([
    db.inscripcion.findMany({
      where: { alumnoId: usuario.id, hasta: null },
      include: { curso: { include: { bloques: { orderBy: { orden: "asc" } } } } },
      orderBy: { curso: { prueba: "asc" } },
    }),
    db.resultado.findMany({
      where: { alumnoId: usuario.id },
      orderBy: { prueba: "asc" },
    }),
  ]);
  const cursoIds = inscripciones.map((inscripcion) => inscripcion.cursoId);
  const ensayos = await db.conteoEnsayo.findMany({
    where: { alumnoId: usuario.id, ensayo: { cursoId: { in: cursoIds } } },
    orderBy: { ensayo: { creadoEn: "desc" } },
    include: { ensayo: { include: { curso: { select: { codigo: true, prueba: true } } } } },
  });
  const guias =
    cursoIds.length === 0
      ? []
      : await db.guia.findMany({
          where: { publicada: true, cursos: { some: { cursoId: { in: cursoIds } } } },
          orderBy: { creadoEn: "desc" },
          include: {
            intentos: { where: { alumnoId: usuario.id }, select: { correctas: true, total: true } },
          },
        });

  const cursos = inscripciones.map(({ curso }) => curso);
  const [promediosDiagnostico, sumasEnsayos] = await Promise.all([
    Promise.all(
      resultados.map(async (resultado) => {
        const curso = cursos.find((c) => c.prueba === resultado.prueba);
        if (!curso) return { id: resultado.id, promedio: null };
        const agregado = await db.resultado.aggregate({
          where: {
            prueba: resultado.prueba,
            nombreEnsayo: resultado.nombreEnsayo,
            alumno: {
              rol: "alumno",
              activo: true,
              inscripciones: { some: { cursoId: curso.id, hasta: null } },
            },
          },
          _avg: { puntaje: true },
        });
        return { id: resultado.id, promedio: agregado._avg.puntaje };
      }),
    ),
    ensayos.length === 0
      ? Promise.resolve([])
      : db.conteoEnsayo.groupBy({
          by: ["ensayoId"],
          where: { ensayoId: { in: ensayos.map((conteo) => conteo.ensayoId) } },
          _sum: { buenas: true, malas: true, omitidas: true },
          _count: { _all: true },
        }),
  ]);

  const promedioPorResultado = new Map(promediosDiagnostico.map((p) => [p.id, p.promedio]));
  const sumaPorEnsayo = new Map(sumasEnsayos.map((suma) => [suma.ensayoId, suma]));
  const pruebas = [
    ...new Set([
      ...cursos.map((curso) => curso.prueba),
      ...resultados.map((resultado) => resultado.prueba),
      ...ensayos.map((conteo) => conteo.ensayo.curso.prueba),
    ]),
  ].sort();

  const grupos: GrupoResultados[] = pruebas.map((prueba) => ({
    prueba,
    codigos: cursos.filter((curso) => curso.prueba === prueba).map((curso) => curso.codigo),
    diagnosticos: resultados
      .filter((resultado) => resultado.prueba === prueba)
      .map((resultado) => ({
        id: resultado.id,
        nombre: resultado.nombreEnsayo,
        puntaje: resultado.puntaje,
        promedio: promedioPorResultado.get(resultado.id) ?? null,
      })),
    ensayos: ensayos
      .filter((conteo) => conteo.ensayo.curso.prueba === prueba)
      .map((conteo) => {
        const agregado = sumaPorEnsayo.get(conteo.ensayoId);
        const buenas = agregado?._sum.buenas ?? 0;
        const totalCurso = agregado
          ? conteo.ensayo.totalPreguntas !== null
            ? conteo.ensayo.totalPreguntas * agregado._count._all
            : totalPreguntas(buenas, agregado._sum.malas ?? 0, agregado._sum.omitidas ?? 0)
          : 0;
        return {
          id: conteo.id,
          nombre: conteo.ensayo.nombre,
          codigo: conteo.ensayo.curso.codigo,
          buenas: conteo.buenas,
          malas: conteo.malas,
          omitidas: conteo.omitidas,
          total: conteo.ensayo.totalPreguntas ?? totalPreguntas(conteo.buenas, conteo.malas, conteo.omitidas),
          logroCurso: porcentajeLogro(buenas, totalCurso),
        };
      }),
  }));

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <nav aria-label="Índice" className="flex gap-2 overflow-x-auto pb-2">
        {INDICE.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="whitespace-nowrap rounded-full bg-rey-50 px-4 py-2 text-sm font-medium text-rey-800 ring-1 ring-rey-100 hover:bg-rey-100"
          >
            {s.titulo}
          </a>
        ))}
      </nav>

      <section id="horario" className="scroll-mt-6 py-8" aria-label="Horario">
        <HorarioAlumno
          hoyInicial={diaSemanaChile()}
          clases={inscripciones.flatMap(({ curso }) =>
            curso.bloques.map((bloque) => ({
              id: bloque.id,
              prueba: curso.prueba,
              codigo: curso.codigo,
              diaSemana: bloque.diaSemana,
              horaInicio: bloque.horaInicio,
              horaFin: bloque.horaFin,
            })),
          )}
        />
      </section>

      <section id="resultados" className="scroll-mt-6 border-t border-slate-200 py-8">
        <ResultadosAlumno grupos={grupos} />
      </section>

      <section id="materiales" className="scroll-mt-6 border-t border-slate-200 py-8">
        <h2 className="text-2xl font-bold text-rey-800">Materiales</h2>
        {guias.length === 0 ? (
          <p className="mt-3 text-slate-600">Todavía no hay guías publicadas para tus cursos.</p>
        ) : (
          <ul className="mt-4 grid gap-4">
            {guias.map((guia) => {
              const intento = guia.intentos[0];
              const esM1 = guia.prueba === "M1";
              return (
                <li key={guia.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${
                          esM1 ? "bg-rey-700" : "bg-verde-700"
                        }`}
                      >
                        {guia.prueba}
                      </span>
                      <p className="mt-2 text-lg font-bold text-slate-900">{guia.nombre}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        {guia.eje} · {guia.subtema}
                      </p>
                      {intento && (
                        <p className="mt-2 text-sm font-semibold text-rey-800">
                          Resultado: {intento.correctas} de {intento.total}
                        </p>
                      )}
                    </div>
                    <Link
                      href={`/alumno/guias/${guia.id}`}
                      className={`rounded-lg px-3 py-2 text-sm font-semibold text-white ${
                        esM1 ? "bg-rey-700" : "bg-verde-700"
                      }`}
                    >
                      {intento ? "Ver desglose" : "Responder"}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
