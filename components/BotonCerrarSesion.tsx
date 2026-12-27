export default function BotonCerrarSesion() {
  return (
    <form action="/api/auth/logout" method="post">
      <button
        type="submit"
        className="rounded-lg bg-rey-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rey-800"
      >
        Cerrar sesión
      </button>
    </form>
  );
}
