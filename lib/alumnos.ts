import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { claveInicialAlumno, parsearRut } from "@/lib/auth/credenciales";
import { cifrarClave } from "@/lib/auth/password";
import { capitalizarNombre } from "@/lib/nombres";

export class ErrorAlumno extends Error {
  constructor(
    mensaje: string,
    public estado = 400,
  ) {
    super(mensaje);
  }
}

function limpiar(valor: unknown): string {
  return typeof valor === "string" ? valor.replace(/\s+/g, " ").trim() : "";
}

function leerPuntaje(valor: unknown, prueba: "M1" | "M2", curso: string): number | null {
  if (valor === undefined || valor === null || valor === "") return null;
  const numero =
    typeof valor === "number" ? valor : typeof valor === "string" && /^\d+$/.test(valor.trim()) ? Number(valor) : NaN;
  if (!Number.isInteger(numero) || numero < 100 || numero > 1000) {
    throw new ErrorAlumno(`El puntaje ${prueba} no coincide con la escala. Debe ser un entero entre 100 y 1000.`);
  }
  if (!curso) throw new ErrorAlumno(`Elige un curso ${prueba} para guardar su puntaje.`);
  return numero;
}

export async function inscribirAlumno(valor: unknown): Promise<string> {
  if (!valor || typeof valor !== "object") throw new ErrorAlumno("Los datos del alumno no son válidos.");
  const datos = valor as Record<string, unknown>;
  const nombre = capitalizarNombre(limpiar(datos.nombre));
  const apellidos = capitalizarNombre(limpiar(datos.apellidos));
  if (!nombre || !apellidos) throw new ErrorAlumno("Escribe el nombre y los apellidos del alumno.");
  if (nombre.length > 100 || apellidos.length > 100) throw new ErrorAlumno("El nombre o los apellidos son demasiado largos.");

  const rut = parsearRut(limpiar(datos.rut));
  if (!rut) throw new ErrorAlumno("Escribe el RUT completo, con dígito verificador.");

  const cursoM1 = limpiar(datos.cursoM1);
  const cursoM2 = limpiar(datos.cursoM2);
  if (!cursoM1) throw new ErrorAlumno("Elige un curso M1 con cupos libres.");

  const puntajeM1 = leerPuntaje(datos.puntajeM1, "M1", cursoM1);
  const puntajeM2 = leerPuntaje(datos.puntajeM2, "M2", cursoM2);

  const existente = await db.usuario.findUnique({ where: { rutCuerpo: rut.cuerpo }, select: { id: true } });
  if (existente) throw new ErrorAlumno("Ya existe un usuario con ese RUT.", 409);

  const claveHash = await cifrarClave(claveInicialAlumno(rut.cuerpo));
  const seleccion = [
    { id: cursoM1, prueba: "M1" },
    ...(cursoM2 ? [{ id: cursoM2, prueba: "M2" }] : []),
  ];

  try {
    return await db.$transaction(
      async (tx) => {
        // Bloquea los cursos en un orden fijo para evitar superar el cupo con inscripciones simultáneas.
        const ids = seleccion.map((curso) => curso.id).sort();
        await tx.$queryRaw`SELECT id FROM "cursos" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;

        for (const elegido of seleccion) {
          const curso = await tx.curso.findUnique({
            where: { id: elegido.id },
            select: {
              codigo: true,
              prueba: true,
              cupo: true,
              _count: { select: { inscripciones: { where: { hasta: null } } } },
            },
          });
          if (!curso || curso.prueba !== elegido.prueba) {
            throw new ErrorAlumno(`El curso ${elegido.prueba} elegido no es válido.`);
          }
          if (curso._count.inscripciones >= curso.cupo) {
            throw new ErrorAlumno(`El curso ${curso.prueba} ${curso.codigo} ya no tiene cupos libres.`, 409);
          }
        }

        const resultados = [
          ...(puntajeM1 !== null ? [{ prueba: "M1", nombreEnsayo: "Ensayo diagnóstico", puntaje: puntajeM1 }] : []),
          ...(puntajeM2 !== null ? [{ prueba: "M2", nombreEnsayo: "Ensayo diagnóstico", puntaje: puntajeM2 }] : []),
        ];

        const alumno = await tx.usuario.create({
          data: {
            rutCuerpo: rut.cuerpo,
            rutDv: rut.dv,
            nombreCompleto: `${nombre} ${apellidos}`,
            rol: "alumno",
            claveHash,
            activo: true,
            inscripciones: { create: seleccion.map((curso) => ({ cursoId: curso.id })) },
            resultados: { create: resultados },
          },
          select: { id: true },
        });
        await tx.intentoLogin.deleteMany({ where: { rutCuerpo: rut.cuerpo } });
        return alumno.id;
      },
      { maxWait: 10000, timeout: 20000 },
    );
  } catch (error) {
    if (error instanceof ErrorAlumno) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ErrorAlumno("Ya existe un usuario con ese RUT.", 409);
    }
    console.error("No se pudo inscribir al alumno:", error instanceof Error ? error.message : "Error desconocido");
    throw new ErrorAlumno("No se pudo inscribir al alumno. Inténtalo de nuevo.", 500);
  }
}

export async function eliminarAlumno(id: string): Promise<void> {
  const alumno = await db.usuario.findFirst({
    where: { id, rol: "alumno" },
    select: { id: true, rutCuerpo: true },
  });
  if (!alumno) throw new ErrorAlumno("El alumno ya no existe.", 404);

  // La base de datos borra en cascada sesiones, inscripciones, resultados, guías respondidas y ensayos.
  const borrado = await db.usuario.deleteMany({ where: { id, rol: "alumno" } });
  if (borrado.count === 0) throw new ErrorAlumno("El alumno ya no existe.", 404);
  await db.intentoLogin.deleteMany({ where: { rutCuerpo: alumno.rutCuerpo } }).catch(() => undefined);
}
