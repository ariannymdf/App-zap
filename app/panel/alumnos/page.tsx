import Link from "next/link";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import ListaAlumnos from "@/components/alumnos/ListaAlumnos";

export default async function AlumnosPanel({ searchParams }: { searchParams: Promise<{ inscrito?: string }> }) {
  await requerirRol(esEquipo);
  const { inscrito } = await searchParams;

  const alumnos = await db.usuario.findMany({
    where: { rol: "alumno" },
    orderBy: { nombreCompleto: "asc" },
    select: {
      id: true,
      nombreCompleto: true,
      rutCuerpo: true,
      rutDv: true,
      inscripciones: {
        where: { hasta: null },
        select: { curso: { select: { id: true, codigo: true, prueba: true } } },
        orderBy: { curso: { prueba: "asc" } },
      },
    },
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-rey-800">Alumnos</h1>
          <p className="mt-1 text-slate-600">Inscribe alumnos en los cursos con cupos o elimínalos de MatheZap.</p>
        </div>
        <Link
          href="/panel/alumnos/nuevo"
          className="rounded-lg bg-rey-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rey-800"
        >
          Agregar alumno
        </Link>
      </div>
      {inscrito === "1" && (
        <p role="status" className="mt-5 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-verde-800">
          El alumno quedó inscrito.
        </p>
      )}
      <ListaAlumnos
        alumnos={alumnos.map((alumno) => ({
          id: alumno.id,
          nombreCompleto: alumno.nombreCompleto,
          rut: `${Number(alumno.rutCuerpo).toLocaleString("es-CL")}-${alumno.rutDv}`,
          cursos: alumno.inscripciones.map(({ curso }) => curso),
        }))}
      />
    </main>
  );
}
