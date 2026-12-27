import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esAlumno } from "@/lib/auth/roles";
import { alumnoPuedeVerGuia } from "@/lib/guias/acceso";
import FormularioRespuesta from "@/components/guias/FormularioRespuesta";

export default async function GuiaAlumno({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await requerirRol(esAlumno);
  const { id } = await params;
  if (!(await alumnoPuedeVerGuia(usuario.id, id))) notFound();

  const intento = await db.intentoGuia.findUnique({
    where: { guiaId_alumnoId: { guiaId: id, alumnoId: usuario.id } },
    include: { respuestas: true },
  });

  const guia = await db.guia.findUnique({
    where: { id },
    include: {
      preguntas: {
        orderBy: { orden: "asc" },
        include: {
          alternativas: {
            orderBy: { orden: "asc" },
            select: intento
              ? { id: true, texto: true, esCorrecta: true }
              : { id: true, texto: true },
          },
        },
      },
    },
  });
  if (!guia) notFound();

  const esM1 = guia.prueba === "M1";

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/alumno#materiales" className="text-sm font-semibold text-rey-800">
        Volver a materiales
      </Link>
      <div className="mt-4">
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${esM1 ? "bg-rey-700" : "bg-verde-700"}`}
        >
          {guia.prueba}
        </span>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">{guia.nombre}</h1>
        <p className="mt-1 text-slate-600">
          {guia.eje} · {guia.subtema}
        </p>
      </div>

      {intento ? (
        <Desglose
          correctas={intento.correctas}
          total={intento.total}
          preguntas={guia.preguntas.map((pregunta) => {
            const marcada = intento.respuestas.find((respuesta) => respuesta.preguntaId === pregunta.id);
            return {
              id: pregunta.id,
              texto: pregunta.texto,
              tieneImagen: Boolean(pregunta.imagenRuta),
              alternativas: pregunta.alternativas.map((alternativa) => ({
                id: alternativa.id,
                texto: alternativa.texto,
                esCorrecta: "esCorrecta" in alternativa ? Boolean(alternativa.esCorrecta) : false,
              })),
              alternativaMarcadaId: marcada?.alternativaId ?? null,
            };
          })}
        />
      ) : (
        <div className="mt-6">
          <FormularioRespuesta
            guiaId={guia.id}
            preguntas={guia.preguntas.map((pregunta) => ({
              id: pregunta.id,
              texto: pregunta.texto,
              tieneImagen: Boolean(pregunta.imagenRuta),
              alternativas: pregunta.alternativas.map((alternativa) => ({
                id: alternativa.id,
                texto: alternativa.texto,
              })),
            }))}
          />
        </div>
      )}
    </main>
  );
}

function Desglose({
  correctas,
  total,
  preguntas,
}: {
  correctas: number;
  total: number;
  preguntas: {
    id: string;
    texto: string | null;
    tieneImagen: boolean;
    alternativaMarcadaId: string | null;
    alternativas: { id: string; texto: string; esCorrecta: boolean }[];
  }[];
}) {
  return (
    <div className="mt-6">
      <div className="rounded-2xl bg-rey-700 p-6 text-white">
        <p className="text-sm font-semibold text-lima">Resultado</p>
        <p className="mt-1 text-4xl font-bold">
          {correctas} de {total}
        </p>
      </div>

      <div className="mt-6 space-y-4">
        {preguntas.map((pregunta, indice) => {
          const marcada = pregunta.alternativas.find((alternativa) => alternativa.id === pregunta.alternativaMarcadaId);
          const correcta = pregunta.alternativas.find((alternativa) => alternativa.esCorrecta);
          const bien = Boolean(marcada && correcta && marcada.id === correcta.id);
          return (
            <article
              key={pregunta.id}
              className={`rounded-2xl p-5 shadow-sm ring-1 ${
                bien ? "bg-emerald-50 ring-verde-700" : "bg-white ring-slate-200"
              }`}
            >
              <p className="text-sm font-semibold text-slate-500">Pregunta {indice + 1}</p>
              {pregunta.texto && <p className="mt-2 whitespace-pre-wrap">{pregunta.texto}</p>}
              {pregunta.tieneImagen && (
                <img
                  src={`/api/guias/imagenes/${pregunta.id}`}
                  alt={`Imagen de la pregunta ${indice + 1}`}
                  className="mt-3 max-h-96 w-full rounded-lg object-contain ring-1 ring-slate-200"
                />
              )}
              <p className="mt-3 text-sm">
                Marcaste: <span className="font-semibold">{marcada?.texto ?? "Sin respuesta"}</span>
              </p>
              <p className="mt-1 text-sm">
                Correcta: <span className="font-semibold">{correcta?.texto ?? ""}</span>
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
