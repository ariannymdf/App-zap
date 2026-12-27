import ExcelJS from "exceljs";
import type { PrismaClient } from "@prisma/client";
import { claveInicialAlumno, normalizarUsuario, parsearRut } from "../auth/credenciales";
import { cifrarClave } from "../auth/password";

const ENSAYO = "Ensayo diagnóstico";

const DIAS: Record<string, number> = {
  lunes: 1,
  martes: 2,
  miercoles: 3,
  jueves: 4,
  viernes: 5,
  sabado: 6,
};

type BloqueLeido = { orden: number; diaSemana: number; horaInicio: string; horaFin: string };

type CursoLeido = {
  fila: number;
  codigo: string;
  prueba: "M1" | "M2";
  bloques: BloqueLeido[];
  alumnosDeclarados: number | null;
};

type AlumnoLeido = {
  fila: number;
  nombreCompleto: string;
  rutCuerpo: string;
  rutDv: string;
  codigos: string[];
  puntajes: { prueba: "M1" | "M2"; puntaje: number }[];
};

type EquipoLeido = {
  fila: number;
  nombreCompleto: string;
  rutCuerpo: string;
  rutDv: string;
  clave: string;
};

function texto(valor: ExcelJS.CellValue): string {
  if (valor == null) return "";
  if (typeof valor === "object") {
    if ("text" in valor && valor.text) return String(valor.text).trim();
    if ("result" in valor && valor.result != null) return String(valor.result).trim();
    if ("richText" in valor && Array.isArray(valor.richText)) {
      return valor.richText.map((parte) => parte.text).join("").trim();
    }
  }
  return String(valor).trim();
}

