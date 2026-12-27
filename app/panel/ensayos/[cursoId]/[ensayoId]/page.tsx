import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import FormularioEnsayo from "@/components/ensayos/FormularioEnsayo";

export default async function CorregirEnsayo({
  params,
}: {
  params: Promise<{ cursoId: string; ensayoId: string }>;
}) {
  await requerirRol(esEquipo);
  const { cursoId, ensayoId } = await params;

  const ensayo = await db.ensayo.findUnique({
    where: { id: ensayoId },
    include: {
      curso: true,
      conteos: true,
    },
  });
  if (!ensayo || ensayo.cursoId !== cursoId) notFound();

  const inscripciones = await db.inscripcion.findMany({
    where: { cursoId, hasta: null, alumno: { rol: "alumno", activo: true } },
    include: { alumno: { select: { id: true, nombreCompleto: true } } },
    orderBy: { alumno: { nombreCompleto: "asc" } },
  });

  const conteoPorAlumno = new Map(ensayo.conteos.map((conteo) => [conteo.alumnoId, conteo]));
  const alumnosActuales = new Set(inscripciones.map((inscripcion) => inscripcion.alumnoId));
  const alumnosFuera = ensayo.conteos
    .filter((conteo) => !alumnosActuales.has(conteo.alumnoId))
    .map((conteo) => conteo.alumnoId);

  const alumnosSalidos =
    alumnosFuera.length === 0
      ? []
      : await db.usuario.findMany({
          where: { id: { in: alumnosFuera } },
          select: { id: true, nombreCompleto: true },
          orderBy: { nombreCompleto: "asc" },
        });

  const alumnos = [
    ...inscripciones.map(({ alumno }) => {
      const conteo = conteoPorAlumno.get(alumno.id);
      return {
        id: alumno.id,
        nombreCompleto: alumno.nombreCompleto,
        buenas: conteo?.buenas,
        malas: conteo?.malas,
        omitidas: conteo?.omitidas,
      };
    }),
    ...alumnosSalidos.map((alumno) => {
      const conteo = conteoPorAlumno.get(alumno.id);
      return {
        id: alumno.id,
        nombreCompleto: `${alumno.nombreCompleto} (ya no está en el curso)`,
        buenas: conteo?.buenas,
        malas: conteo?.malas,
        omitidas: conteo?.omitidas,
      };
    }),
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link href={`/panel/ensayos/${cursoId}`} className="text-sm font-semibold text-rey-800">
        Volver al curso
      </Link>
      <h1 className="mt-3 text-2xl font-bold text-rey-800">Corregir ensayo</h1>
      <p className="mt-1 text-slate-600">
        {ensayo.curso.prueba} · {ensayo.curso.codigo}. Puedes cambiar los conteos o vaciar la fila de quien no rindió.
      </p>
      <div className="mt-6">
        <FormularioEnsayo cursoId={cursoId} ensayoId={ensayo.id} nombreInicial={ensayo.nombre} totalInicial={ensayo.totalPreguntas} alumnos={alumnos} />
      </div>
    </main>
  );
}
