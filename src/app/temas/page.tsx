import React from "react";
import Link from "next/link";
import Image from "next/image";
import { listarTemas } from "@/lib/store";
import { IMG, imagemDoTema } from "@/lib/images";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Catálogo de palestras",
  description:
    "Temas de palestras de educação financeira e gestão orçamentária ministrados por Daniel Takeo Aihara, com público, duração e conteúdo programático.",
};

export default function TemasPage() {
  const temas = listarTemas(true);

  return (
    <div>
      {/* Cabeçalho com foto de fundo */}
      <header className="relative overflow-hidden bg-pine-dark text-paper-bg">
        <div className="absolute inset-0">
          <Image
            src={IMG.danielPalcoCorporativo}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-top opacity-25"
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-r from-pine-dark via-pine-dark/90 to-pine-dark/45" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="font-mono text-xs text-[#c9dbd2]">Catálogo · {temas.length} ementas ativas</p>
          <h1 className="mt-3 font-display text-4xl sm:text-6xl font-bold leading-[1.05] max-w-3xl">
            Palestras por perfil de plateia
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#dfe9e4] max-w-2xl">
            Todas podem ser presenciais ou ao vivo online, com exemplos ajustados para empresas,
            universidades, escolas ou cooperativas.
          </p>

          {/* Índice rápido */}
          <nav aria-label="Índice de palestras" className="mt-8 scroll-x -mx-4 px-4">
            <ul className="flex gap-2 w-max">
              {temas.map((t) => (
                <li key={t.id}>
                  <a
                    href={`#${t.slug}`}
                    className="inline-flex items-center gap-2 min-h-[40px] px-3 border border-white/25 hover:border-white bg-white/5 rounded-[2px] font-mono text-xs whitespace-nowrap"
                  >
                    <span className="text-[#e9a597] font-semibold">{t.codigo}</span>
                    <span className="hidden sm:inline">{t.duracaoMinutos} min</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10 sm:space-y-14">
        {temas.map((tema, i) => {
          const img = imagemDoTema(tema.slug, i);
          const invertido = i % 2 === 1;
          return (
            <article
              id={tema.slug}
              key={tema.id}
              className="scroll-mt-28 ledger-sheet overflow-hidden grid grid-cols-1 lg:grid-cols-12"
            >
              <div className={`relative lg:col-span-5 min-h-[14rem] sm:min-h-[18rem] ${invertido ? "lg:order-2" : ""}`}>
                <Image src={img.src} alt={img.alt} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/60 to-transparent flex items-end justify-between gap-2">
                  <span className="px-2.5 py-1 bg-pine text-white font-mono text-xs font-semibold rounded-[2px]">
                    {tema.codigo}
                  </span>
                  <span className="px-2.5 py-1 bg-paper-surface text-ink font-mono text-xs font-semibold tabular-nums rounded-[2px]">
                    {tema.duracaoMinutos} min
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col">
                <p className="font-mono text-[11px] text-ink-muted">{tema.formatos}</p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-ink leading-tight">
                  <Link href={`/temas/${tema.slug}`} className="hover:text-pine">
                    {tema.titulo}
                  </Link>
                </h2>
                {tema.subtitulo && <p className="mt-2 text-sm sm:text-base text-ink-muted italic">{tema.subtitulo}</p>}

                <p className="mt-4 text-sm sm:text-base text-ink leading-relaxed">{tema.descricaoCurta}</p>

                {tema.topicosProgramaticos?.length > 0 && (
                  <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-ink-muted">
                    {tema.topicosProgramaticos.slice(0, 4).map((topico) => (
                      <li key={topico} className="flex gap-2.5">
                        <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 rotate-45 bg-stamp shrink-0" />
                        <span>{topico}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-6 pt-5 border-t border-paper-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-auto">
                  <p className="text-xs text-ink-muted max-w-xs">
                    <span className="font-mono uppercase">Público: </span>
                    {tema.publicoAlvo}
                  </p>
                  <div className="flex flex-col xs:flex-row sm:flex-row gap-2 shrink-0">
                    <Link
                      href={`/temas/${tema.slug}`}
                      className="inline-flex items-center justify-center min-h-[44px] px-4 text-sm font-semibold text-ink bg-paper-bg border border-paper-border hover:border-ink rounded-[2px]"
                    >
                      Ver ementa completa
                    </Link>
                    <Link
                      href={`/solicitar?temaId=${tema.id}`}
                      className="inline-flex items-center justify-center min-h-[44px] px-5 text-sm font-semibold text-white bg-pine hover:bg-pine-dark rounded-[2px]"
                    >
                      Solicitar esta palestra
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          );
        })}

        {/* Tema sob medida */}
        <aside className="ruled-paper border border-paper-border rounded-[6px] p-6 sm:p-10 pl-16 sm:pl-16 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-8">
            <p className="font-mono text-xs font-semibold text-stamp">Não encontrou o tema?</p>
            <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-ink">
              Palestra sob medida para o momento da sua equipe
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              Descreva o público e o objetivo no campo de observações da ficha. O conteúdo é
              montado no alinhamento prévio.
            </p>
          </div>
          <div className="md:col-span-4 md:text-right">
            <Link
              href="/solicitar"
              className="inline-flex items-center justify-center w-full md:w-auto min-h-[48px] px-6 text-sm font-semibold text-white bg-pine hover:bg-pine-dark rounded-[2px]"
            >
              Pedir tema personalizado
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
