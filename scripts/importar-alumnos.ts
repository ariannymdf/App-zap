import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { importarAlumnos, imprimirResumen, leerPlanilla } from "../lib/importar/alumnos";

async function main() {
  process.loadEnvFile(".env");
  const ruta = process.argv[2] ?? "datos/alumnos-ejemplo.csv";
  const { filas, errores } = leerPlanilla(readFileSync(ruta, "utf8"));

  if (errores.length) {
    console.error(`No se importó nada. Corrige la planilla ${ruta}:`);
    for (const e of errores) console.error(`  - ${e}`);
    process.exit(1);
  }

  const db = new PrismaClient();
  try {
    imprimirResumen(await importarAlumnos(db, filas));
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
