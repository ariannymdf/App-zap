"use client";

import { useState } from "react";
import { formatoNumero, formatoPorcentaje, porcentajeLogro } from "@/lib/ensayos/logro";

export type DiagnosticoAlumno = {
  id: string;
  nombre: string;
  puntaje: number;
  promedio: number | null;
};

export type EnsayoAlumno = {
  id: string;
  nombre: string;
  codigo: string;
  buenas: number;
  malas: number;
  omitidas: number;
  total: number;
  logroCurso: number | null;
};

export type GrupoResultados = {
  prueba: string;
  codigos: string[];
  diagnosticos: DiagnosticoAlumno[];
  ensayos: EnsayoAlumno[];
};

function formatoPuntaje(puntaje: number): string {
  return puntaje.toLocaleString("es-CL", { maximumFractionDigits: 1, useGrouping: false });
}

function escala(puntaje: number): number {
  return Math.max(0, Math.min(100, ((puntaje - 100) / 900) * 100));
}

export function Anillo({
  porcentaje,
  valor,
  detalle,
  color,
  oscuro = false,
  compacto = false,
}: {
  porcentaje: number | null;
  valor: string;
  detalle: string;
  color: string;
  oscuro?: boolean;
  compacto?: boolean;
}) {
  const avance = porcentaje === null ? 0 : Math.max(0, Math.min(100, porcentaje));
  const tamano = oscuro ? "h-44 w-44 sm:h-48 sm:w-48" : compacto ? "h-28 w-28" : "h-36 w-36";
  return (
    <div
      className={`relative shrink-0 ${tamano}`}
      role="img"
      aria-label={`${valor} ${detalle}`}
    >
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="64" cy="64" r="53" fill="none" stroke={oscuro ? "rgba(255,255,255,0.16)" : "#e2e8f0"} strokeWidth="11" />
        {avance > 0 && (
          <circle
            cx="64"
            cy="64"
            r="53"
            fill="none"
            stroke={color}
            strokeWidth="11"
            strokeLinecap={avance >= 100 ? "butt" : "round"}
            pathLength="100"
            strokeDasharray={`${avance} 100`}
            className="anillo-resultado"
          />
        )}
        {oscuro && <circle cx="64" cy="64" r="42" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className={`${oscuro ? `${valor.length > 4 ? "text-3xl" : "text-4xl"} text-white` : compacto ? "text-xl text-slate-900" : "text-2xl text-slate-900"} font-bold tracking-tight`}>{valor}</span>
        <span className={`mt-1 text-xs font-medium ${oscuro ? "text-white/75" : "text-slate-500"}`}>{detalle}</span>
      </div>
    </div>
  );
}

function Diferencia({
  valor,
  promedio,
  tipo,
  oscuro = false,
}: {
  valor: number | null;
  promedio: number | null;
  tipo: "puntos" | "porcentaje";
  oscuro?: boolean;
}) {
  if (valor === null || promedio === null) {
    return <p className={`text-sm ${oscuro ? "text-white/75" : "text-slate-500"}`}>Comparación no disponible.</p>;
  }
  const diferencia = Math.round((valor - promedio) * 10) / 10;
  const absoluto = Math.abs(diferencia);
  let texto: string;
  if (diferencia === 0) {
    texto = "Igual al promedio del curso";
  } else {
    const posicion = diferencia > 0 ? "sobre" : "bajo";
    texto =
      tipo === "puntos"
        ? `${formatoNumero(absoluto)} ${absoluto === 1 ? "punto" : "puntos"} ${posicion} el promedio`
        : `${formatoNumero(absoluto)} ${absoluto === 1 ? "punto porcentual" : "puntos porcentuales"} ${posicion} el curso`;
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
        oscuro
          ? diferencia >= 0
            ? "bg-lima text-verde-800"
            : "bg-white text-slate-800"
          : diferencia > 0
            ? "bg-emerald-50 text-verde-800 ring-1 ring-emerald-200"
            : diferencia < 0
              ? "bg-amber-50 text-amber-900 ring-1 ring-amber-200"
              : "bg-slate-100 text-slate-700"
      }`}
    >
      <span aria-hidden="true">{diferencia > 0 ? "↑" : diferencia < 0 ? "↓" : "="}</span>
      {texto}
    </span>
  );
}

export function ConteosEnsayo({
  buenas,
  malas,
  omitidas,
  oscuro = false,
}: {
  buenas: number;
  malas: number;
  omitidas: number;
  oscuro?: boolean;
}) {
  const items = [
    { etiqueta: "Buenas", valor: buenas },
    { etiqueta: "Malas", valor: malas },
    { etiqueta: "Omitidas", valor: omitidas },
  ];
  return (
    <div className="grid grid-cols-3 gap-2 text-center">
      {items.map((item) => (
        <div
          key={item.etiqueta}
          className={`rounded-xl px-1 py-3 ${oscuro ? "bg-white/10 ring-1 ring-white/15" : "bg-slate-50"}`}
        >
          <p className={`text-xs font-semibold ${oscuro ? "text-white/80" : "text-slate-600"}`}>{item.etiqueta}</p>
          <p className={`mt-1 text-2xl font-bold ${oscuro ? "text-white" : "text-slate-900"}`}>{item.valor}</p>
        </div>
      ))}
    </div>
  );
}

export default function ResultadosAlumno({
  grupos,
  perfil = false,
  inicial,
}: {
  grupos: GrupoResultados[];
  /** Vista del equipo: los textos hablan del alumno en tercera persona. */
  perfil?: boolean;
  inicial?: string;
}) {
  const [seleccion, setSeleccion] = useState(inicial ?? grupos[0]?.prueba ?? "M1");
  const textoPuntaje = perfil ? "Puntaje" : "Tu puntaje";
  const textoLogro = perfil ? "Logro" : "Tu logro";
  const grupo = grupos.find((g) => g.prueba === seleccion) ?? grupos[0];
  const esM2 = grupo?.prueba === "M2";
  const color = esM2 ? "#14532d" : "#0833a1";
  const ultimo = grupo?.ensayos[0];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-rey-800">Resultados</h2>
          <p className="mt-1 text-sm text-slate-600">{perfil ? "Diagnóstico y progreso durante el año." : "Tu diagnóstico y tu progreso durante el año."}</p>
        </div>
        {grupos.length > 1 && (
          <div role="group" aria-label="Elegir prueba" className="grid w-full grid-cols-2 gap-1 rounded-2xl bg-rey-50 p-1 ring-1 ring-rey-100 sm:w-auto sm:min-w-72">
            {grupos.map((g) => {
              const activo = g.prueba === grupo?.prueba;
              return (
                <button
                  key={g.prueba}
                  type="button"
                  aria-pressed={activo}
                  aria-controls="resultados-prueba"
                  onClick={() => setSeleccion(g.prueba)}
                  className={`rounded-xl px-5 py-2.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rey-700 ${
                    activo
                      ? g.prueba === "M2"
                        ? "bg-verde-700 text-white shadow-sm"
                        : "bg-rey-700 text-white shadow-sm"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  {g.prueba}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {!grupo ? (
        <div id="ensayos" className="mt-4 scroll-mt-20 rounded-2xl bg-rey-50 p-5 text-slate-600">
          Todavía no hay resultados cargados.
        </div>
      ) : (
        <div id="resultados-prueba" key={grupo.prueba} className="mt-5">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold text-white ${esM2 ? "bg-verde-700" : "bg-rey-700"}`}>
              {grupo.prueba}
            </span>
            {grupo.codigos.length > 0 && (
              <span className="text-sm font-medium text-slate-600">Curso {grupo.codigos.join(", ")}</span>
            )}
          </div>

          <div className="space-y-4">
            {grupo.diagnosticos.length === 0 && (
              <div className="rounded-3xl bg-rey-50 p-5 text-slate-600 ring-1 ring-rey-100">
                Todavía no hay un puntaje diagnóstico cargado para {grupo.prueba}.
              </div>
            )}
            {grupo.diagnosticos.map((d) => (
              <article
                key={d.id}
                className={`relative overflow-hidden rounded-3xl p-5 text-white shadow-md sm:p-7 ${
                  esM2
                    ? "bg-gradient-to-br from-verde-600 via-verde-700 to-verde-800"
                    : "bg-gradient-to-br from-rey-700 via-rey-800 to-rey-900"
                }`}
              >
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[32px] border-white/5" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 h-52 w-52 rounded-full bg-white/5" />
                <div className="relative">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xl font-bold">{d.nombre}</h3>
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20">
                      Escala de 100 a 1000
                    </span>
                  </div>
                  <div className="mt-6 grid items-center gap-6 md:grid-cols-[auto_1fr]">
                    <div className="flex flex-col items-center gap-3">
                      <Anillo
                        porcentaje={escala(d.puntaje)}
                        valor={String(d.puntaje)}
                        detalle={textoPuntaje}
                        color="#afee21"
                        oscuro
                      />
                      <Diferencia valor={d.puntaje} promedio={d.promedio} tipo="puntos" oscuro />
                    </div>
                    <div className="min-w-0 space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                          <p className="text-xs font-medium text-white/80">{textoPuntaje}</p>
                          <p className="mt-1 text-3xl font-bold">{d.puntaje}</p>
                        </div>
                        <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                          <p className="text-xs font-medium text-white/80">Promedio del curso</p>
                          <p className="mt-1 text-3xl font-bold">{d.promedio === null ? "—" : formatoPuntaje(d.promedio)}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div id="ensayos" className="mt-8 scroll-mt-20">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className={`text-xl font-bold ${esM2 ? "text-verde-800" : "text-rey-800"}`}>
                  Ensayos del año · {grupo.prueba}
                </h3>
                <p className="mt-1 text-sm text-slate-600">{perfil ? "El logro" : "Tu logro"} corresponde a las buenas sobre el total de preguntas.</p>
              </div>
            </div>

            {grupo.ensayos.length === 0 || !ultimo ? (
              <div className="mt-4 rounded-2xl border border-dashed border-rey-200 bg-white p-6 text-center text-sm text-slate-600">
                Todavía no hay ensayos cargados para {grupo.prueba}.
              </div>
            ) : (
              <>
                <article
                  className={`relative mt-4 overflow-hidden rounded-3xl p-5 text-white shadow-md sm:p-7 ${
                    esM2
                      ? "bg-gradient-to-br from-verde-600 via-verde-700 to-verde-800"
                      : "bg-gradient-to-br from-rey-700 via-rey-800 to-rey-900"
                  }`}
                >
                  <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[32px] border-white/5" />
                  <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 h-52 w-52 rounded-full bg-white/5" />
                  <div className="relative">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lima">Último ensayo</p>
                        <h4 className="mt-2 text-xl font-bold">{ultimo.nombre}</h4>
                      </div>
                      <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20">
                        {ultimo.buenas} {ultimo.buenas === 1 ? "buena" : "buenas"} de {ultimo.total}
                      </span>
                    </div>
                    <div className="mt-6 grid items-center gap-6 md:grid-cols-[auto_1fr]">
                      <div className="flex flex-col items-center gap-3">
                        <Anillo
                          porcentaje={porcentajeLogro(ultimo.buenas, ultimo.total)}
                          valor={
                            porcentajeLogro(ultimo.buenas, ultimo.total) === null
                              ? "—"
                              : formatoPorcentaje(porcentajeLogro(ultimo.buenas, ultimo.total) ?? 0)
                          }
                          detalle={textoLogro}
                          color="#afee21"
                          oscuro
                        />
                        <Diferencia
                          valor={porcentajeLogro(ultimo.buenas, ultimo.total)}
                          promedio={ultimo.logroCurso}
                          tipo="porcentaje"
                          oscuro
                        />
                      </div>
                      <div className="min-w-0 space-y-4">
                        <ConteosEnsayo buenas={ultimo.buenas} malas={ultimo.malas} omitidas={ultimo.omitidas} oscuro />
                        <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                          <p className="text-xs font-medium text-white/80">Promedio del curso</p>
                          <p className="mt-1 text-3xl font-bold">
                            {ultimo.logroCurso === null ? "—" : formatoPorcentaje(ultimo.logroCurso)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>

                <ol className="-mx-2 mt-3 flex snap-x snap-mandatory scroll-px-2 gap-4 overflow-x-auto px-2 pb-4 pt-2">
                  {grupo.ensayos.map((e, indice) => {
                    const logro = porcentajeLogro(e.buenas, e.total);
                    return (
                      <li key={e.id} className="w-[17.5rem] shrink-0 snap-start">
                        <article className={`flex h-full flex-col rounded-3xl border-2 bg-white p-4 shadow-md ${esM2 ? "border-verde-600/40" : "border-rey-500/40"}`}>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="min-w-0 break-words text-base font-bold text-slate-900">{e.nombre}</h4>
                            {(indice === 0 || indice === grupo.ensayos.length - 1) && (
                              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${esM2 ? "bg-emerald-50 text-verde-800" : "bg-rey-50 text-rey-800"}`}>
                                {indice === 0 ? "Más reciente" : "Más antiguo"}
                              </span>
                            )}
                          </div>
                          <div className="mt-4 flex justify-center">
                            <Anillo
                              porcentaje={logro}
                              valor={logro === null ? "—" : formatoPorcentaje(logro)}
                              detalle={textoLogro}
                              color={color}
                              compacto
                            />
                          </div>
                          <p className="mt-3 text-center text-sm text-slate-600">
                            <span className="font-bold text-slate-900">{e.buenas}</span> {e.buenas === 1 ? "buena" : "buenas"} de{" "}
                            <span className="font-bold text-slate-900">{e.total}</span>
                          </p>
                          <div className="mt-3">
                            <ConteosEnsayo buenas={e.buenas} malas={e.malas} omitidas={e.omitidas} />
                          </div>
                          <div className={`mt-3 rounded-2xl p-3 text-center ${esM2 ? "bg-emerald-50" : "bg-rey-50"}`}>
                            <p className="text-xs font-medium text-slate-600">Promedio del curso</p>
                            <p className={`mt-1 text-lg font-bold ${esM2 ? "text-verde-800" : "text-rey-800"}`}>
                              {e.logroCurso === null ? "—" : formatoPorcentaje(e.logroCurso)}
                            </p>
                          </div>
                        </article>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
