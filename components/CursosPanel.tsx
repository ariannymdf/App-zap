"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Anillo, ConteosEnsayo } from "@/components/ResultadosAlumno";
import { formatoNumero, formatoPorcentaje, porcentajeLogro } from "@/lib/ensayos/logro";
import { nombreDia } from "@/lib/horario";
import { iniciales } from "@/lib/nombres";

export type CursoPanel = {
  id: string;
  codigo: string;
  prueba: string;
  cupo: number;
  inscritos: number;
  bloques: { id: string; diaSemana: number; horaInicio: string; horaFin: string }[];
  alumnos: { id: string; nombre: string; diagnostico: number | null }[];
  ensayos: {
    id: string;
    nombre: string;
    total: number | null;
    logro: number | null;
    conteos: { alumnoId: string; nombre: string; buenas: number; malas: number; omitidas: number; total: number }[];
  }[];
};

type Seleccion = { curso: string | null; ensayo: string | null };

const TONOS = {
  m1: {
    color: "#0833a1",
    fondo: "bg-rey-700",
    degradado: "bg-gradient-to-br from-rey-700 via-rey-800 to-rey-900",
    suave: "bg-rey-50 text-rey-800",
    texto: "text-rey-800",
    borde: "ring-rey-100",
    hover: "hover:ring-rey-500",
  },
  m2: {
    color: "#14532d",
    fondo: "bg-verde-700",
    degradado: "bg-gradient-to-br from-verde-600 via-verde-700 to-verde-800",
    suave: "bg-emerald-50 text-verde-800",
    texto: "text-verde-800",
    borde: "ring-emerald-100",
    hover: "hover:ring-verde-600",
  },
};

function tonoDe(prueba: string) {
  return prueba === "M1" ? TONOS.m1 : TONOS.m2;
}

function porcentaje(valor: number | null) {
  return valor === null ? "—" : formatoPorcentaje(valor);
}

function consulta({ curso, ensayo }: Seleccion) {
  if (!curso) return "";
  const params = new URLSearchParams({ curso });
  if (ensayo) params.set("ensayo", ensayo);
  return `?${params.toString()}`;
}

function Flecha({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`h-4 w-4 shrink-0 ${className}`} aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function Decoracion() {
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[32px] border-white/5" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 h-52 w-52 rounded-full bg-white/5" />
    </>
  );
}

function datosCupo(curso: CursoPanel) {
  const libres = Math.max(0, curso.cupo - curso.inscritos);
  return {
    libres,
    ocupacion: curso.cupo === 0 ? 0 : Math.min(100, Math.round((curso.inscritos / curso.cupo) * 100)),
    texto: libres === 0 ? "Completo" : `${libres} ${libres === 1 ? "cupo libre" : "cupos libres"}`,
  };
}

