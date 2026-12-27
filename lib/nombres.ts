export function capitalizarNombre(valor: string): string {
  return valor.replace(/[\p{L}\p{M}]+/gu, (palabra) => {
    const [primera, ...resto] = Array.from(palabra);
    return primera.toLocaleUpperCase("es-CL") + resto.join("").toLocaleLowerCase("es-CL");
  });
}
