import { db } from "@/lib/db";
import { almacenConfigurado, borrarImagenes, leerImagen, subirImagen } from "@/lib/guias/almacen";
import { prepararImagen } from "@/lib/guias/imagen";
import { esEje, esPruebaGuia, subtemaValido, type PruebaGuia } from "@/lib/temario";

const MAX_PREGUNTAS = 40;
const MAX_ALTERNATIVAS = 10;
const MAX_TEXTO = 500;
const MAX_ALTERNATIVA = 200;
const MAX_NOMBRE = 120;

export type PreguntaEntrada = {
  id: string;
  texto: string;
  alternativas: string[];
  correcta: number | null;
  terminadas: boolean;
  conservarImagen: boolean;
};

export type GuiaEntrada = {
  nombre: string;
  prueba: string;
  eje: string;
  subtema: string;
  cursoIds: string[];
  preguntas: PreguntaEntrada[];
};

type ImagenLista = { datos: Buffer; mime: string } | null;

function textoLimpio(valor: unknown, maximo: number): string {
  if (typeof valor !== "string") return "";
  return valor.replace(/\s+/g, " ").trim().slice(0, maximo);
}

export function leerGuiaEntrada(valor: unknown): GuiaEntrada {
  if (!valor || typeof valor !== "object") throw new Error("Los datos de la guía no son válidos.");
  const datos = valor as Record<string, unknown>;
  const preguntasCrudas = Array.isArray(datos.preguntas) ? datos.preguntas : [];
  const cursoIds = Array.isArray(datos.cursoIds)
    ? datos.cursoIds.filter((id): id is string => typeof id === "string" && id.length > 0)
    : [];

  return {
    nombre: textoLimpio(datos.nombre, MAX_NOMBRE),
    prueba: typeof datos.prueba === "string" ? datos.prueba : "",
    eje: typeof datos.eje === "string" ? datos.eje : "",
    subtema: typeof datos.subtema === "string" ? datos.subtema : "",
    cursoIds: [...new Set(cursoIds)],
    preguntas: preguntasCrudas.map((pregunta) => {
      const item = pregunta && typeof pregunta === "object" ? (pregunta as Record<string, unknown>) : {};
      const alternativas = Array.isArray(item.alternativas)
        ? item.alternativas.map((alternativa) => textoLimpio(alternativa, MAX_ALTERNATIVA))
        : [];
      const correcta = typeof item.correcta === "number" && Number.isInteger(item.correcta) ? item.correcta : null;
      return {
        id: typeof item.id === "string" ? item.id : "",
        texto: typeof item.texto === "string" ? item.texto.trim() : "",
        alternativas,
        correcta,
        terminadas: item.terminadas === true,
        conservarImagen: item.conservarImagen === true,
      };
    }),
  };
}

function hayAvance(entrada: GuiaEntrada, imagenes: (File | null)[]): boolean {
  if (entrada.nombre || entrada.prueba || entrada.eje || entrada.subtema || entrada.cursoIds.length > 0) return true;
  return entrada.preguntas.some(
    (pregunta, indice) =>
      Boolean(pregunta.texto) ||
      Boolean(imagenes[indice]) ||
      pregunta.conservarImagen ||
      pregunta.alternativas.some((alternativa) => Boolean(alternativa)),
  );
}

async function cursosExisten(cursoIds: string[]) {
  if (cursoIds.length === 0) return;
  const cursos = await db.curso.findMany({
    where: { id: { in: cursoIds } },
    select: { id: true },
  });
  if (cursos.length !== cursoIds.length) throw new Error("Hay un curso que ya no existe.");
}

function validarTemarioParcial(entrada: GuiaEntrada) {
  if (entrada.prueba && !esPruebaGuia(entrada.prueba)) throw new Error("Elige M1 o M2.");
  if (entrada.eje && !esEje(entrada.eje)) throw new Error("Elige un eje del temario.");
  if (entrada.subtema) {
    if (!esPruebaGuia(entrada.prueba) || !subtemaValido(entrada.prueba, entrada.eje, entrada.subtema)) {
      throw new Error("Elige un eje y un subtema del temario.");
    }
  }
}

