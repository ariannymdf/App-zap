"use client";

import { useEffect, useState } from "react";
import { diaSemanaChile, nombreTipo } from "@/lib/horario";

export type ClaseAlumno = {
  id: string;
  prueba: string;
  codigo: string;
  diaSemana: number;
  horaInicio: string;
  horaFin: string;
  ocupacion?: { inscritos: number; cupo: number };
};

const DIAS = [
  { numero: 1, nombre: "Lunes", corto: "Lun" },
  { numero: 2, nombre: "Martes", corto: "Mar" },
  { numero: 3, nombre: "Miércoles", corto: "Mié" },
  { numero: 4, nombre: "Jueves", corto: "Jue" },
  { numero: 5, nombre: "Viernes", corto: "Vie" },
  { numero: 6, nombre: "Sábado", corto: "Sáb" },
  { numero: 7, nombre: "Domingo", corto: "Dom" },
];

function minutos(hora: string): number {
  const [horas, mins] = hora.split(":").map(Number);
  return horas * 60 + mins;
}

function clasesDelDia(clases: ClaseAlumno[], dia: number): ClaseAlumno[] {
  if (dia === 7) return [];
  return clases
    .filter((clase) => clase.diaSemana === dia)
    .sort(
      (a, b) =>
        minutos(a.horaInicio) - minutos(b.horaInicio) ||
        minutos(a.horaFin) - minutos(b.horaFin) ||
        a.prueba.localeCompare(b.prueba) ||
        a.codigo.localeCompare(b.codigo),
    );
}

function Ocupacion({ inscritos, cupo, esM2 }: { inscritos: number; cupo: number; esM2: boolean }) {
  const libres = Math.max(0, cupo - inscritos);
  const porcentaje = cupo === 0 ? 0 : Math.min(100, Math.round((inscritos / cupo) * 100));
  return (
    <div className="mt-1.5 w-56 max-w-full">
      <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs">
        <span className="font-medium text-slate-700">
          {inscritos} / {cupo} alumnos
        </span>
        <span className={libres === 0 ? "font-semibold text-rey-800" : "text-slate-500"}>
          {libres === 0 ? "Completo" : `${libres} ${libres === 1 ? "cupo libre" : "cupos libres"}`}
        </span>
      </div>
      <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200/80">
        <div className={`h-full rounded-full ${esM2 ? "bg-verde-700" : "bg-rey-700"}`} style={{ width: `${porcentaje}%` }} />
      </div>
    </div>
  );
}

