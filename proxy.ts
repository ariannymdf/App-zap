import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION } from "@/lib/auth/constantes";

/**
 * Filtro rápido: sin cookie de sesión no se entra a las áreas privadas.
 * La validación real de la sesión y del rol ocurre en los layouts de /alumno y /panel.
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has(COOKIE_SESION)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/alumno/:path*", "/panel/:path*"],
};