async function validarPublicacion(entrada: GuiaEntrada, imagenes: ImagenLista[]) {
  if (!entrada.nombre) throw new Error("Escribe el nombre de la guía.");
  if (!esPruebaGuia(entrada.prueba)) throw new Error("Elige M1 o M2.");
  const prueba: PruebaGuia = entrada.prueba;
  if (!subtemaValido(prueba, entrada.eje, entrada.subtema)) {
    throw new Error("Elige un eje y un subtema del temario.");
  }
  if (entrada.cursoIds.length === 0) throw new Error("Elige al menos un curso.");
  if (entrada.preguntas.length === 0) throw new Error("Agrega al menos una pregunta.");
  if (entrada.preguntas.length > MAX_PREGUNTAS) throw new Error("La guía puede tener hasta 40 preguntas.");
  if (imagenes.length !== entrada.preguntas.length) throw new Error("Las imágenes no coinciden con las preguntas.");
  await cursosExisten(entrada.cursoIds);

  for (let i = 0; i < entrada.preguntas.length; i++) {
    const pregunta = entrada.preguntas[i];
    const imagen = imagenes[i];
    if (pregunta.texto.length > MAX_TEXTO) throw new Error(`La pregunta ${i + 1} supera 500 caracteres.`);
    if (!pregunta.texto && !imagen) {
      throw new Error(`La pregunta ${i + 1} necesita texto, imagen, o ambas.`);
    }
    const llenas = pregunta.alternativas.filter(Boolean);
    if (!pregunta.terminadas || llenas.length < 2) {
      throw new Error(`La pregunta ${i + 1} necesita al menos dos alternativas.`);
    }
    if (pregunta.alternativas.length > MAX_ALTERNATIVAS) {
      throw new Error(`La pregunta ${i + 1} puede tener hasta 10 alternativas.`);
    }
    if (pregunta.alternativas.some((alternativa) => !alternativa)) {
      throw new Error(`Completa todas las alternativas de la pregunta ${i + 1}.`);
    }
    if (
      pregunta.correcta === null ||
      pregunta.correcta < 0 ||
      pregunta.correcta >= pregunta.alternativas.length
    ) {
      throw new Error(`Marca la alternativa correcta de la pregunta ${i + 1}.`);
    }
  }
}

async function prepararImagenes(
  entrada: GuiaEntrada,
  archivos: (File | null)[],
  anteriores: Map<string, { ruta: string; mime: string | null }>,
  exigirCompleta: boolean,
): Promise<ImagenLista[]> {
  if (entrada.preguntas.length > MAX_PREGUNTAS) throw new Error("La guía puede tener hasta 40 preguntas.");
  if (archivos.length !== entrada.preguntas.length) throw new Error("Las imágenes no coinciden con las preguntas.");

  const listas: ImagenLista[] = [];
  for (let i = 0; i < entrada.preguntas.length; i++) {
    const pregunta = entrada.preguntas[i];
    const archivo = archivos[i];
    if (pregunta.texto.length > MAX_TEXTO) throw new Error(`La pregunta ${i + 1} supera 500 caracteres.`);
    if (pregunta.alternativas.length > MAX_ALTERNATIVAS) {
      throw new Error(`La pregunta ${i + 1} puede tener hasta 10 alternativas.`);
    }
    if (archivo) {
      if (!almacenConfigurado()) {
        throw new Error("Para subir imágenes falta configurar el almacenamiento en el archivo .env.");
      }
      const preparada = await prepararImagen(archivo);
      listas.push({ datos: preparada.datos, mime: preparada.mime });
      continue;
    }
    if (pregunta.conservarImagen && pregunta.id) {
      const anterior = anteriores.get(pregunta.id);
      if (!anterior) throw new Error(`La imagen de la pregunta ${i + 1} ya no está disponible.`);
      const leida = await leerImagen(anterior.ruta);
      if (!leida) throw new Error(`No se pudo conservar la imagen de la pregunta ${i + 1}.`);
      listas.push(leida);
      continue;
    }
    if (exigirCompleta && !pregunta.texto) {
      throw new Error(`La pregunta ${i + 1} necesita texto, imagen, o ambas.`);
    }
    listas.push(null);
  }
  return listas;
}

async function reemplazarPreguntas(guiaId: string, entrada: GuiaEntrada, imagenes: ImagenLista[]) {
  const anteriores = await db.pregunta.findMany({
    where: { guiaId },
    select: { imagenRuta: true },
  });
  const rutasAnteriores = anteriores
    .map((pregunta) => pregunta.imagenRuta)
    .filter((ruta): ruta is string => Boolean(ruta));

  await db.pregunta.deleteMany({ where: { guiaId } });
  await db.guiaCurso.deleteMany({ where: { guiaId } });

  if (entrada.cursoIds.length > 0) {
    await db.guiaCurso.createMany({
      data: entrada.cursoIds.map((cursoId) => ({ guiaId, cursoId })),
    });
  }

  const creadas = [];
  for (let orden = 0; orden < entrada.preguntas.length; orden++) {
    const pregunta = entrada.preguntas[orden];
    const creada = await db.pregunta.create({
      data: {
        guiaId,
        orden,
        texto: pregunta.texto || null,
        alternativas: {
          create: pregunta.alternativas.map((texto, indice) => ({
            orden: indice,
            texto,
            esCorrecta: pregunta.terminadas && pregunta.correcta === indice,
          })),
        },
      },
    });
    creadas.push(creada);
  }

  const rutasNuevas: string[] = [];
  try {
    for (let i = 0; i < creadas.length; i++) {
      const imagen = imagenes[i];
      if (!imagen) continue;
      const ruta = `${guiaId}/${creadas[i].id}.webp`;
      await subirImagen(ruta, imagen.datos, imagen.mime);
      rutasNuevas.push(ruta);
      await db.pregunta.update({
        where: { id: creadas[i].id },
        data: { imagenRuta: ruta, imagenMime: imagen.mime },
      });
    }
  } catch (error) {
    await borrarImagenes(rutasNuevas).catch(() => undefined);
    throw error instanceof Error ? error : new Error("No se pudo guardar la guía.");
  }

  const rutasPorBorrar = rutasAnteriores.filter((ruta) => !rutasNuevas.includes(ruta));
  await borrarImagenes(rutasPorBorrar).catch(() => undefined);
}

