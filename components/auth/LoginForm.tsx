"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function LoginForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const router = useRouter();
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [tecladoCompleto, setTecladoCompleto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;
    setError(null);

    if (!usuario.trim() || !clave) {
      setError("Ingresa tu usuario y tu clave.");
      return;
    }

    setEnviando(true);
    try {
      const respuesta = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario, clave }),
      });
      const datos: { destino?: string; error?: string } = await respuesta.json().catch(() => ({}));

      if (!respuesta.ok || !datos.destino) {
        setError(datos.error ?? "No pudimos iniciar sesión. Inténtalo de nuevo.");
        setEnviando(false);
        return;
      }

      router.replace(datos.destino);
      router.refresh();
    } catch {
      setError("Sin conexión. Revisa tu internet e inténtalo de nuevo.");
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <div>
        <label htmlFor="usuario" className="block text-sm font-medium text-slate-700">
          Usuario
        </label>
        <input
          id="usuario"
          name="usuario"
          type="text"
          inputMode="numeric"
          autoComplete="username"
          autoFocus={autoFocus}
          maxLength={14}
          placeholder="Ej: 21345678"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base outline-none focus:border-rey-600 focus:ring-2 focus:ring-rey-200"
        />
        <p className="mt-1 text-xs text-slate-500">Tu RUT sin puntos ni dígito verificador.</p>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="clave" className="block text-sm font-medium text-slate-700">
            Clave
          </label>
          <button
            type="button"
            onClick={() => setTecladoCompleto((v) => !v)}
            className="text-xs font-medium text-rey-700 hover:underline"
          >
            {tecladoCompleto ? "Usar teclado numérico" : "Usar teclado completo"}
          </button>
        </div>
        <div className="relative mt-1">
          <input
            id="clave"
            name="clave"
            type={verClave ? "text" : "password"}
            inputMode={tecladoCompleto ? "text" : "tel"}
            autoComplete="current-password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            className="block w-full rounded-lg border border-slate-300 py-2.5 pl-3 pr-20 text-base outline-none focus:border-rey-600 focus:ring-2 focus:ring-rey-200"
          />
          <button
            type="button"
            onClick={() => setVerClave((v) => !v)}
            aria-pressed={verClave}
            className="absolute inset-y-0 right-0 px-3 text-sm font-medium text-rey-700"
          >
            {verClave ? "Ocultar" : "Mostrar"}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-lg bg-verde-700 px-4 py-3 text-base font-semibold text-white transition hover:bg-verde-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {enviando ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
