"use client";

import { useEffect } from "react";

export default function MovimientoInicio() {
  useEffect(() => {
    const nodos = Array.from(document.querySelectorAll<HTMLElement>(".revelar"));
    const mostrar = (nodo: HTMLElement) => nodo.classList.add("esta-visible");

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      nodos.forEach(mostrar);
      return;
    }

    const revisar = () => {
      for (const nodo of nodos) {
        if (nodo.classList.contains("esta-visible")) continue;
        if (nodo.getBoundingClientRect().top < window.innerHeight * 0.92) mostrar(nodo);
      }
    };

    const observador = new IntersectionObserver(revisar, {
      threshold: [0, 0.16],
      rootMargin: "0px 0px -8% 0px",
    });

    nodos.forEach((nodo) => observador.observe(nodo));
    revisar();
    window.addEventListener("scroll", revisar, { passive: true });
    window.addEventListener("resize", revisar);

    return () => {
      observador.disconnect();
      window.removeEventListener("scroll", revisar);
      window.removeEventListener("resize", revisar);
    };
  }, []);

  return null;
}
