"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { EJES, TEMARIO_CLIENTE, type Eje, type PruebaGuia } from "@/lib/temario";

type CursoOpcion = { id: string; codigo: string; prueba: string };

export type PreguntaInicial = {
  id: string;
  texto: string;
  imagenUrl: string;
  alternativas: string[];
  correcta: number | null;
  terminadas: boolean;
};

export type GuiaInicial = {
  id: string;
  nombre: string;
  prueba: string;
  eje: string;
  subtema: string;
  cursoIds: string[];
  preguntas: PreguntaInicial[];
};

type PreguntaBorrador = {
  clave: string;
  id: string;
  texto: string;
  imagen: File | null;
  vista: string;
  imagenExistente: boolean;
  alternativas: string[];
  terminadas: boolean;
  correcta: number | null;
};

function preguntaNueva(): PreguntaBorrador {
  return {
    clave: crypto.randomUUID(),
    id: "",
    texto: "",
    imagen: null,
    vista: "",
    imagenExistente: false,
    alternativas: [""],
    terminadas: false,
    correcta: null,
  };
}

function preguntaDesdeInicial(pregunta: PreguntaInicial): PreguntaBorrador {
  return {
    clave: pregunta.id || crypto.randomUUID(),
    id: pregunta.id,
    texto: pregunta.texto,
    imagen: null,
    vista: pregunta.imagenUrl,
    imagenExistente: Boolean(pregunta.imagenUrl),
    alternativas: pregunta.alternativas.length > 0 ? pregunta.alternativas : [""],
    terminadas: pregunta.terminadas,
    correcta: pregunta.correcta,
  };
}

