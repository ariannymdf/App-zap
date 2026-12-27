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

function Anillo({
  porcentaje,
  valor,
  detalle,
  color,
  oscuro = false,
}: {
  porcentaje: number | null;
  valor: string;
  detalle: string;
  color: string;
  oscuro?: boolean;
}) {
  const avance = porcentaje === null ? 0 : Math.max(0, Math.min(100, porcentaje));
  return (
    <div
      className={`relative shrink-0 ${oscuro ? "h-44 w-44 sm:h-48 sm:w-48" : "h-36 w-36"}`}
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
        <span className={`${oscuro ? "text-4xl text-white" : "text-2xl text-slate-900"} font-bold tracking-tight`}>{valor}</span>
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

function BarraComparacion({
  etiqueta,
  valor,
  porcentaje,
  color,
}: {
  etiqueta: string;
  valor: string;
  porcentaje: number | null;
  color: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-slate-600">{etiqueta}</span>
        <span className="font-bold text-slate-900">{valor}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-200/80" aria-hidden="true">
        <div
          className="h-full rounded-full transition-[width] duration-700 motion-reduce:transition-none"
          style={{ width: `${porcentaje === null ? 0 : Math.max(0, Math.min(100, porcentaje))}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export default function ResultadosAlumno({ grupos }: { grupos: GrupoResultados[] }) {
  const [seleccion, setSeleccion] = useState(grupos[0]?.prueba ?? "M1");
  const grupo = grupos.find((g) => g.prueba === seleccion) ?? grupos[0];
  const esM2 = grupo?.prueba === "M2";
  const color = esM2 ? "#14532d" : "#0833a1";

  const buenas = grupo?.ensayos.reduce((suma, e) => suma + e.buenas, 0) ?? 0;
  const total = grupo?.ensayos.reduce((suma, e) => suma + e.total, 0) ?? 0;
  const acumulado = porcentajeLogro(buenas, total);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-rey-800">Resultados</h2>
          <p className="mt-1 text-sm text-slate-600">Tu diagnóstico y tu progreso durante el año.</p>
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
        <div id="ensayos" className="mt-4 scroll-mt-6 rounded-2xl bg-rey-50 p-5 text-slate-600">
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
                        detalle="Tu puntaje"
                        color="#afee21"
                        oscuro
                      />
                      <Diferencia valor={d.puntaje} promedio={d.promedio} tipo="puntos" oscuro />
                    </div>
                    <div className="min-w-0 space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                          <p className="text-xs font-medium text-white/80">Tu puntaje</p>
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

          <div id="ensayos" className="mt-8 scroll-mt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className={`text-xl font-bold ${esM2 ? "text-verde-800" : "text-rey-800"}`}>
                  Ensayos del año · {grupo.prueba}
                </h3>
                <p className="mt-1 text-sm text-slate-600">Tu logro corresponde a las buenas sobre el total de preguntas.</p>
              </div>
            </div>

            {grupo.ensayos.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-rey-200 bg-white p-6 text-center text-sm text-slate-600">
                Todavía no hay ensayos cargados para {grupo.prueba}.
              </div>
            ) : (
              <>
                <div className={`mt-4 grid grid-cols-3 gap-2 rounded-2xl p-3 ring-1 sm:gap-4 sm:p-4 ${esM2 ? "bg-emerald-50 ring-emerald-100" : "bg-rey-50 ring-rey-100"}`}>
                  <div className="text-center">
                    <p className={`text-2xl font-bold ${esM2 ? "text-verde-800" : "text-rey-800"}`}>{grupo.ensayos.length}</p>
                    <p className="mt-1 text-xs font-medium text-slate-600">Ensayos rendidos</p>
                  </div>
                  <div className="border-x border-slate-200 text-center">
                    <p className={`text-2xl font-bold ${esM2 ? "text-verde-800" : "text-rey-800"}`}>
                      {buenas}<span className="text-sm font-semibold text-slate-500"> / {total}</span>
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-600">Buenas / preguntas</p>
                  </div>
                  <div className="text-center">
                    <p className={`text-2xl font-bold ${esM2 ? "text-verde-800" : "text-rey-800"}`}>
                      {acumulado === null ? "—" : formatoPorcentaje(acumulado)}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-600">Logro acumulado</p>
                  </div>
                </div>

                <ol className="mt-5 space-y-5 border-l-2 border-rey-100 pl-3 sm:pl-6">
                  {grupo.ensayos.map((e) => {
                    const logro = porcentajeLogro(e.buenas, e.total);
                    const respuestas = e.buenas + e.malas + e.omitidas;
                    return (
                      <li key={e.id} className="relative">
                        <span
                          aria-hidden="true"
                          className={`absolute -left-[21px] top-6 h-3.5 w-3.5 rounded-full ring-4 ring-white sm:-left-[33px] ${esM2 ? "bg-verde-700" : "bg-rey-700"}`}
                        />
                        <article className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">
                          <div className={`h-1.5 ${esM2 ? "bg-verde-700" : "bg-rey-700"}`} />
                          <div className="p-4 sm:p-6">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <h4 className="min-w-0 break-words text-lg font-bold text-slate-900">{e.nombre}</h4>
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${esM2 ? "bg-emerald-50 text-verde-800" : "bg-rey-50 text-rey-800"}`}>
                                Total: {e.total} preguntas
                              </span>
                            </div>

                            <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
                              <Anillo
                                porcentaje={logro}
                                valor={logro === null ? "—" : formatoPorcentaje(logro)}
                                detalle="Tu logro"
                                color={color}
                              />
                              <div className="w-full min-w-0 flex-1">
                                <p className="mb-3 text-center text-sm text-slate-600 sm:text-left">
                                  <span className="font-bold text-slate-900">{e.buenas}</span> buenas de{" "}
                                  <span className="font-bold text-slate-900">{e.total}</span> preguntas
                                </p>
                                <div className="flex h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                                  {respuestas > 0 && (
                                    <>
                                      <span className="bg-verde-700" style={{ width: `${(e.buenas / respuestas) * 100}%` }} />
                                      <span className="bg-rey-700" style={{ width: `${(e.malas / respuestas) * 100}%` }} />
                                      <span className="bg-slate-300" style={{ width: `${(e.omitidas / respuestas) * 100}%` }} />
                                    </>
                                  )}
                                </div>
                                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                                  <div className="rounded-xl bg-emerald-50 px-1 py-3">
                                    <p className="text-xs font-semibold text-verde-800">Buenas</p>
                                    <p className="mt-1 text-2xl font-bold text-verde-800">{e.buenas}</p>
                                  </div>
                                  <div className="rounded-xl bg-rey-50 px-1 py-3">
                                    <p className="text-xs font-semibold text-rey-800">Malas</p>
                                    <p className="mt-1 text-2xl font-bold text-rey-800">{e.malas}</p>
                                  </div>
                                  <div className="rounded-xl bg-slate-100 px-1 py-3">
                                    <p className="text-xs font-semibold text-slate-700">Omitidas</p>
                                    <p className="mt-1 text-2xl font-bold text-slate-700">{e.omitidas}</p>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
                              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-bold text-slate-800">Comparación con tu curso</p>
                                <Diferencia valor={logro} promedio={e.logroCurso} tipo="porcentaje" />
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2 sm:gap-6">
                                <BarraComparacion
                                  etiqueta="Tu logro"
                                  valor={logro === null ? "—" : formatoPorcentaje(logro)}
                                  porcentaje={logro}
                                  color={color}
                                />
                                <BarraComparacion
                                  etiqueta="Logro del curso"
                                  valor={e.logroCurso === null ? "—" : formatoPorcentaje(e.logroCurso)}
                                  porcentaje={e.logroCurso}
                                  color="#64748b"
                                />
                              </div>
                            </div>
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
