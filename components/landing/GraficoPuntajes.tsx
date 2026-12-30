import { estadisticas, marca, type PuntajeAnual } from "@/lib/contenido";

const ESCALA_MAX = 1000;
const MARCAS_EJE = [0, 250, 500, 750, 1000];

function Barra({ valor, clase }: { valor: number; clase: string }) {
  return (
    <div className="flex h-full w-9 flex-col items-center justify-end sm:w-12">
      <span className="mb-1 text-xs font-semibold text-slate-700">{valor}</span>
      <div
        className={`barra-puntaje w-full rounded-t-md ${clase}`}
        style={{ height: `${(valor / ESCALA_MAX) * 100}%` }}
      />
    </div>
  );
}

function GraficoCurso({ curso, datos }: { curso: string; datos: PuntajeAnual[] }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-rey-100 sm:p-5">
      <h3 className="text-lg font-bold text-rey-800">{curso}</h3>

      <div aria-hidden="true" className="relative ml-9 mt-4">
        <div className="absolute inset-x-0 top-0 h-56">
          {MARCAS_EJE.map((valorEje) => (
            <div
              key={valorEje}
              className={`absolute inset-x-0 border-t ${valorEje === 0 ? "border-slate-400" : "border-dashed border-slate-200"}`}
              style={{ bottom: `${(valorEje / ESCALA_MAX) * 100}%` }}
            >
              <span className="absolute -left-9 w-8 -translate-y-1/2 text-right text-[11px] text-slate-500">{valorEje}</span>
            </div>
          ))}
        </div>

        <div className="relative flex justify-around">
          {datos.map(({ anio, matheZap, nacional }) => (
            <div key={anio} className="flex flex-col items-center">
              <div className="flex h-56 items-end gap-1.5">
                <Barra valor={matheZap} clase="bg-rey-700" />
                <Barra valor={nacional} clase="bg-slate-400" />
              </div>
              <span className="mt-2 text-sm font-semibold text-slate-800">{anio}</span>
              <span className="mt-1 whitespace-nowrap rounded-full bg-lima px-2 py-0.5 text-[11px] font-bold text-marino">
                +{matheZap - nacional} pts
              </span>
            </div>
          ))}
        </div>
      </div>

      <table className="sr-only">
        <caption>{`Puntaje promedio PAES ${curso}`}</caption>
        <thead>
          <tr>
            <th scope="col">Año</th>
            <th scope="col">{marca.nombre}</th>
            <th scope="col">Nacional</th>
            <th scope="col">Diferencia</th>
          </tr>
        </thead>
        <tbody>
          {datos.map(({ anio, matheZap, nacional }) => (
            <tr key={anio}>
              <th scope="row">{anio}</th>
              <td>{matheZap}</td>
              <td>{nacional}</td>
              <td>{matheZap - nacional}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function GraficoPuntajes() {
  return (
    <figure className="revelar mt-10">
      <figcaption>
        <h3 className="text-xl font-bold text-rey-800">{estadisticas.titulo}</h3>
        <p className="mt-1 text-sm text-slate-600">{estadisticas.descripcion}</p>
      </figcaption>

      <ul aria-hidden="true" className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-700">
        <li className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-rey-700" />
          {marca.nombre}
        </li>
        <li className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-slate-400" />
          Nacional
        </li>
        <li className="flex items-center gap-2">
          <span className="rounded-full bg-lima px-2 py-0.5 text-[11px] font-bold text-marino">+ pts</span>
          Ventaja sobre el promedio nacional
        </li>
      </ul>

      {estadisticas.esEjemplo && (
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 ring-1 ring-amber-200">
          Datos de ejemplo. Se reemplazan por los resultados reales.
        </p>
      )}

      <div className="mt-5 grid gap-6 md:grid-cols-2">
        {estadisticas.cursos.map(({ curso, datos }) => (
          <GraficoCurso key={curso} curso={curso} datos={datos} />
        ))}
      </div>
    </figure>
  );
}
