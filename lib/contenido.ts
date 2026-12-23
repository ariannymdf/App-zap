/** Textos de la página pública. Contacto y dirección son provisorios hasta tener los definitivos. */
export const marca = {
  nombre: "MatheZap",
  lema: "Preparación PAES de Matemática M1 y M2",
  quienesSomos: [
    "MatheZap es un espacio de preparación PAES de Matemática M1 y M2, con grupos reducidos de máximo 17 alumnos.",
  ],
  contacto: {
    whatsapp: "+56 9 1234 5678",
    correo: "contacto@mathezap.cl",
    instagram: "@mathezap",
  },
  direccion: "Av. Irarrázaval 5000, Ñuñoa, Santiago",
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
  esEjemplo: true,
  titulo: "Puntaje promedio PAES: MatheZap vs. Nacional",
  descripcion: "Promedio de los alumnos que rindieron la PAES regular. Escala de 100 a 1000.",
  cursos: [
    {
      curso: "M1",
      datos: [
        { anio: 2023, matheZap: 668, nacional: 498 },
        { anio: 2024, matheZap: 694, nacional: 503 },
        { anio: 2025, matheZap: 721, nacional: 507 },
      ] satisfies PuntajeAnual[],
    },
    {
      curso: "M2",
      datos: [
        { anio: 2023, matheZap: 701, nacional: 592 },
        { anio: 2024, matheZap: 718, nacional: 596 },
        { anio: 2025, matheZap: 739, nacional: 601 },
      ] satisfies PuntajeAnual[],
    },
  ],
};
