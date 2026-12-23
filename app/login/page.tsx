import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/auth/LoginForm";
import { preu } from "@/lib/contenido";
import { inicioPorRol } from "@/lib/auth/roles";
import { obtenerUsuarioActual } from "@/lib/auth/session";

export default async function PaginaLogin() {
  const usuario = await obtenerUsuarioActual();
  if (usuario) redirect(inicioPorRol(usuario.rol));

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-rey-700 px-4 py-10">
      <Link href="/" className="mb-6 text-2xl font-bold text-white">
        {preu.nombre}
      </Link>
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h1 className="mb-5 text-xl font-bold text-rey-800">Iniciar sesión</h1>
        <LoginForm autoFocus />
      </div>
    </main>
  );
}
