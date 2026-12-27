"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type AlumnoFila = {
  id: string;
  nombreCompleto: string;
  buenas: string;
  malas: string;
  omitidas: string;
};

export default function FormularioEnsayo({
  cursoId,
  ensayoId,
  nombreInicial,
  alumnos,
}: {
  cursoId: string;
  ensayoId?: string;
  nombreInicial?: string;
  alumnos: { id: string; nombreCompleto: string; buenas?: number; malas?: number; omitidas?: number }[];
}) {
  const router = useRouter();
  const [nombre, setNombre] = useState(nombreInicial ?? "");
  const [filas, setFilas] = useState<AlumnoFila[]>(
    alumnos.map((alumno) => ({
      id: alumno.id,
      nombreCompleto: alumno.nombreCompleto,
      buenas: alumno.buenas === undefined ? "" : String(alumno.buenas),
      malas: alumno.malas === undefined ? "" : String(alumno.malas),
      omitidas: alumno.omitidas === undefined ? "" : String(alumno.omitidas),
    })),
  );
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  function cambiar(id: string, campo: "buenas" | "malas" | "omitidas", valor: string) {
    if (valor !== "" && !/^\d*$/.test(valor)) return;
    setFilas((actuales) => actuales.map((fila) => (fila.id === id ? { ...fila, [campo]: valor } : fila)));
  }

  async function guardar(evento: React.FormEvent) {
    evento.preventDefault();
    setError("");
    setEnviando(true);

    const respuesta = await fetch(ensayoId ? `/api/ensayos/${ensayoId}` : "/api/ensayos", {
      method: ensayoId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cursoId,
        nombre,
        filas: filas.map((fila) => ({
          alumnoId: fila.id,
          buenas: fila.buenas,
          malas: fila.malas,
          omitidas: fila.omitidas,
        })),
      }),
    });
    const cuerpo = (await respuesta.json().catch(() => null)) as { error?: string } | null;
    setEnviando(false);
    if (!respuesta.ok) {
      setError(cuerpo?.error || "No se pudo guardar el ensayo.");
      return;
    }
    router.push(`/panel/ensayos/${cursoId}`);
    router.refresh();
  }

  return (
    <form onSubmit={guardar} className="space-y-5">
      <label className="block text-sm font-medium text-slate-700">
        Nombre del ensayo
        <input
          value={nombre}
          onChange={(evento) => setNombre(evento.target.value)}
          maxLength={120}
          placeholder="Ejemplo: Ensayo 2"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </label>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-rey-50 text-rey-800">
            <tr>
              <th className="px-4 py-3 font-semibold">Alumno</th>
              <th className="px-3 py-3 font-semibold">Buenas</th>
              <th className="px-3 py-3 font-semibold">Malas</th>
              <th className="px-3 py-3 font-semibold">Omitidas</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((fila) => (
              <tr key={fila.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-medium text-slate-900">{fila.nombreCompleto}</td>
                {(["buenas", "malas", "omitidas"] as const).map((campo) => (
                  <td key={campo} className="px-3 py-2">
                    <input
                      inputMode="numeric"
                      value={fila[campo]}
                      onChange={(evento) => cambiar(fila.id, campo, evento.target.value)}
                      aria-label={`${campo} de ${fila.nombreCompleto}`}
                      className="w-20 rounded-lg border border-slate-300 px-2 py-1.5"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-sm text-slate-600">Si un alumno no rindió, deja su fila vacía. Él no verá este ensayo.</p>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={enviando}
        className="rounded-xl bg-verde-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-60"
      >
        {enviando ? "Guardando..." : ensayoId ? "Guardar cambios" : "Guardar ensayo"}
      </button>
    </form>
  );
}
