import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { parsearRut } from "../lib/auth/credenciales";
import { cifrarClave } from "../lib/auth/password";
import { importarAlumnos, imprimirResumen, leerPlanilla } from "../lib/importar/alumnos";

const EQUIPO = [
  { nombre: "Carolina Muñoz Soto", rut: "15.111.222-3", rol: "profesor", variableClave: "CLAVE_PROFESORA" },
  { nombre: "Diego Rojas Pérez", rut: "16.222.333-4", rol: "admin", variableClave: "CLAVE_ADMIN_1" },
  { nombre: "Valentina Silva Díaz", rut: "17.333.444-5", rol: "admin", variableClave: "CLAVE_ADMIN_2" },
] as const;

const PLANILLA_EJEMPLO = "datos/alumnos-ejemplo.csv";

async function main() {
  process.loadEnvFile(".env");
  const db = new PrismaClient();

  try {
    for (const persona of EQUIPO) {
      const clave = process.env[persona.variableClave];
      if (!clave) throw new Error(`Falta ${persona.variableClave} en el archivo .env`);
      const rut = parsearRut(persona.rut);
      if (!rut) throw new Error(`RUT inválido para ${persona.nombre}: ${persona.rut}`);

      const datos = {
        rutDv: rut.dv,
        nombreCompleto: persona.nombre,
        rol: persona.rol,
        claveHash: await cifrarClave(clave),
      };
      await db.usuario.upsert({
        where: { rutCuerpo: rut.cuerpo },
        update: datos,
        create: { rutCuerpo: rut.cuerpo, ...datos },
      });
      console.log(`Cuenta del equipo lista: ${persona.nombre} (${rut.cuerpo})`);
    }

    const { filas, errores } = leerPlanilla(readFileSync(PLANILLA_EJEMPLO, "utf8"));
    if (errores.length) throw new Error(`Errores en ${PLANILLA_EJEMPLO}:\n${errores.join("\n")}`);
    imprimirResumen(await importarAlumnos(db, filas));
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
