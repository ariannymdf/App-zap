export function iniciales(nombre: string): string {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => Array.from(parte)[0] ?? "")
    .join("")
    .toLocaleUpperCase("es-CL");
}

export function capitalizarNombre(valor: string): string {
  return valor.replace(/[\p{L}\p{M}]+/gu, (palabra) => {
    const [primera, ...resto] = Array.from(palabra);
    return primera.toLocaleUpperCase("es-CL") + resto.join("").toLocaleLowerCase("es-CL");
  });
}
