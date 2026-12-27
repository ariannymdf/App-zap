"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export type AlumnoLista = {
  id: string;
  nombreCompleto: string;
  rut: string;
  cursos: { id: string; codigo: string; prueba: string }[];
};

function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\./g, "")
    .trim();
}

export default function ListaAlumnos({ alumnos }: { alumnos: AlumnoLista[] }) {
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("");
  const [elegido, setElegido] = useState<AlumnoLista | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const cursos = useMemo(() => {
    const mapa = new Map<string, AlumnoLista["cursos"][number]>();
    for (const alumno of alumnos) for (const curso of alumno.cursos) mapa.set(curso.id, curso);
    return [...mapa.values()].sort((a, b) => a.prueba.localeCompare(b.prueba) || a.codigo.localeCompare(b.codigo));
  }, [alumnos]);

  const visibles = useMemo(() => {
    const texto = normalizar(busqueda);
    return alumnos.filter(
      (alumno) =>
        (!filtro || alumno.cursos.some((curso) => curso.id === filtro)) &&
        (!texto || normalizar(alumno.nombreCompleto).includes(texto) || normalizar(alumno.rut).includes(texto)),
    );
  }, [alumnos, busqueda, filtro]);

  async function eliminar() {
    if (!elegido) return;
    setEnviando(true);
    setError("");
    try {
      const respuesta = await fetch(`/api/alumnos/${elegido.id}`, { method: "DELETE" });
      const datos = (await respuesta.json().catch(() => null)) as { error?: string } | null;
      if (!respuesta.ok) {
        setError(datos?.error || "No se pudo eliminar al alumno.");
        return;
      }
      setElegido(null);
      router.refresh();
    } catch {
      setError("No se pudo eliminar al alumno. Inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_16rem]">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre o RUT"
          aria-label="Buscar por nombre o RUT"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        />
        <select
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          aria-label="Filtrar por curso"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value="">Todos los cursos</option>
          {cursos.map((curso) => (
            <option key={curso.id} value={curso.id}>
              {curso.prueba} {curso.codigo}
            </option>
          ))}
        </select>
      </div>

      <p className="mt-4 text-sm text-slate-600">
        {visibles.length} {visibles.length === 1 ? "alumno" : "alumnos"}
      </p>

      {visibles.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-white p-5 text-slate-600 ring-1 ring-slate-200">
          {alumnos.length === 0 ? "Todavía no hay alumnos inscritos." : "No hay alumnos que coincidan con la búsqueda."}
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          {visibles.map((alumno) => (
            <li key={alumno.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{alumno.nombreCompleto}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                  <span>{alumno.rut}</span>
                  {alumno.cursos.map((curso) => (
                    <span
                      key={curso.id}
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        curso.prueba === "M1" ? "bg-rey-50 text-rey-800" : "bg-emerald-50 text-verde-800"
                      }`}
                    >
                      {curso.prueba} · {curso.codigo}
                    </span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setElegido(alumno);
                }}
                aria-label={`Eliminar a ${alumno.nombreCompleto}`}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50"
              >
                Eliminar
              </button>
            </li>
          ))}
        </ul>
      )}

      {elegido && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-marino/50 px-4">
          <div role="dialog" aria-modal="true" aria-labelledby="titulo-eliminar-alumno" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h2 id="titulo-eliminar-alumno" className="text-lg font-bold text-slate-900">
              Eliminar alumno
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Se eliminará por completo a <span className="font-semibold text-slate-800">{elegido.nombreCompleto}</span>,
              junto con sus diagnósticos, respuestas de guías y resultados de ensayos. Perderá el acceso a MatheZap y
              se liberarán sus cupos. Esta acción no se puede deshacer.
            </p>
            {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={enviando}
                onClick={() => setElegido(null)}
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
                {enviando ? "Eliminando..." : "Eliminar alumno"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
