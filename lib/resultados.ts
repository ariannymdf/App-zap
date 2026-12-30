import { db } from "@/lib/db";
import { porcentajeLogro, totalPreguntas } from "@/lib/ensayos/logro";
import type { GrupoResultados } from "@/components/ResultadosAlumno";

type CursoAlumno = { id: string; codigo: string; prueba: string };

/** Diagnósticos y ensayos de un alumno, agrupados por prueba, con el promedio de su curso. */
export async function resultadosDeAlumno(alumnoId: string, cursos: CursoAlumno[]): Promise<GrupoResultados[]> {
  const cursoIds = cursos.map((curso) => curso.id);
  const [resultados, ensayos] = await Promise.all([
    db.resultado.findMany({
      where: { alumnoId },
      orderBy: { prueba: "asc" },
    }),
    db.conteoEnsayo.findMany({
      where: { alumnoId, ensayo: { cursoId: { in: cursoIds } } },
      orderBy: { ensayo: { creadoEn: "desc" } },
      include: { ensayo: { include: { curso: { select: { codigo: true, prueba: true } } } } },
    }),
  ]);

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

  return pruebas.map((prueba) => ({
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
}
