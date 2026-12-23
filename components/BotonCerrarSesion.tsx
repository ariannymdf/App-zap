export default function BotonCerrarSesion() {
  return (
    <form action="/api/auth/logout" method="post">
      <button
        type="submit"
        className="rounded-lg border border-rey-200 px-3 py-2 text-sm font-medium text-rey-700 transition hover:bg-rey-50"
      >
        Cerrar sesión
      </button>
    </form>
  );
}