export default function HorarioAlumno({
  clases,
  hoyInicial,
  equipo = false,
}: {
  clases: ClaseAlumno[];
  hoyInicial: number;
  equipo?: boolean;
}) {
  const Titulo = equipo ? "h1" : "h2";
  const [hoy, setHoy] = useState(hoyInicial);
  const [seleccion, setSeleccion] = useState<number | null>(null);
  const dia = seleccion ?? hoy;
  const esHoy = dia === hoy;
  const nombre = DIAS[dia - 1].nombre;
  const delDia = clasesDelDia(clases, dia);

  useEffect(() => {
    const actualizar = () => setHoy(diaSemanaChile());
    actualizar();
    const intervalo = window.setInterval(actualizar, 60_000);
    window.addEventListener("focus", actualizar);
    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener("focus", actualizar);
    };
  }, [hoyInicial]);

  function elegir(numero: number) {
    setSeleccion(numero === hoy ? null : numero);
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-rey-100">
      <div className="relative overflow-clip bg-gradient-to-br from-rey-700 via-rey-800 to-rey-900 px-5 py-6 text-white sm:px-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full border-[28px] border-white/5" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-32 h-40 w-40 rounded-full bg-white/5" />
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-lima" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="16" rx="3" />
                  <path d="M16 3v4M8 3v4M3 10h18M8 14h2M14 14h2M8 17h2" />
                </svg>
              </span>
              <div>
                <p className="text-sm font-semibold">Horario</p>
                <p className="text-xs text-white/75">Tu semana de lunes a domingo</p>
              </div>
            </div>
            {!esHoy && (
              <button
                type="button"
                onClick={() => setSeleccion(null)}
                className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lima"
              >
                Volver a hoy
              </button>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
            <Titulo className="text-2xl font-bold leading-tight sm:text-3xl">
              {delDia.length > 0
                ? esHoy
                  ? `Hoy ${nombre.toLowerCase()} tus clases son:`
                  : `El ${nombre.toLowerCase()} tus clases son:`
                : esHoy
                  ? `Hoy ${nombre.toLowerCase()} tienes el día libre`
                  : `El ${nombre.toLowerCase()} tienes el día libre`}
            </Titulo>
            {delDia.length > 0 && (
              <span className="rounded-full bg-lima px-3 py-1 text-xs font-bold text-verde-800">
                {delDia.length} {delDia.length === 1 ? "clase" : "clases"}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="border-b border-rey-100 bg-rey-50 px-2 py-4 sm:px-6">
        <div role="group" aria-label="Días de la semana" className="grid grid-cols-7 gap-1 sm:gap-2">
          {DIAS.map((d) => {
            const activo = d.numero === dia;
            const actual = d.numero === hoy;
            const pruebas = [...new Set(clasesDelDia(clases, d.numero).map((clase) => clase.prueba))].sort();
            return (
              <button
                key={d.numero}
                type="button"
                onClick={() => elegir(d.numero)}
                aria-pressed={activo}
                aria-current={actual ? "date" : undefined}
                aria-controls="horario-dia"
                aria-label={`${d.nombre}${actual ? ", hoy" : ""}, ${pruebas.length ? `clases de ${pruebas.join(" y ")}` : "día libre"}`}
                className={`flex min-w-0 flex-col items-center justify-between gap-1.5 rounded-xl px-0.5 py-2.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rey-700 sm:rounded-2xl sm:py-3 ${
                  activo
                    ? "bg-lima text-verde-800 shadow-md ring-2 ring-verde-700"
                    : "bg-white text-rey-800 ring-1 ring-rey-100 hover:-translate-y-0.5 hover:ring-rey-500"
                }`}
              >
                <span className="text-xs font-bold sm:text-sm">
                  <span className="lg:hidden">{d.corto}</span>
                  <span className="hidden lg:inline">{d.nombre}</span>
                </span>
                <span className="flex h-2 items-center justify-center gap-1" aria-hidden="true">
                  {pruebas.length > 0 ? (
                    pruebas.map((prueba) => (
                      <span
                        key={prueba}
                        className={`h-2 w-2 rounded-full ${
                          prueba === "M2" ? "bg-verde-700" : "bg-rey-700"
                        }`}
                      />
                    ))
                  ) : (
                    <span className={`h-0.5 w-3 rounded-full ${activo ? "bg-verde-800/60" : "bg-slate-300"}`} />
                  )}
                </span>
                <span
                  aria-hidden="true"
                  className={`rounded-full px-1 text-[10px] font-bold leading-4 sm:px-2 ${
                    actual ? (activo ? "bg-verde-800 text-white" : "bg-lima text-verde-800") : "invisible"
                  }`}
                >
                  Hoy
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs font-medium text-slate-600 sm:justify-start">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rey-700" /> M1
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-verde-700" /> M2
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded-full bg-slate-400" /> Día libre
          </span>
        </div>
      </div>

      <div id="horario-dia" aria-live="polite" className="p-4 sm:p-6">
        {delDia.length > 0 ? (
          <ol className="space-y-3">
            {delDia.map((clase, indice) => {
              const esM2 = clase.prueba === "M2";
              const duracion = minutos(clase.horaFin) - minutos(clase.horaInicio);
              return (
                <li key={clase.id} className="relative flex items-stretch gap-3">
                  <div aria-hidden="true" className="relative flex w-4 shrink-0 justify-center">
                    {indice < delDia.length - 1 && (
                      <span className="absolute -bottom-3 top-1/2 w-0.5 bg-rey-100" />
                    )}
                    {indice > 0 && <span className="absolute -top-3 bottom-1/2 w-0.5 bg-rey-100" />}
                    <span
                      className={`relative my-auto h-3.5 w-3.5 rounded-full ring-4 ring-white ${
                        esM2 ? "bg-verde-700" : "bg-rey-700"
                      }`}
                    />
                  </div>
                  <div
                    className={`flex min-w-0 flex-1 flex-col gap-4 rounded-2xl border border-l-[6px] p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between ${
                      esM2
                        ? "border-emerald-100 border-l-verde-700 bg-gradient-to-r from-emerald-50 to-white"
                        : "border-rey-100 border-l-rey-700 bg-gradient-to-r from-rey-50 to-white"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-base font-bold text-white shadow-sm ${
                          esM2 ? "bg-verde-700" : "bg-rey-700"
                        }`}
                      >
                        {nombreTipo(clase.prueba)}
                      </span>
                      <div className="min-w-0">
                        <p className={`break-words text-lg font-semibold uppercase tracking-wide ${esM2 ? "text-verde-700" : "text-rey-700"}`}>
                          Curso {clase.codigo}
                        </p>
                        {clase.ocupacion && <Ocupacion {...clase.ocupacion} esM2={esM2} />}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200 sm:min-w-56">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`h-5 w-5 shrink-0 ${esM2 ? "text-verde-700" : "text-rey-700"}`} aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      <div>
                        <p className="text-base font-bold text-slate-900">
                          {clase.horaInicio} - {clase.horaFin}
                        </p>
                        {duracion > 0 && <p className="text-xs text-slate-500">{duracion} min</p>}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : equipo ? (
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-rey-50 p-5 ring-1 ring-emerald-100 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-verde-700 text-lima shadow-sm">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </svg>
              </span>
              <div className="flex-1">
                <p className="text-lg font-bold leading-snug text-verde-800">Tómate el día libre.</p>
                <p className="mt-1 text-sm text-slate-600">
                  {esHoy ? "Hoy" : `El ${nombre.toLowerCase()}`} no tienes clases. Aprovecha de descansar y recargar energías.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-rey-50 p-5 ring-1 ring-emerald-100 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-verde-700 text-lima shadow-sm">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8" aria-hidden="true">
                  <path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-1 9-1V5c-3-1-6-1-9 1Z" />
                  <path d="M12 6v14" />
                </svg>
              </span>
              <div className="flex-1">
                <p className="text-lg font-bold leading-snug text-verde-800">
                  {esHoy ? "Hoy" : `El ${nombre.toLowerCase()}`} tienes el día libre, aprovecha de hacer una guía de repaso.
                </p>
                <p className="mt-1 text-sm text-slate-600">Encuentra tus guías de práctica en Materiales.</p>
              </div>
              <a
                href="#materiales"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-lima px-5 py-3 text-sm font-bold text-verde-800 shadow-sm transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde-700"
              >
                Ir a Materiales
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={dia === 1}
            onClick={() => elegir(dia - 1)}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-rey-800 transition hover:bg-rey-50 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent"
          >
            ← Día anterior
          </button>
          <button
            type="button"
            disabled={dia === 7}
            onClick={() => elegir(dia + 1)}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-rey-800 transition hover:bg-rey-50 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent"
          >
            Día siguiente →
          </button>
        </div>
      </div>
    </div>
  );
}
