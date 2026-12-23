import { db } from "@/lib/db";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";
import { nombreDia, nombreTipo } from "@/lib/horario";

export default async function InicioPanel() {
  await requerirRol(esEquipo);

  const [totalAlumnos, grupos] = await Promise.all([
    db.usuario.count({ where: { rol: "alumno", activo: true } }),
    db.grupo.findMany({
      orderBy: [{ diaSemana: "asc" }, { horaInicio: "asc" }],
      include: { _count: { select: { inscripciones: { where: { hasta: null } } } } },
    }),
  ]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-rey-50 p-5 ring-1 ring-rey-100">
          <p className="text-sm text-rey-800">Alumnos activos</p>
          <p className="mt-1 text-3xl font-bold text-rey-800">{totalAlumnos}</p>
        </div>
        <div className="rounded-xl bg-rey-50 p-5 ring-1 ring-rey-100">
          <p className="text-sm text-rey-800">Grupos</p>
          <p className="mt-1 text-3xl font-bold text-rey-800">{grupos.length}</p>
        </div>
      </div>

      <section className="py-8">
        <h2 className="text-2xl font-bold text-rey-800">Grupos de la semana</h2>
        {grupos.length === 0 ? (
          <p className="mt-3 text-slate-600">Todavía no hay grupos cargados.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {grupos.map((g) => (
              <li key={g.id} className="flex items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-semibold">{nombreTipo(g.tipo)}</p>
                  <p className="text-slate-600">
                    {nombreDia(g.diaSemana)} · {g.horaInicio} - {g.horaFin}
                  </p>
                </div>
                <span className="text-sm font-medium text-slate-700">
                  {g._count.inscripciones} / {g.cupo} alumnos
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
