import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#C9A96E]/15 py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-10">
        <Link
          href="/"
          className="nocturna-nav-link font-serif text-[#F3EDE0] text-2xl uppercase tracking-[0.28em] hover:text-[#C9A96E]"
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
            className="nocturna-nav-link text-[#F3EDE0]/55 hover:text-[#C9A96E] uppercase tracking-wider"
          >
            Eventos
          </Link>
          <Link
            href="/como-funciona"
            className="nocturna-nav-link text-[#F3EDE0]/55 hover:text-[#C9A96E] uppercase tracking-wider"
          >
            Cómo funciona
          </Link>
          <Link
            href="/organizadores"
            className="nocturna-nav-link text-[#F3EDE0]/55 hover:text-[#C9A96E] uppercase tracking-wider"
          >
            Para bares
          </Link>
          <Link
            href="/faq"
            className="nocturna-nav-link text-[#F3EDE0]/55 hover:text-[#C9A96E] uppercase tracking-wider"
          >
            FAQ
          </Link>
          <Link
            href="/explorar"
            className="nocturna-nav-link text-[#F3EDE0]/55 hover:text-[#C9A96E] uppercase tracking-wider"
          >
            Explorar
          </Link>
          <Link
            href="/mis-boletos"
            className="nocturna-nav-link text-[#F3EDE0]/55 hover:text-[#C9A96E] uppercase tracking-wider"
          >
            Mis boletos
          </Link>
        </nav>
      </div>

      <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-[#C9A96E]/12 text-center">
        <p className="text-[#F3EDE0]/35 text-xs uppercase tracking-wider">
          © {new Date().getFullYear()} Nocturna
        </p>
      </div>
    </footer>
  );
}
