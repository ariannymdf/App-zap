import type { PrismaClient } from "@prisma/client";
import { claveInicialAlumno, parsearRut } from "../auth/credenciales";
import { cifrarClave } from "../auth/password";

export type ClaseFila = {
  tipo: "M1" | "M2" | "REFORZAMIENTO";
  diaSemana: number;
  horaInicio: string;
  horaFin: string;
};

export type FilaAlumno = {
  fila: number;
  nombre: string;
  rutCuerpo: string;
  rutDv: string;
  clases: ClaseFila[];
};

const DIAS: Record<string, number> = {
  lunes: 1,
  martes: 2,
  miercoles: 3,
  jueves: 4,
  viernes: 5,
  sabado: 6,
};

const COLUMNAS = ["nombre", "rut", "curso", "horario"] as const;

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function limpiarCelda(celda: string): string {
  return celda.trim().replace(/^"(.*)"$/, "$1").trim();
}

function hora(h: string, m: string): string {
  return `${h.padStart(2, "0")}:${m}`;
}

function parsearCursos(texto: string): ClaseFila["tipo"][] | null {
  const partes = normalizar(texto)
    .split(/\s*(?:\+|,|\/|\by\b)\s*/)
    .filter(Boolean);
  const tipos: ClaseFila["tipo"][] = [];
  for (const parte of partes) {
    if (parte === "m1") tipos.push("M1");
    else if (parte === "m2") tipos.push("M2");
    else if (parte.includes("reforzamiento") || parte.includes("taller")) tipos.push("REFORZAMIENTO");
    else return null;
  }
  return tipos.length ? tipos : null;
}

function parsearHorarios(texto: string): Omit<ClaseFila, "tipo">[] | null {
  const bloques = texto.split("/").map((b) => normalizar(b)).filter(Boolean);
  const resultado: Omit<ClaseFila, "tipo">[] = [];
  for (const bloque of bloques) {
    const m = bloque.match(/^([a-z]+)\s+(\d{1,2})[:.](\d{2})\s*(?:-|–|a)\s*(\d{1,2})[:.](\d{2})$/);
    if (!m || !DIAS[m[1]]) return null;
    const horaInicio = hora(m[2], m[3]);
    const horaFin = hora(m[4], m[5]);
    if (horaInicio >= horaFin) return null;
    resultado.push({ diaSemana: DIAS[m[1]], horaInicio, horaFin });
  }
  return resultado.length ? resultado : null;
}

/**
 * Lee la planilla exportada desde Excel como CSV (separada por ";" o ",").
 * Necesita las columnas Nombre, RUT, Curso y Horario; ignora cualquier otra (por ejemplo, Colegio).
 */
export function leerPlanilla(texto: string): { filas: FilaAlumno[]; errores: string[] } {
  const lineas = texto.replace(/^\uFEFF/, "").split(/\r?\n/);
  const errores: string[] = [];
  const filas: FilaAlumno[] = [];

  const indiceEncabezado = lineas.findIndex((l) => l.trim() !== "");
  if (indiceEncabezado === -1) return { filas, errores: ["La planilla está vacía."] };

  const encabezado = lineas[indiceEncabezado];
  const separador = encabezado.includes(";") ? ";" : ",";
  const titulos = encabezado.split(separador).map((t) => normalizar(limpiarCelda(t)));
  const posicion = Object.fromEntries(COLUMNAS.map((c) => [c, titulos.indexOf(c)])) as Record<
    (typeof COLUMNAS)[number],
    number
  >;
  const faltantes = COLUMNAS.filter((c) => posicion[c] === -1);
  if (faltantes.length) {
    return { filas, errores: [`Faltan columnas en el encabezado: ${faltantes.join(", ")}.`] };
  }

  const rutsVistos = new Map<string, number>();

  for (let i = indiceEncabezado + 1; i < lineas.length; i++) {
    if (lineas[i].trim() === "") continue;
    const numeroFila = i + 1;
    const celdas = lineas[i].split(separador).map(limpiarCelda);
    const nombre = celdas[posicion.nombre] ?? "";
    const rut = parsearRut(celdas[posicion.rut] ?? "");
    const cursos = parsearCursos(celdas[posicion.curso] ?? "");
    const horarios = parsearHorarios(celdas[posicion.horario] ?? "");

    const erroresFila: string[] = [];
    if (!nombre) erroresFila.push("falta el nombre");
    if (!rut) erroresFila.push(`RUT inválido ("${celdas[posicion.rut] ?? ""}")`);
    if (!cursos) erroresFila.push(`curso no reconocido ("${celdas[posicion.curso] ?? ""}")`);
    if (!horarios) erroresFila.push(`horario no reconocido ("${celdas[posicion.horario] ?? ""}")`);
    if (cursos && horarios && cursos.length !== horarios.length) {
      erroresFila.push(`tiene ${cursos.length} curso(s) y ${horarios.length} horario(s)`);
    }
    if (rut) {
      const repetido = rutsVistos.get(rut.cuerpo);
      if (repetido) erroresFila.push(`RUT repetido (ya aparece en la fila ${repetido})`);
      else rutsVistos.set(rut.cuerpo, numeroFila);
    }

    if (erroresFila.length || !rut || !cursos || !horarios) {
      errores.push(`Fila ${numeroFila}: ${erroresFila.join("; ")}.`);
      continue;
    }

    filas.push({
      fila: numeroFila,
      nombre,
      rutCuerpo: rut.cuerpo,
      rutDv: rut.dv,
      clases: cursos.map((tipo, j) => ({ tipo, ...horarios[j] })),
    });
  }

  return { filas, errores };
}

