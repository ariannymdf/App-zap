const BUCKET = "guias-preguntas";

type ConfigAlmacen = { url: string; key: string };

function configAlmacen(): ConfigAlmacen | null {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { url, key };
}

export function almacenConfigurado(): boolean {
  return configAlmacen() !== null;
}

function encabezados(key: string, extra?: Record<string, string>): HeadersInit {
  return {
    Authorization: `Bearer ${key}`,
    apikey: key,
    ...extra,
  };
}

export async function asegurarBucket(): Promise<void> {
  const config = configAlmacen();
  if (!config) throw new Error("Falta configurar el almacenamiento de imágenes.");

  const existente = await fetch(`${config.url}/storage/v1/bucket/${BUCKET}`, {
    headers: encabezados(config.key),
  });
  if (existente.ok) return;

  const creado = await fetch(`${config.url}/storage/v1/bucket`, {
    method: "POST",
    headers: encabezados(config.key, { "Content-Type": "application/json" }),
    body: JSON.stringify({
      id: BUCKET,
      name: BUCKET,
      public: false,
      file_size_limit: 1048576,
      allowed_mime_types: ["image/jpeg", "image/png", "image/webp"],
    }),
  });
  if (!creado.ok && creado.status !== 409) {
    throw new Error("No se pudo preparar el espacio de imágenes.");
  }
}

export async function subirImagen(ruta: string, datos: Buffer, mime: string): Promise<void> {
  const config = configAlmacen();
  if (!config) throw new Error("Falta configurar el almacenamiento de imágenes.");
  await asegurarBucket();

  const respuesta = await fetch(`${config.url}/storage/v1/object/${BUCKET}/${ruta}`, {
    method: "POST",
    headers: encabezados(config.key, {
      "Content-Type": mime,
      "x-upsert": "true",
    }),
    body: new Uint8Array(datos),
  });
  if (!respuesta.ok) throw new Error("No se pudo guardar la imagen.");
}

export async function leerImagen(ruta: string): Promise<{ datos: Buffer; mime: string } | null> {
  const config = configAlmacen();
  if (!config) return null;

  const respuesta = await fetch(`${config.url}/storage/v1/object/${BUCKET}/${ruta}`, {
    headers: encabezados(config.key),
  });
  if (!respuesta.ok) return null;

  const mime = respuesta.headers.get("content-type") || "image/webp";
  const datos = Buffer.from(await respuesta.arrayBuffer());
  return { datos, mime };
}

export async function borrarImagenes(rutas: string[]): Promise<void> {
  const config = configAlmacen();
  if (!config || rutas.length === 0) return;

  const respuesta = await fetch(`${config.url}/storage/v1/object/${BUCKET}`, {
    method: "DELETE",
    headers: encabezados(config.key, { "Content-Type": "application/json" }),
    body: JSON.stringify({ prefixes: rutas }),
  });
  if (!respuesta.ok) throw new Error("No se pudieron borrar las imágenes de la guía.");
}
