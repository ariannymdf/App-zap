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
  totalInicial,
  alumnos,
}: {
  cursoId: string;
  ensayoId?: string;
  nombreInicial?: string;
  totalInicial?: number | null;
  alumnos: { id: string; nombreCompleto: string; buenas?: number; malas?: number; omitidas?: number }[];
}) {
  const router = useRouter();
  const [nombre, setNombre] = useState(nombreInicial ?? "");
  const [total, setTotal] = useState(totalInicial ? String(totalInicial) : "");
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
  const [intento, setIntento] = useState(false);

  const totalNumero = Number(total);
  const totalValido = /^\d+$/.test(total) && totalNumero >= 1 && totalNumero <= 2997;

  function cambiar(id: string, campo: "buenas" | "malas" | "omitidas", valor: string) {
    if (valor !== "" && !/^\d*$/.test(valor)) return;
    setFilas((actuales) => actuales.map((fila) => (fila.id === id ? { ...fila, [campo]: valor } : fila)));
  }

  function revisarFila(fila: AlumnoFila) {
    const valores = [fila.buenas, fila.malas, fila.omitidas];
    const suma = valores.reduce((acumulado, valor) => acumulado + (Number(valor) || 0), 0);
    const vacia = valores.every((valor) => valor === "");
    const completa = valores.every((valor) => valor !== "");
    const noCoincide =
      totalValido && !vacia && suma !== totalNumero && (completa || suma > totalNumero || intento);
    return { suma, noCoincide };
  }

  async function guardar(evento: React.FormEvent) {
    evento.preventDefault();
    setError("");
    setIntento(true);

    if (!totalValido) {
      setError("Escribe el total de preguntas del ensayo, entre 1 y 2997.");
      return;
    }

    const distintas = filas.filter((fila) => revisarFila(fila).noCoincide).length;
    if (distintas > 0) {
      setError(
        distintas === 1
          ? "Hay 1 alumno cuya suma no coincide con el total de preguntas."
          : `Hay ${distintas} alumnos cuya suma no coincide con el total de preguntas.`,
      );
      window.setTimeout(() => {
        document.querySelector("[data-no-coincide='si']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 0);
      return;
    }

    setEnviando(true);
    try {
      const respuesta = await fetch(ensayoId ? `/api/ensayos/${ensayoId}` : "/api/ensayos", {
        method: ensayoId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cursoId,
          nombre,
          totalPreguntas: totalNumero,
          filas: filas.map((fila) => ({
            alumnoId: fila.id,
            buenas: fila.buenas,
            malas: fila.malas,
            omitidas: fila.omitidas,
          })),
        }),
      });
      const cuerpo = (await respuesta.json().catch(() => null)) as { error?: string } | null;
      if (!respuesta.ok) {
        setError(cuerpo?.error || "No se pudo guardar el ensayo.");
        return;
      }
      router.push(`/panel/ensayos/${cursoId}`);
      router.refresh();
    } catch {
      setError("No se pudo guardar el ensayo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_14rem]">
        <label className="block text-sm font-medium text-slate-700">
          Nombre del ensayo
          <input
            value={nombre}
            onChange={(evento) => setNombre(evento.target.value)}
            maxLength={120}
            placeholder="Ejemplo: Ensayo 2"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Total de preguntas
          <input
            inputMode="numeric"
            value={total}
            onChange={(evento) => {
              const valor = evento.target.value;
              if (valor === "" || /^\d*$/.test(valor)) setTotal(valor);
            }}
            placeholder="Ejemplo: 65"
            aria-invalid={intento && !totalValido}
            className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-slate-900 ${
              intento && !totalValido ? "border-red-600 ring-1 ring-red-600" : "border-slate-300"
            }`}
          />
        </label>
      </div>
      {ensayoId && !totalInicial && (
        <p className="rounded-lg bg-rey-50 px-4 py-3 text-sm text-rey-800">
          Este ensayo se cargó sin el total de preguntas. Indícalo para guardar los cambios.
        </p>
      )}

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
            {filas.map((fila) => {
              const { suma, noCoincide } = revisarFila(fila);
              const diferencia = totalNumero - suma;
              return (
                <tr
                  key={fila.id}
                  data-no-coincide={noCoincide ? "si" : undefined}
                  className="border-t border-slate-100"
                >
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {fila.nombreCompleto}
                    {noCoincide && (
                      <p className="mt-1 min-w-28 text-xs font-normal text-slate-700" aria-live="polite">
                        La suma es {suma} y no coincide con el total de {totalNumero}.{" "}
                        {diferencia > 0
                          ? `${diferencia === 1 ? "Falta" : "Faltan"} ${diferencia}.`
                          : `${diferencia === -1 ? "Sobra" : "Sobran"} ${-diferencia}.`}
                      </p>
                    )}
                  </td>
                  {(["buenas", "malas", "omitidas"] as const).map((campo) => (
                    <td key={campo} className="px-3 py-2">
                      <input
                        inputMode="numeric"
                        value={fila[campo]}
                        onChange={(evento) => cambiar(fila.id, campo, evento.target.value)}
                        aria-label={`${campo} de ${fila.nombreCompleto}`}
                        aria-invalid={noCoincide}
                        className={`w-20 rounded-lg border px-2 py-1.5 text-slate-900 ${
                          noCoincide ? "border-red-600 ring-1 ring-red-600" : "border-slate-300"
                        }`}
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-sm text-slate-600">
        Buenas, malas y omitidas deben sumar el total de preguntas. Si un alumno no rindió, deja su fila vacía. Él no
        verá este ensayo.
      </p>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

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
