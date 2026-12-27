import Link from "next/link";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import FormularioGuia from "@/components/guias/FormularioGuia";
import { almacenConfigurado } from "@/lib/guias/almacen";

export default async function NuevaGuia() {
  await requerirRol(esEquipo);
  const cursos = await db.curso.findMany({
    orderBy: [{ prueba: "asc" }, { codigo: "asc" }],
    select: { id: true, codigo: true, prueba: true },
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/panel/guias" className="text-sm font-semibold text-rey-800">
        Volver a guías
      </Link>
      <h1 className="mt-3 text-2xl font-bold text-rey-800">Crear guía</h1>
      <p className="mt-1 text-slate-600">
        Elige el temario, arma las preguntas y marca los cursos. Puedes guardar un borrador y seguir después.
      </p>
      <div className="mt-6">
        <FormularioGuia cursos={cursos} imagenesDisponibles={almacenConfigurado()} />
      </div>
    </main>
  );
}