export default function CursosPanel({
  cursos,
  cursoInicial,
  ensayoInicial,
}: {
  cursos: CursoPanel[];
  cursoInicial?: string;
  ensayoInicial?: string;
}) {
  const [seleccion, setSeleccion] = useState<Seleccion>(() => {
    const curso = cursos.find((c) => c.id === cursoInicial);
    if (!curso) return { curso: null, ensayo: null };
    return { curso: curso.id, ensayo: curso.ensayos.some((e) => e.id === ensayoInicial) ? ensayoInicial! : null };
  });
  const desplazar = useRef<"instant" | "smooth" | null>(seleccion.curso ? "instant" : null);
  const enfocar = useRef<string | null>(null);

  // Al volver con el botón Atrás, Next puede reutilizar la página sin los parámetros actualizados.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const curso = cursos.find((c) => c.id === params.get("curso"));
    const ensayo = params.get("ensayo");
    const actual: Seleccion = curso
      ? { curso: curso.id, ensayo: curso.ensayos.some((e) => e.id === ensayo) ? ensayo : null }
      : { curso: null, ensayo: null };
    if (actual.curso !== seleccion.curso || actual.ensayo !== seleccion.ensayo) {
      desplazar.current = actual.curso ? "instant" : null;
      setSeleccion(actual);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- solo al montar

  useEffect(() => {
    if (seleccion.curso && desplazar.current) {
      const nodo = document.getElementById(`curso-${seleccion.curso}`);
      nodo?.scrollIntoView({ behavior: desplazar.current, block: "start" });
      if (enfocar.current) nodo?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
    } else if (!seleccion.curso && enfocar.current) {
      const boton = document.getElementById(`curso-${enfocar.current}`)?.querySelector<HTMLButtonElement>("button");
      boton?.focus({ preventScroll: true });
      boton?.scrollIntoView({ block: "nearest" });
    }
    desplazar.current = null;
    enfocar.current = null;
  }, [seleccion]);

  function elegir(nueva: Seleccion, mover = false) {
    if (mover) {
      enfocar.current = nueva.curso ?? seleccion.curso;
      desplazar.current = nueva.curso ? "smooth" : null;
    }
    setSeleccion(nueva);
    window.history.replaceState(null, "", `/panel${consulta(nueva)}`);
  }

  return (
    <>
      {["M1", "M2"].map((prueba) => {
        const tono = tonoDe(prueba);
        const lista = cursos.filter((curso) => curso.prueba === prueba);
        return (
          <section key={prueba} className="py-8">
            <div className="flex items-center gap-3">
              <span className={`h-8 w-1.5 rounded-full ${tono.fondo}`} />
              <h2 className={`text-2xl font-bold ${tono.texto}`}>Cursos {prueba}</h2>
              <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${tono.suave}`}>{lista.length}</span>
            </div>

            {lista.length === 0 ? (
              <p className="mt-3 text-slate-600">Todavía no hay cursos cargados.</p>
            ) : (
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {lista.map((curso) =>
                  seleccion.curso === curso.id ? (
                    <li key={curso.id} id={`curso-${curso.id}`} className="min-w-0 scroll-mt-36 sm:col-span-2">
                      <CursoAbierto
                        curso={curso}
                        ensayoId={seleccion.ensayo}
                        onEnsayo={(ensayo) => elegir({ curso: curso.id, ensayo })}
                        onCerrar={() => elegir({ curso: null, ensayo: null }, true)}
                      />
                    </li>
                  ) : (
                    <li key={curso.id} id={`curso-${curso.id}`} className="min-w-0">
                      <CursoCerrado curso={curso} onAbrir={() => elegir({ curso: curso.id, ensayo: null }, true)} />
                    </li>
                  ),
                )}
              </ul>
            )}
          </section>
        );
      })}
    </>
  );
}

function CursoCerrado({ curso, onAbrir }: { curso: CursoPanel; onAbrir: () => void }) {
  const tono = tonoDe(curso.prueba);
  const cupo = datosCupo(curso);
  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-expanded="false"
      className={`group flex h-full w-full cursor-pointer flex-col rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-slate-200 transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rey-700 motion-safe:hover:-translate-y-0.5 ${tono.hover}`}
    >
      <span className="flex w-full items-start gap-3">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${tono.fondo}`}>
          {curso.prueba}
        </span>
        <span className="block min-w-0 flex-1">
          <span className="block text-lg font-bold text-slate-900">{curso.codigo}</span>
          <span className="mt-2 flex flex-wrap gap-2">
            {curso.bloques.map((bloque) => (
              <span key={bloque.id} className={`rounded-full px-2.5 py-1 text-xs font-medium ${tono.suave}`}>
                {nombreDia(bloque.diaSemana)} {bloque.horaInicio}-{bloque.horaFin}
              </span>
            ))}
          </span>
        </span>
      </span>

      <span className="mt-4 block w-full">
        <span className="flex items-center justify-between text-sm">
          <span className="font-medium text-slate-700">
            {curso.inscritos} / {curso.cupo} alumnos
          </span>
          <span className={cupo.libres === 0 ? "font-semibold text-rey-800" : "text-slate-500"}>{cupo.texto}</span>
        </span>
        <span className="mt-2 block h-2 overflow-hidden rounded-full bg-slate-100">
          <span className={`block h-full rounded-full ${tono.fondo}`} style={{ width: `${cupo.ocupacion}%` }} />
        </span>
      </span>

      <span className={`mt-4 flex w-full items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-sm font-semibold ${tono.texto}`}>
        Ver alumnos
        <Flecha className="transition motion-safe:group-hover:translate-y-0.5" />
      </span>
    </button>
  );
}

function CursoAbierto({
  curso,
  ensayoId,
  onEnsayo,
  onCerrar,
}: {
  curso: CursoPanel;
  ensayoId: string | null;
  onEnsayo: (id: string | null) => void;
  onCerrar: () => void;
}) {
  const tono = tonoDe(curso.prueba);
  const cupo = datosCupo(curso);
  const ensayo = curso.ensayos.find((e) => e.id === ensayoId) ?? null;
  const sufijo = consulta({ curso: curso.id, ensayo: ensayo?.id ?? null });
  const promedio = (campo: "buenas" | "malas" | "omitidas") =>
    ensayo && ensayo.conteos.length > 0
      ? formatoNumero(ensayo.conteos.reduce((suma, c) => suma + c[campo], 0) / ensayo.conteos.length)
      : "—";
  const opciones = [{ id: null as string | null, nombre: "Todos los alumnos" }, ...curso.ensayos];

  return (
    <div className={`desplegar overflow-clip rounded-3xl bg-white shadow-md ring-1 ${tono.borde}`}>
      <button
        type="button"
        onClick={onCerrar}
        aria-expanded="true"
        className={`relative block w-full cursor-pointer overflow-clip px-5 py-6 text-left text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lima sm:px-7 ${tono.degradado}`}
      >
        <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 block h-56 w-56 rounded-full border-[28px] border-white/5" />
        <span className="relative flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-base font-bold text-lima ring-1 ring-white/20">
              {curso.prueba}
            </span>
            <span>
              <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-lima">Curso</span>
              <span className="block text-2xl font-bold leading-tight">{curso.codigo}</span>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/25">
            Cerrar
            <Flecha className="rotate-180" />
          </span>
        </span>
        <span className="relative mt-4 flex flex-wrap gap-2">
          {curso.bloques.map((bloque) => (
            <span key={bloque.id} className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20">
              {nombreDia(bloque.diaSemana)} {bloque.horaInicio}-{bloque.horaFin}
            </span>
          ))}
        </span>
        <span className="relative mt-4 block max-w-md">
          <span className="flex items-center justify-between gap-3 text-sm">
            <span className="font-semibold">
              {curso.inscritos} / {curso.cupo} alumnos
            </span>
            <span className="text-white/80">{cupo.texto}</span>
          </span>
          <span className="mt-2 block h-2 overflow-hidden rounded-full bg-white/15">
            <span className="block h-full rounded-full bg-lima" style={{ width: `${cupo.ocupacion}%` }} />
          </span>
        </span>
      </button>

      <div className="p-4 sm:p-6">
        {curso.ensayos.length > 0 ? (
          <div role="group" aria-label="Elegir ensayo" className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 py-1 pb-2">
            {opciones.map((opcion) => {
              const activo = opcion.id === (ensayo?.id ?? null);
              return (
                <button
                  key={opcion.id ?? "todos"}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => onEnsayo(opcion.id)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rey-700 ${
                    activo ? `${tono.fondo} text-white shadow-sm` : `${tono.suave} ring-1 ${tono.borde} ${tono.hover}`
                  }`}
                >
                  {opcion.nombre}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-rey-200 px-4 py-3 text-sm text-slate-600">
            <p>Todavía no hay ensayos cargados en este curso.</p>
            <Link href={`/panel/ensayos/${curso.id}/nuevo`} className={`font-semibold underline underline-offset-4 ${tono.texto}`}>
              Subir ensayo
            </Link>
          </div>
        )}

        <div key={ensayo?.id ?? "todos"} className="desplegar">
          {!ensayo ? (
            curso.alumnos.length === 0 ? (
              <p className="text-slate-600">Este curso no tiene alumnos.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {curso.alumnos.map((alumno) => (
                  <li key={alumno.id}>
                    <Link
                      href={`/panel/alumnos/${alumno.id}${sufijo}`}
                      prefetch={false}
                      className={`group flex h-full items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rey-700 motion-safe:hover:-translate-y-0.5 ${tono.hover}`}
                    >
                      <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${tono.suave}`}>
                        {iniciales(alumno.nombre)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words font-semibold leading-snug text-slate-900">{alumno.nombre}</span>
                        <span className="mt-0.5 block text-xs text-slate-500">
                          {alumno.diagnostico === null ? (
                            "Sin diagnóstico"
                          ) : (
                            <>
                              Diagnóstico: <span className={`font-bold ${tono.texto}`}>{alumno.diagnostico}</span>
                            </>
                          )}
                        </span>
                      </span>
                      <Flecha className={`-rotate-90 ${tono.texto} transition motion-safe:group-hover:translate-x-0.5`} />
                    </Link>
                  </li>
                ))}
              </ul>
            )
          ) : ensayo.conteos.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-rey-200 p-6 text-center text-sm text-slate-600">
              Este ensayo todavía no tiene resultados cargados.
            </p>
          ) : (
            <>
              <article className={`relative overflow-clip rounded-3xl p-5 text-white shadow-md sm:p-7 ${tono.degradado}`}>
                <Decoracion />
                <div className="relative">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lima">Promedio del curso</p>
                      <h3 className="mt-2 break-words text-xl font-bold">{ensayo.nombre}</h3>
                    </div>
                    {ensayo.total !== null && (
                      <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20">
                        Total: {ensayo.total} {ensayo.total === 1 ? "pregunta" : "preguntas"}
                      </span>
                    )}
                  </div>
                  <div className="mt-6 grid items-center gap-6 md:grid-cols-[auto_1fr]">
                    <div className="flex justify-center">
                      <Anillo porcentaje={ensayo.logro} valor={porcentaje(ensayo.logro)} detalle="Logro del curso" color="#afee21" oscuro />
                    </div>
                    <div className="grid min-w-0 grid-cols-3 gap-2 text-center">
                      {(
                        [
                          ["Buenas", "buenas"],
                          ["Malas", "malas"],
                          ["Omitidas", "omitidas"],
                        ] as const
                      ).map(([etiqueta, campo]) => (
                        <div key={campo} className="rounded-xl bg-white/10 px-1 py-4 ring-1 ring-white/15">
                          <p className="text-xs font-semibold text-white/80">{etiqueta}</p>
                          <p className="mt-1 text-2xl font-bold sm:text-3xl">{promedio(campo)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </article>

              <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {ensayo.conteos.map((conteo) => {
                  const logro = porcentajeLogro(conteo.buenas, conteo.total);
                  return (
                    <li key={conteo.alumnoId} className="relative">
                      <article
                        className={`flex h-full flex-col rounded-3xl bg-white p-4 shadow-sm ring-1 transition hover:shadow-md has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-rey-700 motion-safe:hover:-translate-y-0.5 ${tono.borde} ${tono.hover}`}
                      >
                        <div className="flex items-center gap-3">
                          <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${tono.suave}`}>
                            {iniciales(conteo.nombre)}
                          </span>
                          <h4 className="min-w-0 flex-1 break-words text-base font-bold leading-snug text-slate-900">
                            <Link
                              href={`/panel/alumnos/${conteo.alumnoId}${sufijo}`}
                              prefetch={false}
                              className="after:absolute after:inset-0 after:z-10 after:rounded-3xl focus-visible:outline-none"
                            >
                              {conteo.nombre}
                            </Link>
                          </h4>
                          <Flecha className={`-rotate-90 ${tono.texto}`} />
                        </div>
                        <div className="mt-auto pt-4">
                          <div className="flex items-center justify-center gap-4 sm:flex-col sm:gap-3">
                            <Anillo porcentaje={logro} valor={porcentaje(logro)} detalle="Logro" color={tono.color} compacto />
                            <p className="text-sm text-slate-600 sm:text-center">
                              <span className="font-bold text-slate-900">{conteo.buenas}</span> {conteo.buenas === 1 ? "buena" : "buenas"} de{" "}
                              <span className="font-bold text-slate-900">{conteo.total}</span>
                            </p>
                          </div>
                          <div className="mt-3">
                            <ConteosEnsayo buenas={conteo.buenas} malas={conteo.malas} omitidas={conteo.omitidas} />
                          </div>
                        </div>
                      </article>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