async function imagenesAnteriores(guiaId: string) {
  const preguntas = await db.pregunta.findMany({
    where: { guiaId },
    select: { id: true, imagenRuta: true, imagenMime: true },
  });
  return new Map(
    preguntas
      .filter((pregunta) => pregunta.imagenRuta)
      .map((pregunta) => [pregunta.id, { ruta: pregunta.imagenRuta as string, mime: pregunta.imagenMime }]),
  );
}

export async function crearGuiaPublicada(
  entrada: GuiaEntrada,
  imagenes: (File | null)[],
  creadaPorId: string,
): Promise<string> {
  const listas = await prepararImagenes(entrada, imagenes, new Map(), true);
  await validarPublicacion(entrada, listas);

  const guia = await db.guia.create({
    data: {
      nombre: entrada.nombre,
      prueba: entrada.prueba,
      eje: entrada.eje,
      subtema: entrada.subtema,
      publicada: true,
      creadaPorId,
    },
  });

  try {
    await reemplazarPreguntas(guia.id, entrada, listas);
  } catch (error) {
    await db.guia.delete({ where: { id: guia.id } }).catch(() => undefined);
    throw error instanceof Error ? error : new Error("No se pudo publicar la guía.");
  }

  return guia.id;
}

export async function guardarBorrador(
  entrada: GuiaEntrada,
  imagenes: (File | null)[],
  creadaPorId: string,
  guiaId?: string,
): Promise<string> {
  if (!hayAvance(entrada, imagenes)) throw new Error("Escribe algo antes de guardar el borrador.");
  validarTemarioParcial(entrada);
  await cursosExisten(entrada.cursoIds);

  let id = guiaId ?? "";
  let anteriores = new Map<string, { ruta: string; mime: string | null }>();

  if (guiaId) {
    const guia = await db.guia.findUnique({ where: { id: guiaId }, select: { id: true, publicada: true } });
    if (!guia) throw new Error("El borrador ya no existe.");
    if (guia.publicada) throw new Error("Una guía publicada no se puede guardar como borrador.");
    anteriores = await imagenesAnteriores(guiaId);
  }

  const listas = await prepararImagenes(entrada, imagenes, anteriores, false);

  if (!guiaId) {
    const guia = await db.guia.create({
      data: {
        nombre: entrada.nombre,
        prueba: entrada.prueba,
        eje: entrada.eje,
        subtema: entrada.subtema,
        publicada: false,
        creadaPorId,
      },
    });
    id = guia.id;
  } else {
    await db.guia.update({
      where: { id: guiaId },
      data: {
        nombre: entrada.nombre,
        prueba: entrada.prueba,
        eje: entrada.eje,
        subtema: entrada.subtema,
      },
    });
  }

  await reemplazarPreguntas(id, entrada, listas);
  return id;
}

export async function publicarBorrador(
  guiaId: string,
  entrada: GuiaEntrada,
  imagenes: (File | null)[],
): Promise<string> {
  const guia = await db.guia.findUnique({ where: { id: guiaId }, select: { id: true, publicada: true } });
  if (!guia) throw new Error("El borrador ya no existe.");
  if (guia.publicada) throw new Error("Esta guía ya está publicada.");

  const anteriores = await imagenesAnteriores(guiaId);
  const listas = await prepararImagenes(entrada, imagenes, anteriores, true);
  await validarPublicacion(entrada, listas);

  await db.guia.update({
    where: { id: guiaId },
    data: {
      nombre: entrada.nombre,
      prueba: entrada.prueba,
      eje: entrada.eje,
      subtema: entrada.subtema,
    },
  });
  await reemplazarPreguntas(guiaId, entrada, listas);
  await db.guia.update({ where: { id: guiaId }, data: { publicada: true } });
  return guiaId;
}
