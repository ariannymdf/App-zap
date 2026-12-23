export default function BotonCerrarSesion() {
  return (
    <form action="/api/auth/logout" method="post">
      <button
        type="submit"
        className="rounded-lg border border-white/40 px-3 py-2 text-sm font-medium text-white transition hover:bg-white/10"
      >
        Cerrar sesión
      </button>
    </form>
  );
}