export type ResumenImportacion = {
  alumnosCreados: number;
  alumnosActualizados: number;
  inscripcionesNuevas: number;
  gruposSobreCupo: string[];
  omitidos: string[];
};

export function imprimirResumen(resumen: ResumenImportacion): void {
  console.log(`Alumnos creados: ${resumen.alumnosCreados}`);
  console.log(`Alumnos actualizados: ${resumen.alumnosActualizados}`);
  console.log(`Inscripciones nuevas: ${resumen.inscripcionesNuevas}`);
  for (const aviso of resumen.omitidos) console.warn(`Omitido. ${aviso}`);
  for (const aviso of resumen.gruposSobreCupo) console.warn(`Sobre cupo. ${aviso}`);
}

/** Crea o actualiza alumnos, grupos e inscripciones. Se puede ejecutar varias veces sin duplicar nada. */
export async function importarAlumnos(db: PrismaClient, filas: FilaAlumno[]): Promise<ResumenImportacion> {
  const resumen: ResumenImportacion = {
    alumnosCreados: 0,
    alumnosActualizados: 0,
    inscripcionesNuevas: 0,
    gruposSobreCupo: [],
    omitidos: [],
  };
  const gruposTocados = new Set<string>();

  for (const fila of filas) {
    const existente = await db.usuario.findUnique({ where: { rutCuerpo: fila.rutCuerpo } });
    if (existente && existente.rol !== "alumno") {
      resumen.omitidos.push(`Fila ${fila.fila}: el RUT ${fila.rutCuerpo} pertenece a una cuenta del equipo.`);
      continue;
    }

    const alumno = existente
      ? await db.usuario.update({
          where: { id: existente.id },
          data: { nombreCompleto: fila.nombre, rutDv: fila.rutDv },
        })
      : await db.usuario.create({
          data: {
            rutCuerpo: fila.rutCuerpo,
            rutDv: fila.rutDv,
            nombreCompleto: fila.nombre,
            rol: "alumno",
            claveHash: await cifrarClave(claveInicialAlumno(fila.rutCuerpo)),
          },
        });
    if (existente) resumen.alumnosActualizados++;
    else resumen.alumnosCreados++;

    for (const clase of fila.clases) {
      const grupo = await db.grupo.upsert({
        where: {
          tipo_diaSemana_horaInicio: {
            tipo: clase.tipo,
            diaSemana: clase.diaSemana,
            horaInicio: clase.horaInicio,
          },
        },
        update: {},
        create: clase,
      });
      gruposTocados.add(grupo.id);

      const yaInscrito = await db.inscripcion.findFirst({
        where: { alumnoId: alumno.id, grupoId: grupo.id, hasta: null },
      });
      if (!yaInscrito) {
        await db.inscripcion.create({ data: { alumnoId: alumno.id, grupoId: grupo.id } });
        resumen.inscripcionesNuevas++;
      }
    }
  }

  for (const grupoId of gruposTocados) {
    const grupo = await db.grupo.findUniqueOrThrow({
      where: { id: grupoId },
      include: { _count: { select: { inscripciones: { where: { hasta: null } } } } },
    });
    if (grupo._count.inscripciones > grupo.cupo) {
      resumen.gruposSobreCupo.push(
        `${grupo.tipo} día ${grupo.diaSemana} ${grupo.horaInicio}: ${grupo._count.inscripciones} alumnos (cupo ${grupo.cupo})`,
      );
    }
  }

  return resumen;
}
