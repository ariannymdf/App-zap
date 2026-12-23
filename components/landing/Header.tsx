import Link from "next/link";
import BotonCerrarSesion from "@/components/BotonCerrarSesion";
import LoginModal from "@/components/auth/LoginModal";
import { preu } from "@/lib/contenido";
import { inicioPorRol } from "@/lib/auth/roles";
import { obtenerUsuarioActual } from "@/lib/auth/session";

const SECCIONES = [
  { href: "#quienes-somos", texto: "Quiénes somos" },
  { href: "#contacto", texto: "Contacto" },
  { href: "#direccion", texto: "Dirección" },
];

export default async function Header() {
  const usuario = await obtenerUsuarioActual();

  return (
    <header className="sticky top-0 z-40 bg-rey-700 text-white shadow-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight">
          {preu.nombre}
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-rey-100 md:flex">
          {SECCIONES.map((s) => (
            <a key={s.href} href={s.href} className="hover:text-white">
              {s.texto}
            </a>
          ))}
        </nav>

        {usuario ? (
          <div className="flex items-center gap-2">
            <Link
              href={inicioPorRol(usuario.rol)}
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-rey-700 shadow-sm transition hover:bg-rey-50"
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
