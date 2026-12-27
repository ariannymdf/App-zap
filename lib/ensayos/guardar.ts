import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

function errorDeGuardado(error: unknown): Error {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return new Error("Ya existe un ensayo con ese nombre en este curso.");
  }
  return new Error("No se pudo guardar el ensayo.");
}

export type FilaConteo = {
  alumnoId: string;
  buenas: number | null;
  malas: number | null;
  omitidas: number | null;
};

const MAX_NOMBRE = 120;
const MAX_CONTEO = 999;

function enteroLibre(valor: unknown): number | null | "invalido" {
  if (valor === null || valor === undefined || valor === "") return null;
  if (typeof valor === "number" && Number.isInteger(valor) && valor >= 0 && valor <= MAX_CONTEO) return valor;
  if (typeof valor === "string" && /^\d+$/.test(valor.trim())) {
    const numero = Number(valor.trim());
    if (numero <= MAX_CONTEO) return numero;
  }
  return "invalido";
}

export function leerNombre(valor: unknown): string {
  if (typeof valor !== "string") return "";
  return valor.replace(/\s+/g, " ").trim().slice(0, MAX_NOMBRE);
}

export function leerTotalPreguntas(valor: unknown): number {
  const numero =
    typeof valor === "number"
      ? valor
      : typeof valor === "string" && /^\d+$/.test(valor.trim())
        ? Number(valor.trim())
        : NaN;
  if (!Number.isInteger(numero) || numero < 1 || numero > MAX_CONTEO * 3) {
    throw new Error(`Escribe el total de preguntas del ensayo, entre 1 y ${MAX_CONTEO * 3}.`);
  }
  return numero;
}

async function validarSumas(filas: FilaConteo[], total: number) {
  const distintas = filasCompletas(filas).filter((fila) => fila.buenas + fila.malas + fila.omitidas !== total);
  if (distintas.length === 0) return;
  const alumnos = await db.usuario.findMany({
    where: { id: { in: distintas.map((fila) => fila.alumnoId) } },
    select: { id: true, nombreCompleto: true },
  });
  const nombres = new Map(alumnos.map((alumno) => [alumno.id, alumno.nombreCompleto]));
  const detalle = distintas
    .map((fila) => `${nombres.get(fila.alumnoId) ?? "Alumno"}: ${fila.buenas + fila.malas + fila.omitidas}`)
    .join("; ");
  throw new Error(`La suma de buenas, malas y omitidas no coincide con el total de ${total} preguntas. ${detalle}.`);
}

export function leerFilas(valor: unknown): FilaConteo[] {
  if (!Array.isArray(valor)) throw new Error("Faltan los conteos de los alumnos.");

  return valor.map((fila, indice) => {
    if (!fila || typeof fila !== "object") throw new Error(`La fila ${indice + 1} no es válida.`);
    const datos = fila as Record<string, unknown>;
    if (typeof datos.alumnoId !== "string" || !datos.alumnoId) {
      throw new Error(`La fila ${indice + 1} no tiene alumno.`);
    }

    const buenas = enteroLibre(datos.buenas);
    const malas = enteroLibre(datos.malas);
    const omitidas = enteroLibre(datos.omitidas);
    if (buenas === "invalido" || malas === "invalido" || omitidas === "invalido") {
      throw new Error("Buenas, malas y omitidas deben ser números enteros desde 0.");
    }

    const vacios = [buenas, malas, omitidas].filter((numero) => numero === null).length;
    if (vacios !== 0 && vacios !== 3) {
      throw new Error("Si un alumno rindió, completa buenas, malas y omitidas. Si no rindió, deja la fila vacía.");
    }

    return { alumnoId: datos.alumnoId, buenas, malas, omitidas };
  });
}

async function alumnosDelCurso(cursoId: string): Promise<Set<string>> {
  const inscripciones = await db.inscripcion.findMany({
    where: { cursoId, hasta: null, alumno: { rol: "alumno", activo: true } },
    select: { alumnoId: true },
  });
  return new Set(inscripciones.map((inscripcion) => inscripcion.alumnoId));
}

