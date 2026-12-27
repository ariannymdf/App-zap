import Logo from "@/components/Logo";
import GraficoPuntajes from "@/components/landing/GraficoPuntajes";
import Header from "@/components/landing/Header";
import { marca } from "@/lib/contenido";

export default function Inicio() {
  const { whatsapp, correo, instagram } = marca.contacto;
  const urlMapa = `https://maps.google.com/maps?q=${encodeURIComponent(marca.direccion)}&output=embed`;

  return (
    <>
      <Header />

      <main>
        <section className="bg-linear-to-b from-white to-rey-50">
          <div className="mx-auto flex max-w-5xl flex-col items-center px-4 pb-16 pt-12 text-center">
            <h1>
              <Logo tamano="lg" prioridad />
            </h1>
            <span aria-hidden className="mt-6 h-1.5 w-16 rounded-full bg-lima" />
            <p className="mt-4 max-w-xl text-lg font-medium text-rey-800">{marca.lema}</p>
            <p className="mt-1 max-w-xl text-lg font-medium text-rey-800">{marca.bajada}</p>
          </div>
        </section>

        <section id="quienes-somos" className="scroll-mt-20">
          <div className="mx-auto max-w-5xl px-4 py-14">
            <h2 className="text-2xl font-bold text-rey-800">Quiénes somos</h2>
            <div className="mt-4 max-w-2xl space-y-3 text-slate-700">
              {marca.quienesSomos.map((parrafo) => (
                <p key={parrafo}>{parrafo}</p>
              ))}
            </div>
            <GraficoPuntajes />
          </div>
        </section>

        <section id="contacto" className="scroll-mt-20 bg-rey-50">
          <div className="mx-auto max-w-5xl px-4 py-14">
            <h2 className="text-2xl font-bold text-rey-800">Contacto</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-3">
              <li>
                <a
                  href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl bg-white p-4 shadow-sm ring-1 ring-rey-100 transition hover:ring-rey-500"
                >
                  <span className="block text-sm font-medium text-verde-700">WhatsApp</span>
                  <span className="mt-1 block font-semibold">{whatsapp}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${correo}`}
                  className="block rounded-xl bg-white p-4 shadow-sm ring-1 ring-rey-100 transition hover:ring-rey-500"
                >
                  <span className="block text-sm font-medium text-verde-700">Correo</span>
                  <span className="mt-1 block font-semibold">{correo}</span>
                </a>
              </li>
              <li>
                <a
                  href={`https://instagram.com/${instagram.replace(/^@/, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl bg-white p-4 shadow-sm ring-1 ring-rey-100 transition hover:ring-rey-500"
                >
                  <span className="block text-sm font-medium text-verde-700">Instagram</span>
                  <span className="mt-1 block font-semibold">{instagram}</span>
                </a>
              </li>
            </ul>
          </div>
        </section>

        <section id="direccion" className="scroll-mt-20">
          <div className="mx-auto max-w-5xl px-4 py-14">
            <h2 className="text-2xl font-bold text-rey-800">Dirección</h2>
            <p className="mt-2 text-slate-700">{marca.direccion}</p>
            <div className="mt-6 overflow-hidden rounded-xl ring-1 ring-slate-200">
              <iframe
                title={`Mapa: ${marca.direccion}`}
                src={urlMapa}
                className="h-72 w-full sm:h-96"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-rey-900 py-6 text-center text-sm text-rey-100">
        © {new Date().getFullYear()} {marca.nombre}
      </footer>
    </>
  );
}
