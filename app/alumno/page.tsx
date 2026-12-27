import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esAlumno } from "@/lib/auth/roles";
import Link from "next/link";
import { nombreDia, nombreTipo } from "@/lib/horario";
import AnilloLogro from "@/components/ensayos/AnilloLogro";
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

      <section id="horario" className="scroll-mt-6 py-8">
        <h2 className="text-2xl font-bold text-rey-800">Horario</h2>
        {inscripciones.length === 0 ? (
          <p className="mt-3 text-slate-600">Todavía no tienes clases asignadas.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {inscripciones.map(({ id, curso }) => (
              <li key={id} className="flex items-start gap-4 py-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-rey-700 text-sm font-bold text-white">
                  {curso.prueba}
                </span>
                <div>
                  <p className="font-semibold">
                    {nombreTipo(curso.prueba)} · {curso.codigo}
                  </p>
                  {curso.bloques.map((bloque) => (
                    <p key={bloque.id} className="text-slate-600">
                      {nombreDia(bloque.diaSemana)} · {bloque.horaInicio} - {bloque.horaFin}
                    </p>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="resultados" className="scroll-mt-6 border-t border-slate-200 py-8">
        <h2 className="text-2xl font-bold text-rey-800">Resultados</h2>
        {resultados.length === 0 ? (
          <p className="mt-3 text-slate-600">Todavía no hay puntajes cargados.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {resultados.map((resultado) => (
              <li key={resultado.id} className="flex items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-semibold">{resultado.nombreEnsayo}</p>
                  <p className="text-slate-600">{nombreTipo(resultado.prueba)}</p>
                </div>
                <span className="text-2xl font-bold text-rey-800">{resultado.puntaje}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="ensayos" className="scroll-mt-6 border-t border-slate-200 py-8">
        <h2 className="text-2xl font-bold text-rey-800">Ensayos</h2>
        {ensayos.length === 0 ? (
          <p className="mt-3 text-slate-600">Todavía no hay ensayos cargados.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {ensayos.map((conteo) => {
              const esM1 = conteo.ensayo.curso.prueba === "M1";
              const logro = porcentajeLogro(
                conteo.buenas,
                totalPreguntas(conteo.buenas, conteo.malas, conteo.omitidas),
              );
              return (
                <li key={conteo.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${
                        esM1 ? "bg-rey-700" : "bg-verde-700"
                      }`}
                    >
                      {conteo.ensayo.curso.prueba}
                    </span>
                    <p className="text-sm text-slate-600">{conteo.ensayo.curso.codigo}</p>
                  </div>
                  <p className="mt-2 text-lg font-bold text-slate-900">{conteo.ensayo.nombre}</p>
                  <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="sm:order-2">
                      <AnilloLogro porcentaje={logro} etiqueta="Tu logro" />
                    </div>
                  <div className="grid flex-1 grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-emerald-50 px-2 py-2">
                      <p className="text-xs font-semibold text-verde-800">Buenas</p>
                      <p className="text-xl font-bold text-verde-800">{conteo.buenas}</p>
                    </div>
                    <div className="rounded-lg bg-rey-50 px-2 py-2">
                      <p className="text-xs font-semibold text-rey-800">Malas</p>
                      <p className="text-xl font-bold text-rey-800">{conteo.malas}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 px-2 py-2">
                      <p className="text-xs font-semibold text-slate-600">Omitidas</p>
                      <p className="text-xl font-bold text-slate-700">{conteo.omitidas}</p>
                    </div>
                  </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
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
