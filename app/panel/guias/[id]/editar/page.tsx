import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import FormularioGuia from "@/components/guias/FormularioGuia";
import { almacenConfigurado } from "@/lib/guias/almacen";

export default async function EditarBorrador({ params }: { params: Promise<{ id: string }> }) {
  await requerirRol(esEquipo);
  const { id } = await params;

  const guia = await db.guia.findUnique({
    where: { id },
    include: {
      cursos: { select: { cursoId: true } },
      preguntas: {
        orderBy: { orden: "asc" },
        include: { alternativas: { orderBy: { orden: "asc" } } },
      },
    },
  });
  if (!guia) notFound();
  if (guia.publicada) redirect(`/panel/guias/${guia.id}`);

  const cursos = await db.curso.findMany({
    orderBy: [{ prueba: "asc" }, { codigo: "asc" }],
    select: { id: true, codigo: true, prueba: true },
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/panel/guias" className="text-sm font-semibold text-rey-800">
        Volver a guías
      </Link>
      <h1 className="mt-3 text-2xl font-bold text-rey-800">Continuar guía</h1>
      <p className="mt-1 text-slate-600">Sigue llenando el borrador y publícalo cuando esté listo.</p>
      <div className="mt-6">
        <FormularioGuia
          cursos={cursos}
          imagenesDisponibles={almacenConfigurado()}
          inicial={{
            id: guia.id,
            nombre: guia.nombre,
            prueba: guia.prueba,
            eje: guia.eje,
            subtema: guia.subtema,
            cursoIds: guia.cursos.map((curso) => curso.cursoId),
            preguntas: guia.preguntas.map((pregunta) => {
              const alternativas = pregunta.alternativas.map((alternativa) => alternativa.texto);
              const correcta = pregunta.alternativas.findIndex((alternativa) => alternativa.esCorrecta);
              return {
                id: pregunta.id,
                texto: pregunta.texto ?? "",
                imagenUrl: pregunta.imagenRuta ? `/api/guias/imagenes/${pregunta.id}` : "",
                alternativas,
                correcta: correcta >= 0 ? correcta : null,
                terminadas: alternativas.length >= 2 && alternativas.every((texto) => texto.trim()),
              };
            }),
          }}
        />
      </div>
    </main>
  );
}
