"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type PreguntaAlumno = {
  id: string;
  texto: string | null;
  tieneImagen: boolean;
  alternativas: { id: string; texto: string }[];
};

export default function FormularioRespuesta({ guiaId, preguntas }: { guiaId: string; preguntas: PreguntaAlumno[] }) {
  const router = useRouter();
  const [elegidas, setElegidas] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    if (preguntas.some((pregunta) => !elegidas[pregunta.id])) {
      setError("Marca una alternativa en cada pregunta.");
      return;
    }
    setEnviando(true);
    setError("");
    const respuesta = await fetch(`/api/guias/${guiaId}/intento`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ respuestas: elegidas }),
    });
    const cuerpo = (await respuesta.json().catch(() => null)) as { error?: string } | null;
    if (!respuesta.ok) {
      setError(cuerpo?.error || "No se pudo enviar la guía.");
      setEnviando(false);
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {preguntas.map((pregunta, indice) => (
        <article key={pregunta.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <p className="text-sm font-semibold text-slate-500">Pregunta {indice + 1}</p>
          {pregunta.texto && <p className="mt-2 whitespace-pre-wrap text-slate-900">{pregunta.texto}</p>}
          {pregunta.tieneImagen && (
            <img
              src={`/api/guias/imagenes/${pregunta.id}`}
              alt={`Imagen de la pregunta ${indice + 1}`}
              className="mt-3 max-h-96 w-full rounded-lg object-contain ring-1 ring-slate-200"
            />
          )}
          <div className="mt-4 space-y-2">
            {pregunta.alternativas.map((alternativa) => {
              const marcada = elegidas[pregunta.id] === alternativa.id;
              return (
                <button
                  key={alternativa.id}
                  type="button"
                  onClick={() => setElegidas((actuales) => ({ ...actuales, [pregunta.id]: alternativa.id }))}
                  className={`w-full rounded-xl px-4 py-3 text-left text-sm font-medium ring-2 ${
                    marcada ? "bg-rey-50 text-rey-900 ring-rey-700" : "bg-white text-slate-800 ring-slate-200"
                  }`}
                >
                  {alternativa.texto}
                </button>
              );
            })}
          </div>
        </article>
      ))}

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={enviando}
        className="rounded-xl bg-rey-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-60"
      >
        {enviando ? "Enviando..." : "Enviar respuestas"}
      </button>
    </form>
  );
}
