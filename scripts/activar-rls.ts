import { PrismaClient } from "@prisma/client";

const TABLAS = [
  "usuarios",
  "sesiones_login",
  "intentos_login",
  "cursos",
  "bloques",
  "inscripciones",
  "resultados",
  "guias",
  "preguntas",
  "alternativas",
  "guia_cursos",
  "intentos_guia",
  "respuestas_guia",
  "ensayos",
  "conteos_ensayo",
];

async function main() {
  process.loadEnvFile(".env");
  const db = new PrismaClient({
    datasources: { db: { url: process.env.DIRECT_URL || process.env.DATABASE_URL } },
  });
  try {
    for (const tabla of TABLAS) {
      await db.$executeRawUnsafe(`ALTER TABLE "${tabla}" ENABLE ROW LEVEL SECURITY`);
    }
    console.log("Las tablas quedaron cerradas para la API pública de Supabase.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
