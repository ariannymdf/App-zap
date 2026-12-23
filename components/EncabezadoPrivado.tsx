import Link from "next/link";
import BotonCerrarSesion from "@/components/BotonCerrarSesion";
import Logo from "@/components/Logo";
import { etiquetaRol } from "@/lib/auth/roles";
import type { UsuarioSesion } from "@/lib/auth/session";

export default function EncabezadoPrivado({ usuario }: { usuario: UsuarioSesion }) {
  return (
    <header>
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-2">
          <Link href="/" aria-label="Ir al inicio">
            <Logo prioridad />
          </Link>
          <BotonCerrarSesion />
        </div>
      </div>
      <div className="bg-rey-700 text-white">
        <div className="mx-auto max-w-5xl px-4 py-6">
          <p className="text-2xl font-bold">{usuario.nombreCompleto}</p>
          <p className="mt-1 text-sm font-semibold uppercase tracking-wide text-lima">{etiquetaRol(usuario.rol)}</p>
        </div>
      </div>
    </header>
  );
}
