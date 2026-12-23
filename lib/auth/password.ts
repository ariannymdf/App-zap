import { compare, hash } from "bcryptjs";

const COSTO = 10;

let hashFicticio: Promise<string> | null = null;

export function cifrarClave(clave: string): Promise<string> {
  return hash(clave, COSTO);
}

/**
 * Si el usuario no existe se compara igual contra un hash ficticio,
 * para que la respuesta tarde lo mismo y no revele qué RUT están registrados.
 */
export async function verificarClave(clave: string, claveHash: string | null | undefined): Promise<boolean> {
  if (!claveHash) {
    hashFicticio ??= hash("clave-ficticia", COSTO);
    await compare(clave, await hashFicticio);
    return false;
  }
  return compare(clave, claveHash);
}
