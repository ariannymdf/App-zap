import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esAlumno } from "@/lib/auth/roles";
import Link from "next/link";
import { diaSemanaChile, nombreTipo } from "@/lib/horario";
import HorarioAlumno from "@/components/HorarioAlumno";
import ResultadosAlumno from "@/components/ResultadosAlumno";
import { resultadosDeAlumno } from "@/lib/resultados";

const INDICE = [
  { id: "horario", titulo: "Horario" },
  { id: "resultados", titulo: "Resultados" },
  { id: "ensayos", titulo: "Ensayos" },
  { id: "materiales", titulo: "Materiales" },
];

export default async function InicioAlumno() {
  const usuario = await requerirRol(esAlumno);
  const inscripciones = await db.inscripcion.findMany({
    where: { alumnoId: usuario.id, hasta: null },
    include: { curso: { include: { bloques: { orderBy: { orden: "asc" } } } } },
    orderBy: { curso: { prueba: "asc" } },
  });
  const cursoIds = inscripciones.map((inscripcion) => inscripcion.cursoId);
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

  const grupos = await resultadosDeAlumno(usuario.id, inscripciones.map(({ curso }) => curso));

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

      <section id="horario" className="scroll-mt-20 py-8" aria-label="Horario">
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

      <section id="resultados" className="scroll-mt-20 border-t border-slate-200 py-8">
        <ResultadosAlumno grupos={grupos} />
      </section>

      <section id="materiales" className="scroll-mt-20 border-t border-slate-200 py-8">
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
