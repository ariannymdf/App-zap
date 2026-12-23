import Image from "next/image";
import lobo from "@/public/marca/lobo.png";
import nombre from "@/public/marca/mathezap.png";
import { marca } from "@/lib/contenido";

/** Alturas en px de la versión más grande que se muestra; sirven para pedir la imagen al tamaño justo. */
const TAMANOS = {
  sm: { lobo: 44, nombre: 28, claseLobo: "h-11", claseNombre: "h-7", separacion: "gap-2" },
  lg: { lobo: 176, nombre: 72, claseLobo: "h-28 sm:h-44", claseNombre: "h-12 sm:h-[72px]", separacion: "gap-4 sm:gap-6" },
} as const;

function ancho(imagen: { width: number; height: number }, alto: number): number {
  return Math.round((imagen.width * alto) / imagen.height);
}

export default function Logo({ tamano = "sm", prioridad = false }: { tamano?: keyof typeof TAMANOS; prioridad?: boolean }) {
  const t = TAMANOS[tamano];

  return (
    <span className={`inline-flex items-center ${t.separacion}`}>
      <Image
        src={lobo}
        alt=""
        width={ancho(lobo, t.lobo)}
        height={t.lobo}
        priority={prioridad}
        className={`${t.claseLobo} w-auto`}
      />
      <Image
        src={nombre}
        alt={marca.nombre}
        width={ancho(nombre, t.nombre)}
        height={t.nombre}
        priority={prioridad}
        className={`${t.claseNombre} w-auto`}
      />
    </span>
  );
}
