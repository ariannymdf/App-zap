import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import BotonEliminarGuia from "@/components/guias/BotonEliminarGuia";

export default async function VerGuiaPanel({ params }: { params: Promise<{ id: string }> }) {
  await requerirRol(esEquipo);
  const { id } = await params;

  const guia = await db.guia.findUnique({
    where: { id },
    include: {
      cursos: { include: { curso: true } },
      preguntas: {
        orderBy: { orden: "asc" },
        include: { alternativas: { orderBy: { orden: "asc" } } },
      },
      _count: { select: { intentos: true } },
    },
  });
  if (!guia) notFound();
  if (!guia.publicada) redirect(`/panel/guias/${guia.id}/editar`);

  const esM1 = guia.prueba === "M1";

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/panel/guias" className="text-sm font-semibold text-rey-800">
        Volver a guías
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${esM1 ? "bg-rey-700" : "bg-verde-700"}`}
          >
            {guia.prueba}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{guia.nombre}</h1>
          <p className="mt-1 text-slate-600">
            {guia.eje} · {guia.subtema}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            {guia._count.intentos} {guia._count.intentos === 1 ? "alumno ya la respondió" : "alumnos ya la respondieron"}
          </p>
        </div>
        <BotonEliminarGuia guiaId={guia.id} nombre={guia.nombre} />
      </div>

      <section className="mt-6">
        <h2 className="font-bold text-slate-900">Cursos</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {guia.cursos.map(({ curso }) => (
            <span
              key={curso.id}
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                curso.prueba === "M1" ? "bg-rey-50 text-rey-800" : "bg-emerald-50 text-verde-800"
              }`}
            >
              {curso.prueba} · {curso.codigo}
            </span>
          ))}
        </div>
      </section>

      <section className="mt-6 space-y-4">
        {guia.preguntas.map((pregunta, indice) => (
          <article key={pregunta.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-sm font-semibold text-slate-500">Pregunta {indice + 1}</p>
            {pregunta.texto && <p className="mt-2 whitespace-pre-wrap">{pregunta.texto}</p>}
            {pregunta.imagenRuta && (
              <img
                src={`/api/guias/imagenes/${pregunta.id}`}
                alt={`Imagen de la pregunta ${indice + 1}`}
                className="mt-3 max-h-96 w-full rounded-lg object-contain ring-1 ring-slate-200"
              />
            )}
            <ul className="mt-4 space-y-2">
              {pregunta.alternativas.map((alternativa) => (
                <li
                  key={alternativa.id}
                  className={`rounded-xl px-4 py-3 text-sm ring-1 ${
                    alternativa.esCorrecta ? "bg-emerald-50 font-semibold text-verde-800 ring-verde-700" : "ring-slate-200"
                  }`}
                >
                  {alternativa.texto}
                  {alternativa.esCorrecta && <span className="ml-2 text-xs font-bold">Correcta</span>}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>
    </main>
  );
}
