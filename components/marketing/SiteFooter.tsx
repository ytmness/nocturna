import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-10">
        <Link
          href="/"
          className="nocturna-nav-link text-white text-xl font-bold uppercase tracking-[0.3em] hover:text-white/80"
          translate="no"
        >
          NOCTURNA
        </Link>

        <nav
          className="flex flex-wrap items-center justify-center gap-6 md:gap-10 text-sm"
          aria-label="Pie de página"
        >
          <Link
            href="/#eventos"
            className="nocturna-nav-link text-white/60 hover:text-white uppercase tracking-wider"
          >
            Eventos
          </Link>
          <Link
            href="/como-funciona"
            className="nocturna-nav-link text-white/60 hover:text-white uppercase tracking-wider"
          >
            Cómo funciona
          </Link>
          <Link
            href="/organizadores"
            className="nocturna-nav-link text-white/60 hover:text-white uppercase tracking-wider"
          >
            Para bares
          </Link>
          <Link
            href="/faq"
            className="nocturna-nav-link text-white/60 hover:text-white uppercase tracking-wider"
          >
            FAQ
          </Link>
          <Link
            href="/galeria"
            className="nocturna-nav-link text-white/60 hover:text-white uppercase tracking-wider"
          >
            Galería
          </Link>
          <Link
            href="/mis-boletos"
            className="nocturna-nav-link text-white/60 hover:text-white uppercase tracking-wider"
          >
            Mis boletos
          </Link>
        </nav>
      </div>

      <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-white/10 text-center">
        <p className="text-white/40 text-xs uppercase tracking-wider">
          © {new Date().getFullYear()} Nocturna
        </p>
      </div>
    </footer>
  );
}
