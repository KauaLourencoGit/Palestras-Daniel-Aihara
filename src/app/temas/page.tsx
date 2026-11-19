import React from "react";
import Link from "next/link";
import Image from "next/image";
import { listarTemas } from "@/lib/store";
import { IMG, imagemDoTema } from "@/lib/images";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Catálogo de Palestras",
  description:
    "Temas de palestras de educação financeira e gestão orçamentária ministrados por Daniel Takeo Aihara, com público, duração e conteúdo programático.",
};

export default function TemasPage() {
  const temas = listarTemas(true);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10 sm:space-y-14">
      {/* Cabeçalho Liquid Glass Dark com foto real do Daniel no palco */}
      <header className="relative overflow-hidden liquid-glass-dark text-paper-bg p-6 sm:p-10 lg:p-12">
        <div className="absolute inset-0">
          <Image
            src={IMG.danielPalcoCorporativo}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[center_20%] opacity-25"
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-r from-pine-dark via-pine-dark/90 to-pine-dark/45" />
        </div>
        <div className="relative space-y-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[#9ce2c6]">
            Catálogo Oficial · {temas.length} ementas ativas
          </span>
          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.06] max-w-3xl text-white">
            Palestras por perfil de plateia
          </h1>
          <p className="text-base sm:text-lg text-[#dfe9e4] max-w-2xl leading-relaxed">
            Todas podem ser presenciais ou ao vivo online, com exemplos calibrados para empresas,
            universidades, escolas ou cooperativas.
          </p>

          {/* Índice rápido em pílulas de vidro */}
          <nav aria-label="Índice de palestras" className="pt-4 scroll-x -mx-2 px-2">
            <ul className="flex gap-2.5 w-max">
              {temas.map((t) => (
                <li key={t.id}>
                  <a
                    href={`#${t.slug}`}
                    className="inline-flex items-center gap-2 min-h-[40px] px-4 border border-white/25 hover:border-white bg-white/10 backdrop-blur-md rounded-full font-mono text-xs whitespace-nowrap transition-colors"
                  >
                    <span className="text-[#9ce2c6] font-semibold">{t.codigo}</span>
                    <span className="text-white/90">{t.titulo.split(":")[0]}</span>
                    <span className="text-white/60">({t.duracaoMinutos} min)</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      {/* Lista de Ementas com Diagramas 3:2 perfeitamente enquadrados (sem cortes no mobile ou desktop) */}
      <div className="space-y-8 sm:space-y-12">
        {temas.map((tema, i) => {
          const img = imagemDoTema(tema.slug, i);
          const invertido = i % 2 === 1;
          return (
            <article
              id={tema.slug}
              key={tema.id}
              className="scroll-mt-28 ledger-sheet p-5 sm:p-7 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center"
            >
              {/* Coluna do Diagrama da Pauta — Proporção nativa 3:2 com diagram-contain */}
              <div className={`lg:col-span-5 w-full ${invertido ? "lg:order-2" : ""}`}>
                <div
                  className="photo-frame diagram-contain w-full"
                  style={{ aspectRatio: "3/2" }}
                >
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    sizes="(min-width: 1024px) 40vw, 100vw"
                    className="object-contain object-center p-2"
                    unoptimized
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 px-1">
                  <span className="px-3 py-1 bg-pine text-white font-mono text-xs font-semibold rounded-full shadow-sm">
                    {tema.codigo}
                  </span>
                  <span className="px-3 py-1 liquid-pill text-ink font-mono text-xs font-semibold tabular-nums">
                    Duração: {tema.duracaoMinutos} min
                  </span>
                </div>
              </div>

              {/* Coluna de Conteúdo da Pauta */}
              <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
                <div>
                  <p className="font-mono text-xs font-semibold text-pine uppercase tracking-wider">
                    {tema.formatos}
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-ink leading-tight">
                    <Link href={`/temas/${tema.slug}`} className="hover:text-pine">
                      {tema.titulo}
                    </Link>
                  </h2>
                  {tema.subtitulo && (
                    <p className="mt-2 text-sm sm:text-base text-ink-muted italic">
                      {tema.subtitulo}
                    </p>
                  )}

                  <p className="mt-3 text-sm sm:text-base text-ink leading-relaxed">
                    {tema.descricaoCurta}
                  </p>

                  {tema.topicosProgramaticos?.length > 0 && (
                    <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-ink-muted p-4 rounded-2xl bg-white/55 border border-white/80">
                      {tema.topicosProgramaticos.slice(0, 4).map((topico) => (
                        <li key={topico} className="flex gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 w-1.5 h-1.5 rounded-full bg-stamp shrink-0"
                          />
                          <span>{topico}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-4 border-t border-black/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-xs text-ink-muted max-w-sm">
                    <span className="font-mono uppercase font-semibold text-ink">Público: </span>
                    {tema.publicoAlvo}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
                    <Link
                      href={`/temas/${tema.slug}`}
                      className="inline-flex items-center justify-center min-h-[44px] px-5 text-sm font-semibold text-ink liquid-pill hover:bg-white"
                    >
                      Ver ementa completa
                    </Link>
                    <Link
                      href={`/solicitar?temaId=${tema.id}`}
                      className="inline-flex items-center justify-center min-h-[44px] px-6 text-sm font-semibold text-white bg-gradient-to-b from-pine to-pine-dark hover:brightness-110 rounded-full shadow-md"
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
        <aside className="ledger-sheet p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-8 space-y-2">
            <span className="stamp-badge">PAUTA PERSONALIZADA</span>
            <p className="font-display text-2xl sm:text-3xl font-bold text-ink pt-1">
              Palestra sob medida para o momento da sua equipe
            </p>
            <p className="text-sm text-ink-muted leading-relaxed">
              Descreva o público e o objetivo no campo de observações da ficha. O conteúdo é
              montado no alinhamento prévio com Daniel Takeo Aihara.
            </p>
          </div>
          <div className="md:col-span-4 md:text-right">
            <Link
              href="/solicitar"
              className="inline-flex items-center justify-center w-full md:w-auto min-h-[48px] px-7 text-sm font-semibold text-white bg-gradient-to-b from-pine to-pine-dark hover:brightness-110 rounded-full shadow-md"
            >
              Pedir tema personalizado
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
