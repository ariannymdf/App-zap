"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { claveInicialAlumno, parsearRut } from "@/lib/auth/credenciales";
import { capitalizarNombre } from "@/lib/nombres";

export type CursoDisponible = {
  id: string;
  codigo: string;
  prueba: string;
  libres: number;
};

type Campo = "nombre" | "apellidos" | "rut" | "cursoM1" | "cursoM2" | "puntajeM1" | "puntajeM2";

export default function FormularioAlumno({ cursos }: { cursos: CursoDisponible[] }) {
  const router = useRouter();
  const [datos, setDatos] = useState<Record<Campo, string>>({
    nombre: "",
    apellidos: "",
    rut: "",
    cursoM1: "",
    cursoM2: "",
    puntajeM1: "",
    puntajeM2: "",
  });
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [intento, setIntento] = useState(false);

  const rut = parsearRut(datos.rut);

  function mensajeValidacion(actuales: Record<Campo, string>): string {
    const faltan =
      !actuales.nombre.trim() || !actuales.apellidos.trim() || !parsearRut(actuales.rut) || !actuales.cursoM1.trim();
    const puntajeInvalido = [actuales.puntajeM1, actuales.puntajeM2].some((puntaje) => {
      if (!puntaje) return false;
      const numero = Number(puntaje);
      return !/^\d+$/.test(puntaje) || numero < 100 || numero > 1000;
    });
    const mensajes: string[] = [];
    if (faltan) mensajes.push("Revisa los campos marcados en rojo.");
    if (puntajeInvalido) mensajes.push("El puntaje no coincide con la escala. Debe estar entre 100 y 1000.");
    return mensajes.join(" ");
  }

  function cambiar(campo: Campo, valor: string) {
    const nuevoValor =
      campo === "nombre" || campo === "apellidos"
        ? capitalizarNombre(valor)
        : campo === "rut"
          ? valor.toUpperCase()
          : valor;
    setDatos((actuales) => ({
      ...actuales,
      [campo]: nuevoValor,
      ...(campo === "cursoM2" && !nuevoValor ? { puntajeM2: "" } : {}),
    }));
  }

  function invalido(campo: Campo): boolean {
    if (!intento) return false;
    if (campo === "nombre" || campo === "apellidos" || campo === "cursoM1") return !datos[campo].trim();
    if (campo === "rut") return !rut;
    if (campo === "puntajeM1" || campo === "puntajeM2") {
      if (!datos[campo]) return false;
      const numero = Number(datos[campo]);
      return !/^\d+$/.test(datos[campo]) || numero < 100 || numero > 1000;
    }
    return false;
  }

  function clase(campo: Campo) {
    return `mt-1 w-full rounded-lg border bg-white px-3 py-2 text-slate-900 disabled:bg-slate-50 disabled:text-slate-400 ${
      invalido(campo) ? "border-red-600 ring-1 ring-red-600" : "border-slate-300"
    }`;
  }

  function marca(campo: Campo) {
    return invalido(campo) ? (
      <span className="text-red-700" aria-hidden="true">
        {" "}
        *
      </span>
    ) : null;
  }

  async function guardar(evento: React.FormEvent) {
    evento.preventDefault();
    setError("");
    setIntento(true);
    const validacion = mensajeValidacion(datos);
    if (validacion) return;

    setEnviando(true);
    try {
      const respuesta = await fetch("/api/alumnos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const cuerpo = (await respuesta.json().catch(() => null)) as { error?: string } | null;
      if (!respuesta.ok) {
        setError(cuerpo?.error || "No se pudo inscribir al alumno.");
        if (respuesta.status === 409) router.refresh();
        return;
      }
      router.push("/panel/alumnos?inscrito=1");
      router.refresh();
    } catch {
      setError("No se pudo inscribir al alumno. Inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={guardar} noValidate className="space-y-6">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-sm font-semibold text-rey-800">1. Datos del alumno</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            Nombre{marca("nombre")}
            <input
              value={datos.nombre}
              onChange={(e) => cambiar("nombre", e.target.value)}
              maxLength={100}
              autoComplete="off"
              aria-invalid={invalido("nombre")}
              className={clase("nombre")}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Apellidos{marca("apellidos")}
            <input
              value={datos.apellidos}
              onChange={(e) => cambiar("apellidos", e.target.value)}
              maxLength={100}
              autoComplete="off"
              aria-invalid={invalido("apellidos")}
              className={clase("apellidos")}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            RUT{marca("rut")}
            <input
              value={datos.rut}
              onChange={(e) => cambiar("rut", e.target.value)}
              placeholder="Ejemplo: 21.345.678-9"
              maxLength={15}
              autoComplete="off"
              aria-invalid={invalido("rut")}
              className={clase("rut")}
            />
            <span className="mt-1 block text-xs font-normal text-slate-500">Incluye el dígito verificador.</span>
          </label>
        </div>

        <div className="mt-5 rounded-xl bg-rey-50 p-4">
          <p className="text-sm font-semibold text-rey-800">Datos de acceso</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Usuario
              <input
                readOnly
                value={rut?.cuerpo ?? ""}
                placeholder="Se genera con el RUT"
                className="mt-1 w-full rounded-lg border border-rey-100 bg-white px-3 py-2 text-slate-900"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Contraseña
              <input
                readOnly
                type="text"
                value={rut ? claveInicialAlumno(rut.cuerpo) : ""}
                placeholder="Se genera con el RUT"
                className="mt-1 w-full rounded-lg border border-rey-100 bg-white px-3 py-2 font-semibold text-slate-900"
              />
            </label>
          </div>
          <p className="mt-2 text-xs text-slate-600">Anota estos datos para entregárselos al alumno.</p>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-sm font-semibold text-rey-800">2. Cursos</h2>
        <p className="mt-1 text-sm text-slate-600">Solo aparecen los cursos que tienen cupos libres.</p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          {(["M1", "M2"] as const).map((prueba) => {
            const campo = prueba === "M1" ? "cursoM1" : "cursoM2";
            const campoPuntaje = prueba === "M1" ? "puntajeM1" : "puntajeM2";
            const disponibles = cursos.filter((curso) => curso.prueba === prueba && curso.libres > 0);
            return (
              <div key={prueba} className="space-y-3">
                <label className="block text-sm font-medium text-slate-700">
                  Curso {prueba}
                  {prueba === "M2" ? " (opcional)" : ""}
                  {marca(campo)}
                  <select
                    value={datos[campo]}
                    onChange={(e) => cambiar(campo, e.target.value)}
                    aria-invalid={invalido(campo)}
                    className={clase(campo)}
                  >
                    <option value="">{prueba === "M1" ? "Elegir" : "Sin curso M2"}</option>
                    {disponibles.map((curso) => (
                      <option key={curso.id} value={curso.id}>
                        {curso.prueba} {curso.codigo} · {curso.libres}{" "}
                        {curso.libres === 1 ? "cupo libre" : "cupos libres"}
                      </option>
                    ))}
                  </select>
                </label>
                {disponibles.length === 0 && (
                  <p className="text-xs text-slate-600">No hay cursos {prueba} con cupos libres.</p>
                )}
                <label className="block text-sm font-medium text-slate-700">
                  Puntaje diagnóstico {prueba} (opcional){marca(campoPuntaje)}
                  <input
                    inputMode="numeric"
                    value={datos[campoPuntaje]}
                    onChange={(e) => {
                      if (/^\d*$/.test(e.target.value)) cambiar(campoPuntaje, e.target.value);
                    }}
                    disabled={!datos[campo]}
                    maxLength={4}
                    placeholder="Entre 100 y 1000"
                    aria-invalid={invalido(campoPuntaje)}
                    className={clase(campoPuntaje)}
                  />
                </label>
              </div>
            );
          })}
        </div>
      </section>

      {((intento && mensajeValidacion(datos)) || error) && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {(intento && mensajeValidacion(datos)) || error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-xl bg-verde-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-60 sm:w-auto"
      >
        {enviando ? "Inscribiendo..." : "Inscribir alumno"}
      </button>
    </form>
  );
}
