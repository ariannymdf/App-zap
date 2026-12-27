import { PrismaClient } from "@prisma/client";
import { cargarLibro, leerLibro, rutProfesoraDesdeEnv } from "../lib/importar/excel";

async function main() {
  process.loadEnvFile(".env");
  const ruta = process.argv[2] ?? "base de datos.xlsx";
  const { cursos, alumnos, equipo, errores, avisos } = await leerLibro(ruta);

  if (errores.length) {
    console.error("No se cargó nada. Corrige el Excel:");
    for (const error of errores) console.error(`  - ${error}`);
    process.exit(1);
  }
  for (const aviso of avisos) console.warn(`Aviso: ${aviso}`);

  const rutProfesora = rutProfesoraDesdeEnv(process.env.RUT_PROFESORA);
  if (process.env.RUT_PROFESORA?.trim() && !rutProfesora) {
    console.error("RUT_PROFESORA no tiene un formato de RUT válido.");
    process.exit(1);
  }

  const db = new PrismaClient({
    datasources: { db: { url: process.env.DIRECT_URL || process.env.DATABASE_URL } },
  });
  try {
    const resumen = await cargarLibro(db, { cursos, alumnos, equipo }, rutProfesora);
    console.log(`Cursos: ${resumen.cursos}`);
    console.log(`Alumnos: ${resumen.alumnos}`);
    console.log(`Cuentas del equipo: ${resumen.equipo}`);
    console.log(`Inscripciones: ${resumen.inscripciones}`);
    console.log(`Puntajes del ensayo diagnóstico: ${resumen.resultados}`);
    if (!rutProfesora) {
      console.log("Ninguna cuenta quedó como profesora: falta RUT_PROFESORA en .env. Todas entran al mismo panel.");
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