function normalizar(valor: string): string {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function columnas(hoja: ExcelJS.Worksheet, esperadas: string[]): Record<string, number> {
  const encontradas: Record<string, number> = {};
  hoja.getRow(1).eachCell((celda, indice) => {
    const titulo = normalizar(texto(celda.value));
    const esperada = esperadas.find((nombre) => normalizar(nombre) === titulo);
    if (esperada) encontradas[esperada] = indice;
  });
  const faltantes = esperadas.filter((nombre) => !encontradas[nombre]);
  if (faltantes.length) {
    throw new Error(`En la hoja ${hoja.name} faltan columnas: ${faltantes.join(", ")}.`);
  }
  return encontradas;
}

function celda(fila: ExcelJS.Row, indice: number): string {
  return texto(fila.getCell(indice).value);
}

function hora(h: string, m: string): string {
  return `${h.padStart(2, "0")}:${m}`;
}

function leerBloque(valor: string, orden: number): BloqueLeido | null {
  const limpio = normalizar(valor).replace(/[–—]/g, "-");
  const partes = limpio.match(/^([a-z]+)\s+(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
  if (!partes || !DIAS[partes[1]]) return null;
  const horaInicio = hora(partes[2], partes[3]);
  const horaFin = hora(partes[4], partes[5]);
  if (horaInicio >= horaFin) return null;
  return { orden, diaSemana: DIAS[partes[1]], horaInicio, horaFin };
}

function siNo(valor: string): boolean | null {
  const limpio = normalizar(valor);
  if (limpio === "si") return true;
  if (limpio === "no") return false;
  return null;
}

function leerPuntaje(valor: string): number | null | "invalido" {
  if (!valor) return null;
  const numero = Number(valor.replace(",", "."));
  if (!Number.isInteger(numero) || numero < 100 || numero > 1000) return "invalido";
  return numero;
}

export async function leerLibro(ruta: string): Promise<{
  cursos: CursoLeido[];
  alumnos: AlumnoLeido[];
  equipo: EquipoLeido[];
  errores: string[];
  avisos: string[];
}> {
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.readFile(ruta);

  const hojaCursos = libro.getWorksheet("Cursos");
  const hojaAlumnos = libro.getWorksheet("Alumnos");
  const hojaEquipo = libro.getWorksheet("Administradores");
  if (!hojaCursos || !hojaAlumnos || !hojaEquipo) {
    return {
      cursos: [],
      alumnos: [],
      equipo: [],
      errores: ["El Excel debe tener las hojas Alumnos, Administradores y Cursos."],
      avisos: [],
    };
  }

  const errores: string[] = [];
  const avisos: string[] = [];
  const cursos: CursoLeido[] = [];
  const alumnos: AlumnoLeido[] = [];
  const equipo: EquipoLeido[] = [];

  const colCurso = columnas(hojaCursos, ["Código", "Prueba", "Bloque 1", "Bloque 2", "Alumnos"]);
  const codigos = new Set<string>();

  for (let n = 2; n <= hojaCursos.rowCount; n++) {
    const fila = hojaCursos.getRow(n);
    const codigo = celda(fila, colCurso["Código"]);
    if (!codigo && !celda(fila, colCurso.Prueba)) continue;

    const prueba = celda(fila, colCurso.Prueba).toUpperCase();
    const bloque1 = leerBloque(celda(fila, colCurso["Bloque 1"]), 1);
    const bloque2 = leerBloque(celda(fila, colCurso["Bloque 2"]), 2);
    const declarados = celda(fila, colCurso.Alumnos);
    const problemas: string[] = [];

    if (!codigo) problemas.push("falta el código");
    if (codigo && codigos.has(codigo)) problemas.push("código repetido");
    if (prueba !== "M1" && prueba !== "M2") problemas.push("la prueba debe ser M1 o M2");
    if (!bloque1) problemas.push("Bloque 1 no tiene el formato «Lunes 17:00-18:30»");
    if (!bloque2) problemas.push("Bloque 2 no tiene el formato «Lunes 17:00-18:30»");
    if (declarados && !/^\d+$/.test(declarados)) problemas.push("la columna Alumnos no es un número");

    if (problemas.length) {
      errores.push(`Cursos, fila ${n}: ${problemas.join("; ")}.`);
      continue;
    }

    codigos.add(codigo);
    cursos.push({
      fila: n,
      codigo,
      prueba: prueba as "M1" | "M2",
      bloques: [bloque1!, bloque2!],
      alumnosDeclarados: declarados ? Number(declarados) : null,
    });
  }

  const cursoPorCodigo = new Map(cursos.map((curso) => [curso.codigo, curso]));
  const colAlumno = columnas(hojaAlumnos, [
    "Nombre",
    "Apellidos",
    "RUT",
    "M1",
    "M2",
    "Código M1",
    "Código M2",
    "Puntaje M1",
    "Puntaje M2",
  ]);
  const rutsAlumno = new Map<string, number>();

  for (let n = 2; n <= hojaAlumnos.rowCount; n++) {
    const fila = hojaAlumnos.getRow(n);
    const nombre = celda(fila, colAlumno.Nombre);
    const apellidos = celda(fila, colAlumno.Apellidos);
    const rutTexto = celda(fila, colAlumno.RUT);
    if (!nombre && !apellidos && !rutTexto) continue;

    const problemas: string[] = [];
    const rut = parsearRut(rutTexto);
    if (!nombre || !apellidos) problemas.push("faltan nombre o apellidos");
    if (!rut) problemas.push("RUT inválido");
    if (rut && rutsAlumno.has(rut.cuerpo)) problemas.push(`RUT repetido, ya está en la fila ${rutsAlumno.get(rut.cuerpo)}`);

    const codigosAlumno: string[] = [];
    const puntajes: AlumnoLeido["puntajes"] = [];

    for (const prueba of ["M1", "M2"] as const) {
      const cursa = siNo(celda(fila, colAlumno[prueba]));
      const codigo = celda(fila, colAlumno[`Código ${prueba}`]);
      const puntaje = leerPuntaje(celda(fila, colAlumno[`Puntaje ${prueba}`]));

      if (cursa === null) problemas.push(`${prueba} debe decir Sí o No`);
      if (cursa === true && !codigo) problemas.push(`está en ${prueba} y no tiene código`);
      if (cursa === false && codigo) problemas.push(`no está en ${prueba} y tiene código`);
      if (codigo) {
        const curso = cursoPorCodigo.get(codigo);
        if (!curso) problemas.push(`el código de ${prueba} no está en la hoja Cursos`);
        else if (curso.prueba !== prueba) problemas.push(`el código de ${prueba} pertenece a ${curso.prueba}`);
        else codigosAlumno.push(codigo);
      }
      if (puntaje === "invalido") problemas.push(`Puntaje ${prueba} debe ser un entero entre 100 y 1000`);
      if (typeof puntaje === "number" && cursa !== true) problemas.push(`tiene Puntaje ${prueba} pero no está en ${prueba}`);
      if (typeof puntaje === "number") puntajes.push({ prueba, puntaje });
    }

    if (siNo(celda(fila, colAlumno.M1)) !== true) problemas.push("todo alumno debe estar en M1");

    if (problemas.length || !rut) {
      errores.push(`Alumnos, fila ${n}: ${problemas.join("; ")}.`);
      continue;
    }

    rutsAlumno.set(rut.cuerpo, n);
    alumnos.push({
      fila: n,
      nombreCompleto: `${nombre} ${apellidos}`.replace(/\s+/g, " ").trim(),
      rutCuerpo: rut.cuerpo,
      rutDv: rut.dv,
      codigos: codigosAlumno,
      puntajes,
    });
  }

  const inscritos = new Map<string, number>();
  for (const alumno of alumnos) {
    for (const codigo of alumno.codigos) inscritos.set(codigo, (inscritos.get(codigo) ?? 0) + 1);
  }
  for (const curso of cursos) {
    const reales = inscritos.get(curso.codigo) ?? 0;
    if (curso.alumnosDeclarados != null && curso.alumnosDeclarados !== reales) {
      errores.push(`Cursos, fila ${curso.fila}: la columna Alumnos no coincide con los alumnos inscritos.`);
    }
    if (reales > 17) errores.push(`Cursos, fila ${curso.fila}: hay ${reales} alumnos y el cupo es 17.`);
  }

  const colEquipo = columnas(hojaEquipo, ["Nombre", "Apellidos", "RUT", "Contraseña"]);
  const rutsEquipo = new Set<string>();
  for (let n = 2; n <= hojaEquipo.rowCount; n++) {
    const fila = hojaEquipo.getRow(n);
    const nombre = celda(fila, colEquipo.Nombre);
    const apellidos = celda(fila, colEquipo.Apellidos);
    const rutTexto = celda(fila, colEquipo.RUT);
    const clave = celda(fila, colEquipo.Contraseña);
    if (!nombre && !apellidos && !rutTexto && !clave) continue;

    const problemas: string[] = [];
    const rut = parsearRut(rutTexto);
    if (!nombre) problemas.push("falta el nombre");
    if (!apellidos) avisos.push(`Administradores, fila ${n}: no tiene apellidos. Se guarda solo el nombre.`);
    if (!rut) problemas.push("RUT inválido");
    if (!clave) problemas.push("falta la contraseña");
    if (rut && rutsEquipo.has(rut.cuerpo)) problemas.push("RUT repetido");
    if (rut && rutsAlumno.has(rut.cuerpo)) problemas.push("ese RUT también está en la hoja Alumnos");

    if (problemas.length || !rut) {
      errores.push(`Administradores, fila ${n}: ${problemas.join("; ")}.`);
      continue;
    }
    rutsEquipo.add(rut.cuerpo);
    equipo.push({
      fila: n,
      nombreCompleto: `${nombre} ${apellidos}`.replace(/\s+/g, " ").trim(),
      rutCuerpo: rut.cuerpo,
      rutDv: rut.dv,
      clave,
    });
  }

  if (cursos.length === 0) errores.push("La hoja Cursos no tiene clases.");
  if (alumnos.length === 0) errores.push("La hoja Alumnos no tiene alumnos.");
  if (equipo.length === 0) errores.push("La hoja Administradores no tiene cuentas.");

  return { cursos, alumnos, equipo, errores, avisos };
}

export async function cargarLibro(
  db: PrismaClient,
  datos: { cursos: CursoLeido[]; alumnos: AlumnoLeido[]; equipo: EquipoLeido[] },
  rutProfesora: string | null,
): Promise<{ cursos: number; alumnos: number; equipo: number; inscripciones: number; resultados: number }> {
  if (rutProfesora && !datos.equipo.some((persona) => persona.rutCuerpo === rutProfesora)) {
    throw new Error("RUT_PROFESORA no está en la hoja Administradores.");
  }

  const clavesEquipo = new Map<string, string>();
  for (const persona of datos.equipo) {
    clavesEquipo.set(persona.rutCuerpo, await cifrarClave(persona.clave));
  }
  const clavesAlumno = new Map<string, string>();
  for (const alumno of datos.alumnos) {
    clavesAlumno.set(alumno.rutCuerpo, await cifrarClave(claveInicialAlumno(alumno.rutCuerpo)));
  }

  await db.$transaction(
    async (tx) => {
    await tx.resultado.deleteMany();
    await tx.inscripcion.deleteMany();
    await tx.bloque.deleteMany();
    await tx.curso.deleteMany();
    await tx.sesionLogin.deleteMany();
    await tx.intentoLogin.deleteMany();
    await tx.usuario.deleteMany();

    const cursoPorCodigo = new Map<string, string>();
    for (const curso of datos.cursos) {
      const creado = await tx.curso.create({
        data: {
          codigo: curso.codigo,
          prueba: curso.prueba,
          bloques: { create: curso.bloques },
        },
      });
      cursoPorCodigo.set(curso.codigo, creado.id);
    }

    for (const persona of datos.equipo) {
      await tx.usuario.create({
        data: {
          rutCuerpo: persona.rutCuerpo,
          rutDv: persona.rutDv,
          nombreCompleto: persona.nombreCompleto,
          rol: persona.rutCuerpo === rutProfesora ? "profesor" : "admin",
          claveHash: clavesEquipo.get(persona.rutCuerpo)!,
        },
      });
    }

    for (const alumno of datos.alumnos) {
      const creado = await tx.usuario.create({
        data: {
          rutCuerpo: alumno.rutCuerpo,
          rutDv: alumno.rutDv,
          nombreCompleto: alumno.nombreCompleto,
          rol: "alumno",
          claveHash: clavesAlumno.get(alumno.rutCuerpo)!,
        },
      });
      for (const codigo of alumno.codigos) {
        await tx.inscripcion.create({
          data: { alumnoId: creado.id, cursoId: cursoPorCodigo.get(codigo)! },
        });
      }
      for (const resultado of alumno.puntajes) {
        await tx.resultado.create({
          data: {
            alumnoId: creado.id,
            prueba: resultado.prueba,
            nombreEnsayo: ENSAYO,
            puntaje: resultado.puntaje,
          },
        });
      }
    }
    },
    { timeout: 120000 },
  );

  return {
    cursos: datos.cursos.length,
    alumnos: datos.alumnos.length,
    equipo: datos.equipo.length,
    inscripciones: datos.alumnos.reduce((total, alumno) => total + alumno.codigos.length, 0),
    resultados: datos.alumnos.reduce((total, alumno) => total + alumno.puntajes.length, 0),
  };
}

export function rutProfesoraDesdeEnv(valor: string | undefined): string | null {
  if (!valor?.trim()) return null;
  return normalizarUsuario(valor) ?? parsearRut(valor)?.cuerpo ?? null;
}
