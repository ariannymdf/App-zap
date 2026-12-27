"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function BotonEliminarEnsayo({
  ensayoId,
  nombre,
  cursoId,
}: {
  ensayoId: string;
  nombre: string;
  cursoId: string;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  async function eliminar() {
    setEnviando(true);
    setError("");
    const respuesta = await fetch(`/api/ensayos/${ensayoId}`, { method: "DELETE" });
    const datos = (await respuesta.json().catch(() => null)) as { error?: string } | null;
    if (!respuesta.ok) {
      setError(datos?.error || "No se pudo eliminar el ensayo.");
      setEnviando(false);
      return;
    }
    setAbierto(false);
    router.push(`/panel/ensayos/${cursoId}`);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="rounded-lg px-3 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50"
      >
        Eliminar
      </button>

      {abierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-marino/50 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Eliminar ensayo</h2>
            <p className="mt-2 text-sm text-slate-600">
              Se borrará <span className="font-semibold text-slate-800">{nombre}</span>, también de la pantalla de
              quienes lo rindieron, junto con sus buenas, malas y omitidas. Esta acción no se puede deshacer.
            </p>
            {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAbierto(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={enviando}
                onClick={eliminar}
                className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {enviando ? "Eliminando..." : "Eliminar ensayo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
