import sharp from "sharp";

const MAX_BYTES = 1024 * 1024;
const ANCHO_MAXIMO = 1200;

export type ImagenLista = { datos: Buffer; mime: "image/webp" };

function tipoReal(datos: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (datos.length >= 3 && datos[0] === 0xff && datos[1] === 0xd8 && datos[2] === 0xff) return "image/jpeg";
  if (
    datos.length >= 8 &&
    datos[0] === 0x89 &&
    datos[1] === 0x50 &&
    datos[2] === 0x4e &&
    datos[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    datos.length >= 12 &&
    datos.toString("ascii", 0, 4) === "RIFF" &&
    datos.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function prepararImagen(archivo: File): Promise<ImagenLista> {
  if (archivo.size <= 0) throw new Error("La imagen está vacía.");
  if (archivo.size > MAX_BYTES) throw new Error("La imagen supera 1 MB.");

  const original = Buffer.from(await archivo.arrayBuffer());
  if (!tipoReal(original)) throw new Error("Usa una imagen JPG, PNG o WebP.");

  const datos = await sharp(original)
    .rotate()
    .resize({ width: ANCHO_MAXIMO, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  return { datos, mime: "image/webp" };
}
