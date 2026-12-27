import Link from "next/link";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import BotonEliminarGuia from "@/components/guias/BotonEliminarGuia";

function nombreVisible(nombre: string) {
  return nombre.trim() || "Borrador sin nombre";
}

export default async function ListaGuiasPanel() {
  await requerirRol(esEquipo);

  const guias = await db.guia.findMany({
    orderBy: { creadoEn: "desc" },
    include: { _count: { select: { cursos: true, preguntas: true, intentos: true } } },
  });
  const borradores = guias.filter((guia) => !guia.publicada);
  const publicadas = guias.filter((guia) => guia.publicada);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-rey-800">Guías</h1>
          <p className="mt-1 text-slate-600">Crea preguntas y envíalas a los cursos que elijas.</p>
        </div>
        <Link
          href="/panel/guias/nueva"
          className="rounded-lg bg-rey-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rey-800"
        >
          Crear guía
        </Link>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900">Borradores</h2>
        <p className="mt-1 text-sm text-slate-600">Guías guardadas para seguir armándolas antes de publicarlas.</p>
        {borradores.length === 0 ? (
          <p className="mt-4 text-slate-600">No hay borradores. Puedes guardar una guía antes de publicarla.</p>
        ) : (
          <ul className="mt-4 grid gap-4">
            {borradores.map((guia) => {
              const esM1 = guia.prueba === "M1";
              const esM2 = guia.prueba === "M2";
              return (
                <li key={guia.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {(esM1 || esM2) && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${
                              esM1 ? "bg-rey-700" : "bg-verde-700"
                            }`}
                          >
                            {guia.prueba}
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          Borrador
                        </span>
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-slate-900">{nombreVisible(guia.nombre)}</h3>
                      <p className="mt-1 text-sm text-slate-600">
                        {guia.eje && guia.subtema ? `${guia.eje} · ${guia.subtema}` : "Temario incompleto"}
                      </p>
                      <p className="mt-2 text-sm text-slate-500">
                        {guia._count.preguntas} {guia._count.preguntas === 1 ? "pregunta" : "preguntas"} ·{" "}
                        {guia._count.cursos} {guia._count.cursos === 1 ? "curso" : "cursos"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/panel/guias/${guia.id}/editar`}
                        className="rounded-lg bg-rey-50 px-3 py-2 text-sm font-semibold text-rey-800 ring-1 ring-rey-100"
                      >
                        Continuar
                      </Link>
                      <BotonEliminarGuia guiaId={guia.id} nombre={nombreVisible(guia.nombre)} borrador />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900">Publicadas</h2>
        {publicadas.length === 0 ? (
          <p className="mt-4 text-slate-600">Todavía no hay guías publicadas.</p>
        ) : (
          <ul className="mt-4 grid gap-4">
            {publicadas.map((guia) => {
              const esM1 = guia.prueba === "M1";
              return (
                <li key={guia.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${
                            esM1 ? "bg-rey-700" : "bg-verde-700"
                          }`}
                        >
                          {guia.prueba}
                        </span>
                        <span className="rounded-full bg-lima/40 px-2.5 py-0.5 text-xs font-semibold text-verde-800">
                          Publicada
                        </span>
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-slate-900">{guia.nombre}</h3>
                      <p className="mt-1 text-sm text-slate-600">
                        {guia.eje} · {guia.subtema}
                      </p>
                      <p className="mt-2 text-sm text-slate-500">
                        {guia._count.preguntas} {guia._count.preguntas === 1 ? "pregunta" : "preguntas"} ·{" "}
                        {guia._count.cursos} {guia._count.cursos === 1 ? "curso" : "cursos"} · {guia._count.intentos}{" "}
                        {guia._count.intentos === 1 ? "respuesta" : "respuestas"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/panel/guias/${guia.id}`}
                        className="rounded-lg bg-rey-50 px-3 py-2 text-sm font-semibold text-rey-800 ring-1 ring-rey-100"
                      >
                        Ver
                      </Link>
                      <BotonEliminarGuia guiaId={guia.id} nombre={guia.nombre} />
                    </div>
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
