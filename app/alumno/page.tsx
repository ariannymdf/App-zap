import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esAlumno } from "@/lib/auth/roles";
import { nombreDia, nombreTipo } from "@/lib/horario";

const INDICE = [
  { id: "horario", titulo: "Horario" },
  { id: "resultados", titulo: "Resultados" },
  { id: "materiales", titulo: "Materiales" },
];

export default async function InicioAlumno() {
  const usuario = await requerirRol(esAlumno);
  const inscripciones = await db.inscripcion.findMany({
    where: { alumnoId: usuario.id, hasta: null },
    include: { grupo: true },
    orderBy: [{ grupo: { diaSemana: "asc" } }, { grupo: { horaInicio: "asc" } }],
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <nav aria-label="Índice" className="flex gap-2 overflow-x-auto pb-2">
        {INDICE.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="whitespace-nowrap rounded-full bg-rey-50 px-4 py-2 text-sm font-medium text-rey-800 ring-1 ring-rey-100 hover:bg-rey-100"
          >
            {s.titulo}
          </a>
        ))}
      </nav>

      <section id="horario" className="scroll-mt-6 py-8">
        <h2 className="text-2xl font-bold text-rey-800">Horario</h2>
        {inscripciones.length === 0 ? (
          <p className="mt-3 text-slate-600">Todavía no tienes clases asignadas.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {inscripciones.map(({ id, grupo }) => (
              <li key={id} className="flex items-center gap-4 py-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-rey-700 text-sm font-bold text-white">
                  {grupo.tipo === "REFORZAMIENTO" ? "REF" : grupo.tipo}
                </span>
                <div>
                  <p className="font-semibold">{nombreTipo(grupo.tipo)}</p>
                  <p className="text-slate-600">
                    {nombreDia(grupo.diaSemana)} · {grupo.horaInicio} - {grupo.horaFin}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="resultados" className="scroll-mt-6 border-t border-slate-200 py-8">
        <h2 className="text-2xl font-bold text-rey-800">Resultados</h2>
        <p className="mt-3 text-slate-600">Aquí vas a ver tus resultados de cada ensayo.</p>
      </section>

      <section id="materiales" className="scroll-mt-6 border-t border-slate-200 py-8">
        <h2 className="text-2xl font-bold text-rey-800">Materiales</h2>
        <p className="mt-3 text-slate-600">Aquí vas a encontrar las guías que sube la profesora.</p>
      </section>
    </main>
  );
}
