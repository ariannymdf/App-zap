import Link from "next/link";
import BotonCerrarSesion from "@/components/BotonCerrarSesion";
import { preu } from "@/lib/contenido";
import { etiquetaRol } from "@/lib/auth/roles";
import type { UsuarioSesion } from "@/lib/auth/session";

export default function EncabezadoPrivado({ usuario }: { usuario: UsuarioSesion }) {
  return (
    <header className="bg-rey-700 text-white shadow-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight">
          {preu.nombre}
        </Link>
        <BotonCerrarSesion />
      </div>
      <div className="mx-auto max-w-5xl px-4 pb-6 pt-2">
        <p className="text-2xl font-bold">{usuario.nombreCompleto}</p>
        <p className="text-sm uppercase tracking-wide text-rey-100">{etiquetaRol(usuario.rol)}</p>
      </div>
    </header>
  );
}
