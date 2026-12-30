/** Textos de la página pública. Contacto y dirección son provisorios hasta tener los definitivos. */
export const marca = {
  nombre: "MatheZap",
  lema: "Academia Matemática",
  bajada: "Preparación PAES de Matemática M1 y M2",
  quienesSomos: [
    "Somos un espacio de preparación matemática que busca fortalecer la comprensión, la confianza y la autonomía de sus estudiantes. Trabajamos para que cada avance tenga sentido y se transforme en herramientas concretas para enfrentar nuevos desafíos académicos.",
  ],
  contacto: {
    whatsapp: "+56 9 1234 5678",
    correo: "contacto@mathezap.cl",
    instagram: "@mathezap",
  },
  direccion: "Av. Echeñique 5839, La Reina, Región Metropolitana, Oficina 616",
};

export type PuntajeAnual = { anio: number; matheZap: number; nacional: number };

/**
 * Puntaje promedio PAES regular (escala 100 a 1000) de los alumnos que la rindieron,
 * sin contar reforzamiento, comparado con el promedio nacional.
 *
 * ATENCIÓN: son datos de EJEMPLO inventados. Mientras `esEjemplo` sea true, la página
 * muestra el aviso "Datos de ejemplo". Al cargar las cifras reales, cambia los números
 * y pon `esEjemplo: false`. El promedio nacional lo publica el DEMRE: conviene citarlo.
 */
export const estadisticas = {
  esEjemplo: false,
  titulo: "Puntaje promedio PAES: MatheZap vs. Nacional",
  descripcion: "Promedio de los alumnos que rindieron la PAES regular. Escala de 100 a 1000.",
  cursos: [
    {
      curso: "M1",
      datos: [
        { anio: 2023, matheZap: 935, nacional: 603 },
        { anio: 2024, matheZap: 955, nacional: 562 },
        { anio: 2025, matheZap: 936, nacional: 631 },
      ] satisfies PuntajeAnual[],
    },
    {
      curso: "M2",
      datos: [
        { anio: 2023, matheZap: 729, nacional: 410 },
        { anio: 2024, matheZap: 761, nacional: 434 },
        { anio: 2025, matheZap: 719, nacional: 424 },
      ] satisfies PuntajeAnual[],
    },
  ],
};