export default function FormularioGuia({
  cursos,
  imagenesDisponibles,
  inicial,
}: {
  cursos: CursoOpcion[];
  imagenesDisponibles: boolean;
  inicial?: GuiaInicial;
}) {
  const router = useRouter();
  const [prueba, setPrueba] = useState<PruebaGuia | "">(
    inicial?.prueba === "M1" || inicial?.prueba === "M2" ? inicial.prueba : "",
  );
  const [eje, setEje] = useState<Eje | "">(EJES.includes(inicial?.eje as Eje) ? (inicial?.eje as Eje) : "");
  const [subtema, setSubtema] = useState(inicial?.subtema ?? "");
  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [preguntas, setPreguntas] = useState<PreguntaBorrador[]>(
    inicial?.preguntas.length ? inicial.preguntas.map(preguntaDesdeInicial) : [preguntaNueva()],
  );
  const [cursoIds, setCursoIds] = useState<string[]>(inicial?.cursoIds ?? []);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [intento, setIntento] = useState(false);

  const subtemas = useMemo(() => {
    if (!prueba || !eje) return [];
    return TEMARIO_CLIENTE[prueba][eje] ?? [];
  }, [prueba, eje]);

  function actualizarPregunta(clave: string, cambio: Partial<PreguntaBorrador>) {
    setPreguntas((actuales) => actuales.map((pregunta) => (pregunta.clave === clave ? { ...pregunta, ...cambio } : pregunta)));
  }

  function elegirImagen(clave: string, archivo: File | null) {
    const actual = preguntas.find((pregunta) => pregunta.clave === clave);
    if (actual?.vista.startsWith("blob:")) URL.revokeObjectURL(actual.vista);
    if (!archivo) {
      actualizarPregunta(clave, { imagen: null, vista: "", imagenExistente: false });
      return;
    }
    if (archivo.size > 1024 * 1024) {
      setError("Cada imagen puede pesar hasta 1 MB.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
      setError("Usa una imagen JPG, PNG o WebP.");
      return;
    }
    setError("");
    actualizarPregunta(clave, {
      imagen: archivo,
      vista: URL.createObjectURL(archivo),
      imagenExistente: false,
    });
  }

  const faltaPrueba = intento && !prueba;
  const faltaEje = intento && !eje;
  const faltaSubtema = intento && !subtema;
  const faltaNombre = intento && !nombre.trim();
  const faltaCurso = intento && cursoIds.length === 0;

  function faltaContenido(pregunta: PreguntaBorrador) {
    return intento && !pregunta.texto.trim() && !pregunta.imagen && !pregunta.imagenExistente;
  }

  function faltaAlternativas(pregunta: PreguntaBorrador) {
    if (!intento) return false;
    const llenas = pregunta.alternativas.filter((texto) => texto.trim()).length;
    return llenas < 2 || !pregunta.terminadas || pregunta.correcta === null;
  }

  function armarFormulario(accion: "borrador" | "publicar") {
    const datos = {
      nombre: nombre.trim(),
      prueba,
      eje,
      subtema,
      cursoIds,
      preguntas: preguntas.map((pregunta) => ({
        id: pregunta.id,
        texto: pregunta.texto.trim(),
        alternativas: pregunta.alternativas.map((texto) => texto.trim()),
        correcta: pregunta.correcta,
        terminadas: pregunta.terminadas,
        conservarImagen: pregunta.imagenExistente && !pregunta.imagen,
      })),
    };

    const formulario = new FormData();
    formulario.set("accion", accion);
    formulario.set("datos", JSON.stringify(datos));
    preguntas.forEach((pregunta, indice) => {
      if (pregunta.imagen) formulario.set(`imagen-${indice}`, pregunta.imagen);
    });
    return formulario;
  }

  async function enviar(accion: "borrador" | "publicar") {
    const destino = inicial ? `/api/guias/${inicial.id}` : "/api/guias";
    const respuesta = await fetch(destino, { method: inicial ? "PUT" : "POST", body: armarFormulario(accion) });
    const cuerpo = (await respuesta.json().catch(() => null)) as { error?: string } | null;
    if (!respuesta.ok) {
      setError(cuerpo?.error || "No se pudo guardar la guía.");
      return false;
    }
    router.push("/panel/guias");
    router.refresh();
    return true;
  }

  async function guardarBorrador() {
    setError("");
    setGuardando(true);
    await enviar("borrador");
    setGuardando(false);
  }

  async function publicar(evento: React.FormEvent) {
    evento.preventDefault();
    setError("");
    setIntento(true);

    const incompleta =
      !prueba ||
      !eje ||
      !subtema ||
      !nombre.trim() ||
      cursoIds.length === 0 ||
      preguntas.some(
        (pregunta) =>
          (!pregunta.texto.trim() && !pregunta.imagen && !pregunta.imagenExistente) ||
          pregunta.texto.length > 500 ||
          pregunta.alternativas.filter((texto) => texto.trim()).length < 2 ||
          !pregunta.terminadas ||
          pregunta.correcta === null,
      );

    if (incompleta) {
      setError("Completa los campos obligatorios marcados en rojo.");
      window.setTimeout(() => {
        document.querySelector("[data-falta='si']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 0);
      return;
    }

    setEnviando(true);
    await enviar("publicar");
    setEnviando(false);
  }

  return (
    <form onSubmit={publicar} className="space-y-6">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <p className="text-sm font-semibold text-rey-800">1. Temario</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="block text-sm font-medium text-slate-700" data-falta={faltaPrueba ? "si" : undefined}>
            Prueba {faltaPrueba && <span className="text-red-700" aria-hidden="true">*</span>}
            <select
              value={prueba}
              onChange={(evento) => {
                setPrueba(evento.target.value as PruebaGuia | "");
                setEje("");
                setSubtema("");
              }}
              aria-invalid={faltaPrueba}
              className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-slate-900 ${
                faltaPrueba ? "border-red-600 ring-1 ring-red-600" : "border-slate-300"
              }`}
            >
              <option value="">Elegir</option>
              <option value="M1">M1</option>
              <option value="M2">M2</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700" data-falta={faltaEje ? "si" : undefined}>
            Eje {faltaEje && <span className="text-red-700" aria-hidden="true">*</span>}
            <select
              value={eje}
              disabled={!prueba}
              onChange={(evento) => {
                setEje(evento.target.value as Eje | "");
                setSubtema("");
              }}
              aria-invalid={faltaEje}
              className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-slate-900 disabled:bg-slate-50 ${
                faltaEje ? "border-red-600 ring-1 ring-red-600" : "border-slate-300"
              }`}
            >
              <option value="">Elegir</option>
              {EJES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700" data-falta={faltaSubtema ? "si" : undefined}>
            Subtema {faltaSubtema && <span className="text-red-700" aria-hidden="true">*</span>}
            <select
              value={subtema}
              disabled={!eje}
              onChange={(evento) => setSubtema(evento.target.value)}
              aria-invalid={faltaSubtema}
              className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-slate-900 disabled:bg-slate-50 ${
                faltaSubtema ? "border-red-600 ring-1 ring-red-600" : "border-slate-300"
              }`}
            >
              <option value="">Elegir</option>
              {subtemas.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>
        {prueba === "M2" && (
          <p className="mt-3 text-sm text-slate-600">
            En M2 también aparecen las unidades de M1, porque esa prueba puede evaluarlas.
          </p>
        )}
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <p className="text-sm font-semibold text-rey-800" data-falta={faltaNombre ? "si" : undefined}>
          2. Nombre {faltaNombre && <span className="text-red-700" aria-hidden="true">*</span>}
        </p>
        <input
          value={nombre}
          onChange={(evento) => setNombre(evento.target.value)}
          maxLength={120}
          placeholder="Ejemplo: Guía de porcentaje"
          aria-invalid={faltaNombre}
          className={`mt-3 w-full rounded-lg border px-3 py-2 text-slate-900 ${
            faltaNombre ? "border-red-600 ring-1 ring-red-600" : "border-slate-300"
          }`}
        />
      </section>

      <section className="space-y-4">
        <p className="text-sm font-semibold text-rey-800">3. Preguntas</p>
        {!imagenesDisponibles && (
          <p className="rounded-lg bg-rey-50 px-4 py-3 text-sm text-rey-800">
            Las preguntas de solo texto ya se pueden publicar. Para subir imágenes falta agregar SUPABASE_URL y
            SUPABASE_SERVICE_ROLE_KEY en el archivo .env.
          </p>
        )}
        {preguntas.map((pregunta, indice) => {
          const sinContenido = faltaContenido(pregunta);
          const sinAlternativas = faltaAlternativas(pregunta);
          return (
          <article key={pregunta.clave} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold text-slate-900">Pregunta {indice + 1}</h2>
              {preguntas.length > 1 && (
                <button
                  type="button"
                  onClick={() => setPreguntas((actuales) => actuales.filter((item) => item.clave !== pregunta.clave))}
                  className="text-sm font-semibold text-slate-500 hover:text-red-700"
                >
                  Quitar
                </button>
              )}
            </div>

            <label className="mt-4 block text-sm font-medium text-slate-700" data-falta={sinContenido ? "si" : undefined}>
              Texto de la pregunta {sinContenido && <span className="text-red-700" aria-hidden="true">*</span>}
              <textarea
                value={pregunta.texto}
                maxLength={500}
                rows={4}
                onChange={(evento) => actualizarPregunta(pregunta.clave, { texto: evento.target.value })}
                placeholder="Opcional si subes la pregunta como imagen"
                aria-invalid={sinContenido}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-slate-900 ${
                  sinContenido ? "border-red-600 ring-1 ring-red-600" : "border-slate-300"
                }`}
              />
            </label>
            <p className="mt-1 text-right text-xs text-slate-500">{pregunta.texto.length} / 500</p>

            <div className="mt-3">
              <label
                className={`inline-flex rounded-lg bg-rey-50 px-3 py-2 text-sm font-semibold text-rey-800 ring-1 ring-rey-100 ${
                  imagenesDisponibles ? "cursor-pointer" : "cursor-not-allowed opacity-60"
                }`}
              >
                {pregunta.imagen || pregunta.imagenExistente ? "Cambiar imagen" : "Agregar imagen"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={!imagenesDisponibles}
                  onChange={(evento) => elegirImagen(pregunta.clave, evento.target.files?.[0] ?? null)}
                />
              </label>
              <p className="mt-1 text-xs text-slate-500">Opcional. JPG, PNG o WebP, hasta 1 MB.</p>
              {pregunta.vista && (
                <div className="mt-3">
                  {/* Vista previa local o imagen ya guardada en el borrador. */}
                  <img src={pregunta.vista} alt="" className="max-h-64 rounded-lg ring-1 ring-slate-200" />
                  <button
                    type="button"
                    onClick={() => elegirImagen(pregunta.clave, null)}
                    className="mt-2 text-sm font-semibold text-slate-600"
                  >
                    Quitar imagen
                  </button>
                </div>
              )}
            </div>

            <div className="mt-5 space-y-2">
              <p className="text-sm font-medium text-slate-700" data-falta={sinAlternativas ? "si" : undefined}>
                Alternativas {sinAlternativas && <span className="text-red-700" aria-hidden="true">*</span>}
              </p>
              {pregunta.alternativas.map((alternativa, indiceAlternativa) => (
                <div key={indiceAlternativa} className="flex items-center gap-2">
                  {pregunta.terminadas ? (
                    <button
                      type="button"
                      aria-label={`Marcar alternativa ${indiceAlternativa + 1} como correcta`}
                      onClick={() => actualizarPregunta(pregunta.clave, { correcta: indiceAlternativa })}
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-2 ${
                        pregunta.correcta === indiceAlternativa ? "bg-rey-700 ring-rey-700" : "bg-white ring-slate-300"
                      }`}
                    >
                      {pregunta.correcta === indiceAlternativa && <span className="h-2.5 w-2.5 rounded-full bg-white" />}
                    </button>
                  ) : (
                    <span className="w-6 shrink-0 text-center text-sm font-semibold text-slate-500">
                      {indiceAlternativa + 1}
                    </span>
                  )}
                  <input
                    value={alternativa}
                    maxLength={200}
                    disabled={pregunta.terminadas}
                    onChange={(evento) => {
                      const alternativas = [...pregunta.alternativas];
                      alternativas[indiceAlternativa] = evento.target.value;
                      actualizarPregunta(pregunta.clave, { alternativas });
                    }}
                    aria-invalid={sinAlternativas && !alternativa.trim()}
                    className={`w-full rounded-lg border px-3 py-2 text-slate-900 disabled:bg-slate-50 ${
                      sinAlternativas && !alternativa.trim() ? "border-red-600 ring-1 ring-red-600" : "border-slate-300"
                    }`}
                  />
                </div>
              ))}

              {!pregunta.terminadas ? (
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      actualizarPregunta(pregunta.clave, { alternativas: [...pregunta.alternativas, ""] })
                    }
                    className="rounded-lg bg-rey-50 px-3 py-2 text-sm font-semibold text-rey-800"
                  >
                    Agregar alternativa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const limpias = pregunta.alternativas.map((texto) => texto.trim()).filter(Boolean);
                      if (limpias.length < 2) {
                        setError("Agrega al menos dos alternativas antes de terminar.");
                        return;
                      }
                      setError("");
                      actualizarPregunta(pregunta.clave, {
                        alternativas: limpias,
                        terminadas: true,
                        correcta: null,
                      });
                    }}
                    className="rounded-lg bg-rey-700 px-3 py-2 text-sm font-semibold text-white"
                  >
                    Ya terminé las alternativas
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => actualizarPregunta(pregunta.clave, { terminadas: false, correcta: null })}
                  className="pt-2 text-sm font-semibold text-rey-800"
                >
                  Volver a editar alternativas
                </button>
              )}
              {pregunta.terminadas && pregunta.correcta === null && (
                <p className="text-sm text-slate-600">
                  Marca el círculo de la alternativa correcta. {sinAlternativas && <span className="text-red-700" aria-hidden="true">*</span>}
                </p>
              )}
              {sinAlternativas && !pregunta.terminadas && (
                <p className="text-sm text-slate-600">
                  Agrega al menos dos alternativas y pulsa Ya terminé las alternativas.{" "}
                  <span className="text-red-700" aria-hidden="true">*</span>
                </p>
              )}
            </div>
          </article>
          );
        })}

        <button
          type="button"
          onClick={() => setPreguntas((actuales) => [...actuales, preguntaNueva()])}
          className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-rey-800 ring-1 ring-rey-200"
        >
          Agregar pregunta
        </button>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200" data-falta={faltaCurso ? "si" : undefined}>
        <p className="text-sm font-semibold text-rey-800">
          4. Cursos {faltaCurso && <span className="text-red-700" aria-hidden="true">*</span>}
        </p>
        <p className="mt-1 text-sm text-slate-600">Marca los cursos que van a recibir la guía.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {cursos.map((curso) => {
            const elegido = cursoIds.includes(curso.id);
            const esM1 = curso.prueba === "M1";
            return (
              <button
                key={curso.id}
                type="button"
                onClick={() =>
                  setCursoIds((actuales) =>
                    actuales.includes(curso.id) ? actuales.filter((id) => id !== curso.id) : [...actuales, curso.id],
                  )
                }
                className={`rounded-xl px-4 py-3 text-left ring-2 ${
                  elegido
                    ? esM1
                      ? "bg-rey-50 ring-rey-700"
                      : "bg-emerald-50 ring-verde-700"
                    : faltaCurso
                      ? "bg-white ring-red-600"
                      : "bg-white ring-slate-200"
                }`}
              >
                <span className={`text-sm font-bold ${esM1 ? "text-rey-800" : "text-verde-800"}`}>{curso.prueba}</span>
                <span className="mt-1 block font-semibold text-slate-900">{curso.codigo}</span>
              </button>
            );
          })}
        </div>
      </section>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={guardando || enviando}
          onClick={guardarBorrador}
          className="w-full rounded-xl bg-white px-4 py-3 text-base font-semibold text-rey-800 ring-1 ring-rey-200 disabled:opacity-60 sm:w-auto"
        >
          {guardando ? "Guardando..." : "Guardar borrador"}
        </button>
        <button
          type="submit"
          disabled={enviando || guardando}
          className="w-full rounded-xl bg-verde-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-60 sm:w-auto"
        >
          {enviando ? "Publicando..." : "Publicar guía"}
        </button>
      </div>
    </form>
  );
}
