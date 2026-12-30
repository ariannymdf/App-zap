import Link from "next/link";
import BotonCerrarSesion from "@/components/BotonCerrarSesion";
import Logo from "@/components/Logo";
import LoginModal from "@/components/auth/LoginModal";
import { inicioPorRol } from "@/lib/auth/roles";
import { obtenerUsuarioActual } from "@/lib/auth/session";

const SECCIONES = [
  { href: "#quienes-somos", texto: "Conócenos" },
  { href: "#contacto", texto: "Contacto" },
  { href: "#direccion", texto: "Dirección" },
];

export default async function Header() {
  const usuario = await obtenerUsuarioActual();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-2">
        <Link href="/" aria-label="Ir al inicio">
          <Logo prioridad />
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          {SECCIONES.map((s) => (
            <a key={s.href} href={s.href} className="transition-colors duration-500 hover:text-rey-700">
              {s.texto}
            </a>
          ))}
        </nav>

        {usuario ? (
          <div className="flex items-center gap-2">
            <Link
              href={inicioPorRol(usuario.rol)}
              className="rounded-lg bg-rey-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rey-800"
            >
              Mi espacio
            </Link>
            <BotonCerrarSesion />
          </div>
        ) : (
          <LoginModal />
        )}
      </div>
    </header>
  );
}
