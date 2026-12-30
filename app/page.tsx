import Logo from "@/components/Logo";
import GraficoPuntajes from "@/components/landing/GraficoPuntajes";
import Header from "@/components/landing/Header";
import MovimientoInicio from "@/components/landing/MovimientoInicio";
import { marca } from "@/lib/contenido";

export default function Inicio() {
  const { correo, whatsapp } = marca.contacto;
  const chatWhatsapp = `https://wa.me/${whatsapp.replace(/\D/g, "")}`;
  const urlMapa = `https://maps.google.com/maps?q=${encodeURIComponent(marca.direccion)}&output=embed`;

  return (
    <>
      <noscript>
        <style>{`.revelar,.barra-puntaje{opacity:1;transform:none}`}</style>
      </noscript>
      <MovimientoInicio />
      <Header />

      <main>
        <section className="bg-rey-50">
          <div className="mx-auto flex max-w-5xl flex-col items-center px-4 py-12 text-center lg:flex-row lg:items-center lg:justify-center lg:gap-10 lg:py-14 lg:text-left">
            <h1 className="entrar-inicio shrink-0">
              <Logo tamano="lg" prioridad />
            </h1>
            <span aria-hidden className="linea-banner mt-6 h-1.5 w-16 rounded-full bg-lima lg:mt-0 lg:h-20 lg:w-1.5" />
            <div className="entrar-inicio entrar-inicio-2 mt-4 max-w-xl lg:mt-0">
              <p className="text-lg font-medium text-rey-800 sm:text-xl">{marca.lema}</p>
              <p className="mt-1 text-lg font-medium text-rey-800 sm:text-xl">{marca.bajada}</p>
            </div>
          </div>
          <div aria-hidden className="franja-lima h-1.5 w-full bg-lima" />
        </section>

        <section className="bg-rey-700 px-4 py-14 text-center sm:py-16">
          <div className="entrar-inicio entrar-inicio-3 mx-auto max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lima">MatheZap</p>
            <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl">Comprender, practicar, avanzar</h2>
            <span aria-hidden className="mx-auto mt-5 block h-1.5 w-16 rounded-full bg-lima" />
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-rey-50 sm:text-lg">
              En MatheZap acompañamos a cada estudiante en el desarrollo de sus habilidades matemáticas con
              explicaciones claras, práctica guiada y objetivos de aprendizaje definidos.
            </p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
              <a
                href="#direccion"
                className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-rey-700 shadow-sm transition duration-500 hover:-translate-y-0.5 hover:bg-rey-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Quiero más información
              </a>
              <a
                href="#como-trabajamos"
                className="rounded-xl bg-lima px-5 py-3 text-sm font-bold text-verde-800 shadow-sm transition duration-500 hover:-translate-y-0.5 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lima"
              >
                Conoce cómo trabajamos
              </a>
            </div>
          </div>
        </section>

        <section id="quienes-somos" className="scroll-mt-20">
          <div className="mx-auto max-w-5xl px-4 py-14">
            <div className="revelar">
              <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-verde-700">Conócenos</h2>
              <h3 className="mt-2 text-3xl font-bold text-rey-800">
                Matemáticas con propósito y acompañamiento
              </h3>
              <div className="mt-3 space-y-3 text-slate-700">
                {marca.quienesSomos.map((parrafo) => (
                  <p key={parrafo} className="hyphens-auto text-justify">
                    {parrafo}
                  </p>
                ))}
              </div>
            </div>
            <GraficoPuntajes />
          </div>
        </section>

        <section id="como-trabajamos" className="scroll-mt-20 bg-rey-50">
          <div className="mx-auto max-w-5xl px-4 py-14">
            <div className="revelar">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-verde-700">Cómo trabajamos</p>
              <h2 className="mt-2 text-3xl font-bold text-rey-800">Un proceso claro de principio a fin</h2>
            </div>
            <div className="relative mt-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-[16%] right-[16%] top-8 hidden h-0.5 bg-rey-200 md:block"
              />
              <ol className="grid gap-4 md:grid-cols-3">
              {[
                {
                  numero: "01",
                  titulo: "Diagnóstico y objetivos",
                  texto: "Identifiquemos conocimientos previos, fortalezas y contenidos que necesitan refuerzo.",
                  tono: "bg-verde-700",
                  borde: "border-rey-100",
                },
                {
                  numero: "02",
                  titulo: "Enseñanza y práctica",
                  texto: "Desarrollamos los contenidos con ejemplos, ejercicios guiados y práctica autónoma.",
                  tono: "bg-verde-700",
                  borde: "border-emerald-100",
                },
                {
                  numero: "03",
                  titulo: "Seguimiento y progreso",
                  texto: "Revisamos avances, resolvemos dudas y ajustamos el trabajo según las necesidades.",
                  tono: "bg-verde-800",
                  borde: "border-lime-200",
                },
              ].map((paso, indice) => (
                <li
                  key={paso.numero}
                  className={`revelar tarjeta-viva relative rounded-3xl border bg-white p-5 shadow-sm transition duration-500 hover:shadow-md ${paso.borde}`}
                  style={{ ["--retraso" as string]: `${indice * 180}ms` }}
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-sm ${paso.tono}`}
                  >
                    {paso.numero}
                  </span>
                  <h3 className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-verde-700">{paso.titulo}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{paso.texto}</p>
                </li>
              ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="contacto" className="scroll-mt-20 bg-rey-50">
          <div className="mx-auto max-w-5xl px-4 py-14">
            <div className="revelar">
              <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-rey-700">Contacto</h2>
              <h3 className="mt-2 text-3xl font-bold text-rey-800">¿Quieres conocer más sobre MatheZap?</h3>
              <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-700 sm:text-lg">
                Escríbenos para consultar por clases, horarios, valores y disponibilidad.
              </p>
            </div>
            <div
              className="revelar mt-8 flex flex-col gap-6 rounded-3xl bg-rey-700 p-6 text-white shadow-sm transition duration-500 hover:-translate-y-1 hover:bg-rey-800 hover:shadow-md sm:flex-row sm:items-center sm:justify-between sm:p-7"
              style={{ ["--retraso" as string]: "160ms" }}
            >
              <div className="grid gap-5 sm:grid-cols-2 sm:gap-10">
                <a
                  href={`mailto:${correo}`}
                  className="min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lima"
                >
                  <span className="block text-sm font-semibold uppercase tracking-[0.18em] text-lima">Correo</span>
                  <span className="mt-2 block break-all text-xl font-bold sm:text-2xl">{correo}</span>
                </a>
                <div>
                  <span className="block text-sm font-semibold uppercase tracking-[0.18em] text-lima">WhatsApp</span>
                  <span className="mt-2 block text-xl font-bold sm:text-2xl">{whatsapp}</span>
                </div>
              </div>
              <a
                href={chatWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-lima px-5 py-3 text-sm font-bold text-verde-800 transition duration-500 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lima"
              >
                Escribir
              </a>
            </div>
          </div>
        </section>

        <section id="direccion" className="scroll-mt-20">
          <div className="revelar mx-auto max-w-5xl px-4 py-14">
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
