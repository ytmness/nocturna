import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen nocturna-bg-main text-white flex flex-col items-center justify-center px-6 text-center">
      <p className="text-sm uppercase tracking-[0.3em] text-white/50 mb-3">Error 404</p>
      <h1 className="text-3xl sm:text-4xl font-semibold mb-3">No encontramos esta página</h1>
      <p className="text-white/60 max-w-md mb-8">
        Puede que el enlace esté mal escrito o que la página ya no exista.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <Link href="/#eventos" className="nocturna-btn px-8 py-3">
          Ver eventos
        </Link>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-lg border border-white/30 px-8 py-3 text-sm uppercase tracking-wider text-white/90 hover:bg-white/10"
        >
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}
