"use client";

import { useEffect, useState } from "react";
import LoginForm from "@/components/auth/LoginForm";

export default function LoginModal() {
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", alPresionar);
    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", alPresionar);
    };
  }, [abierto]);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-rey-700 shadow-sm transition hover:bg-rey-50"
      >
        Iniciar sesión
      </button>

      {abierto && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-rey-900/60 p-4 sm:items-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setAbierto(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-login"
            className="w-full max-w-sm rounded-2xl bg-white p-6 text-slate-900 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <h2 id="titulo-login" className="text-xl font-bold text-rey-800">
                Iniciar sesión
              </h2>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar"
                className="-mr-2 -mt-1 rounded-md px-2 py-1 text-2xl leading-none text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>
            </div>
            <LoginForm autoFocus />
          </div>
        </div>
      )}
    </>
  );
}