function filasCompletas(filas: FilaConteo[]) {
  return filas.filter(
    (fila): fila is { alumnoId: string; buenas: number; malas: number; omitidas: number } =>
      fila.buenas !== null && fila.malas !== null && fila.omitidas !== null,
  );
}

export async function crearEnsayo(
  cursoId: string,
  nombre: string,
  filas: FilaConteo[],
  totalPreguntas: number,
): Promise<string> {
  if (!nombre) throw new Error("Escribe el nombre del ensayo.");

  const curso = await db.curso.findUnique({ where: { id: cursoId }, select: { id: true } });
  if (!curso) throw new Error("El curso no existe.");

  const permitidos = await alumnosDelCurso(cursoId);
  if (permitidos.size === 0) throw new Error("Este curso no tiene alumnos.");

  const vistos = new Set<string>();
  for (const fila of filas) {
    if (!permitidos.has(fila.alumnoId)) throw new Error("Hay un alumno que no pertenece a este curso.");
    if (vistos.has(fila.alumnoId)) throw new Error("Hay un alumno repetido.");
    vistos.add(fila.alumnoId);
  }

  const completas = filasCompletas(filas);
  if (completas.length === 0) throw new Error("Anota los conteos de al menos un alumno.");
  await validarSumas(filas, totalPreguntas);

  try {
    const ensayo = await db.ensayo.create({
      data: {
        cursoId,
        nombre,
        totalPreguntas,
        conteos: {
          create: completas.map((fila) => ({
            alumnoId: fila.alumnoId,
            buenas: fila.buenas,
            malas: fila.malas,
            omitidas: fila.omitidas,
          })),
        },
      },
    });
    return ensayo.id;
  } catch (error) {
    throw errorDeGuardado(error);
  }
}

export async function corregirEnsayo(
  ensayoId: string,
  nombre: string,
  filas: FilaConteo[],
  totalPreguntas: number,
): Promise<void> {
  if (!nombre) throw new Error("Escribe el nombre del ensayo.");

  const ensayo = await db.ensayo.findUnique({
    where: { id: ensayoId },
    select: { id: true, cursoId: true },
  });
  if (!ensayo) throw new Error("El ensayo no existe.");

  const permitidos = await alumnosDelCurso(ensayo.cursoId);
  const existentes = await db.conteoEnsayo.findMany({
    where: { ensayoId },
    select: { alumnoId: true },
  });
  for (const conteo of existentes) permitidos.add(conteo.alumnoId);

  const vistos = new Set<string>();
  for (const fila of filas) {
    if (!permitidos.has(fila.alumnoId)) throw new Error("Hay un alumno que no pertenece a este curso.");
    if (vistos.has(fila.alumnoId)) throw new Error("Hay un alumno repetido.");
    vistos.add(fila.alumnoId);
  }

  const completas = filasCompletas(filas);
  if (completas.length === 0) throw new Error("Deja los conteos de al menos un alumno.");
  await validarSumas(filas, totalPreguntas);

  try {
    await db.ensayo.update({ where: { id: ensayoId }, data: { nombre, totalPreguntas } });

    const vacias = filas
      .filter((fila) => fila.buenas === null || fila.malas === null || fila.omitidas === null)
      .map((fila) => fila.alumnoId);
    if (vacias.length > 0) {
      await db.conteoEnsayo.deleteMany({ where: { ensayoId, alumnoId: { in: vacias } } });
    }

    for (const fila of completas) {
      await db.conteoEnsayo.upsert({
        where: { ensayoId_alumnoId: { ensayoId, alumnoId: fila.alumnoId } },
        create: {
          ensayoId,
          alumnoId: fila.alumnoId,
          buenas: fila.buenas,
          malas: fila.malas,
          omitidas: fila.omitidas,
        },
        update: {
          buenas: fila.buenas,
          malas: fila.malas,
          omitidas: fila.omitidas,
        },
      });
    }
  } catch (error) {
    throw errorDeGuardado(error);
  }
}
