"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavPanel() {
  const pathname = usePathname();
  const fija = pathname === "/panel";

  return (
    <nav
      className={`bg-rey-700 text-white shadow-sm ${fija ? "sticky top-[66px] z-30" : ""}`}
      aria-label="Acceso rápido"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap gap-2 px-4 py-3">
        <Link href="/panel" className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold hover:bg-white/20">
          Cursos
        </Link>
        <Link href="/panel/alumnos" className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold hover:bg-white/20">
          Alumnos
        </Link>
        <Link href="/panel/guias" className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold hover:bg-white/20">
          Guías
        </Link>
        <Link href="/panel/ensayos" className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold hover:bg-white/20">
          Ensayos
        </Link>
      </div>
    </nav>
  );
}
