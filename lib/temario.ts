export const EJES = [
  "Números",
  "Álgebra y funciones",
  "Geometría",
  "Probabilidad y estadística",
] as const;

export type Eje = (typeof EJES)[number];
export type PruebaGuia = "M1" | "M2";

type Unidad = { eje: Eje; nombre: string };

/** Unidades del temario DEMRE PAES Regular, admisión 2027. */
const UNIDADES_M1: Unidad[] = [
  { eje: "Números", nombre: "Conjunto de los números enteros y racionales" },
  { eje: "Números", nombre: "Porcentaje" },
  { eje: "Números", nombre: "Potencias y raíces enésimas" },
  { eje: "Álgebra y funciones", nombre: "Expresiones algebraicas" },
  { eje: "Álgebra y funciones", nombre: "Proporcionalidad" },
  { eje: "Álgebra y funciones", nombre: "Ecuaciones e inecuaciones de primer grado" },
  { eje: "Álgebra y funciones", nombre: "Sistemas de ecuaciones lineales (2x2)" },
  { eje: "Álgebra y funciones", nombre: "Función lineal y afín" },
  { eje: "Álgebra y funciones", nombre: "Función cuadrática" },
  { eje: "Geometría", nombre: "Figuras geométricas" },
  { eje: "Geometría", nombre: "Cuerpos geométricos" },
  { eje: "Geometría", nombre: "Transformaciones isométricas" },
  { eje: "Geometría", nombre: "Semejanza y proporcionalidad de figuras" },
  { eje: "Probabilidad y estadística", nombre: "Representación de datos a través de tablas y gráficos" },
  { eje: "Probabilidad y estadística", nombre: "Medidas de posición" },
  { eje: "Probabilidad y estadística", nombre: "Reglas de las probabilidades" },
];

/** M2 puede evaluar todo M1, más estas unidades. */
const UNIDADES_SOLO_M2: Unidad[] = [
  { eje: "Números", nombre: "Conjunto de los números reales" },
  { eje: "Números", nombre: "Matemática financiera" },
  { eje: "Números", nombre: "Logaritmos" },
  { eje: "Álgebra y funciones", nombre: "Sistemas de ecuaciones lineales (2x2), casos de solución" },
  { eje: "Álgebra y funciones", nombre: "Función potencia, exponencial y logarítmica" },
  { eje: "Álgebra y funciones", nombre: "Funciones trigonométricas" },
  { eje: "Geometría", nombre: "Homotecia de figuras planas" },
  { eje: "Geometría", nombre: "Razones trigonométricas en triángulos rectángulos" },
  { eje: "Geometría", nombre: "Relaciones métricas en la circunferencia" },
  { eje: "Geometría", nombre: "Esferas, superficie y volumen" },
  { eje: "Geometría", nombre: "Rectas en el plano" },
  { eje: "Probabilidad y estadística", nombre: "Medidas de dispersión" },
  { eje: "Probabilidad y estadística", nombre: "Probabilidad condicional" },
  { eje: "Probabilidad y estadística", nombre: "Permutación y combinatoria" },
  { eje: "Probabilidad y estadística", nombre: "Modelos probabilísticos" },
];

export function esPruebaGuia(valor: string): valor is PruebaGuia {
  return valor === "M1" || valor === "M2";
}

export function esEje(valor: string): valor is Eje {
  return (EJES as readonly string[]).includes(valor);
}

export function unidadesDe(prueba: PruebaGuia, eje?: Eje): string[] {
  const base = prueba === "M2" ? [...UNIDADES_M1, ...UNIDADES_SOLO_M2] : UNIDADES_M1;
  return base.filter((unidad) => !eje || unidad.eje === eje).map((unidad) => unidad.nombre);
}

export function subtemaValido(prueba: PruebaGuia, eje: string, subtema: string): boolean {
  if (!esEje(eje)) return false;
  return unidadesDe(prueba, eje).includes(subtema);
}

export const TEMARIO_CLIENTE = {
  M1: Object.fromEntries(EJES.map((eje) => [eje, unidadesDe("M1", eje)])) as Record<Eje, string[]>,
  M2: Object.fromEntries(EJES.map((eje) => [eje, unidadesDe("M2", eje)])) as Record<Eje, string[]>,
};
