import { formatoPorcentaje } from "@/lib/ensayos/logro";

export default function AnilloLogro({
  porcentaje,
  etiqueta,
  tono = "claro",
}: {
  porcentaje: number | null;
  etiqueta: string;
  tono?: "claro" | "oscuro";
}) {
  const radio = 52;
  const circunferencia = 2 * Math.PI * radio;
  const avance = porcentaje === null ? 0 : Math.max(0, Math.min(100, porcentaje));
  const desplazamiento = circunferencia - (avance / 100) * circunferencia;
  const pista = tono === "oscuro" ? "rgba(255,255,255,0.18)" : "#e2e8f0";
  const trazo = tono === "oscuro" ? "#afee21" : "#14532d";
  const texto = tono === "oscuro" ? "text-white" : "text-slate-900";
  const suave = tono === "oscuro" ? "text-white/70" : "text-slate-500";

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-36 w-36">
        <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="64" cy="64" r={radio} fill="none" stroke={pista} strokeWidth="12" />
          <circle
            cx="64"
            cy="64"
            r={radio}
            fill="none"
            stroke={trazo}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circunferencia}
            strokeDashoffset={desplazamiento}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className={`text-2xl font-bold ${texto}`}>{porcentaje === null ? "—" : formatoPorcentaje(porcentaje)}</p>
        </div>
      </div>
      <p className={`mt-1 text-center text-xs font-semibold ${suave}`}>{etiqueta}</p>
    </div>
  );
}
