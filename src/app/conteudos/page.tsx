import React from "react";
import Link from "next/link";
import { listarArtigos } from "@/lib/store";
import { Figura } from "@/components/Figura";
import { imagemDoArtigo } from "@/lib/images";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Caderno de Artigos & Educação Financeira",
  description:
    "Textos, guias práticos e ensaios sobre orçamento doméstico, reserva de emergência e uso consciente de crédito por Daniel Takeo Aihara.",
};

export default function ConteudosPage() {
  const artigos = listarArtigos(true);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <header className="border-b-2 border-ink pb-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-8 space-y-3">
          <p className="font-mono text-xs font-semibold text-pine uppercase">
            PUBLICAÇÕES TÉCNICAS E EDUCATIVAS · ACESSO ABERTO
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink tracking-tight">
            Caderno de Educação Financeira
          </h1>
          <p className="text-base sm:text-lg text-ink-muted max-w-2xl leading-relaxed">
            Artigos redigidos em linguagem direta para auxiliar profissionais, famílias e
            estudantes na organização de contas, formação de reserva e decisões conscientes.
          </p>
        </div>
        <div className="lg:col-span-4 flex flex-col sm:flex-row lg:justify-end gap-3">
          <Link
            href="/temas"
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 text-sm font-semibold text-ink bg-paper-surface border border-paper-border hover:border-ink rounded-[2px] transition-colors"
          >
            Ver Palestras Relacionadas
          </Link>
        </div>
      </header>

      {artigos.length === 0 ? (
        <div className="ledger-sheet p-8 text-center space-y-3">
          <p className="font-display text-xl font-bold text-ink">
            Nenhum artigo publicado no momento
          </p>
          <p className="text-sm text-ink-muted">
            Novos textos estão em revisão editorial. Enquanto isso, conheça as ementas de
            palestras disponíveis.
          </p>
          <Link
            href="/temas"
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-pine rounded-[2px]"
          >
            Ver Catálogo de Palestras
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {artigos.map((artigo, idx) => (
            <article
              key={artigo.slug}
              className="ledger-sheet overflow-hidden grid grid-cols-1 lg:grid-cols-12"
            >
              <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-paper-border bg-paper-alt/30">
                <Figura
                  src={imagemDoArtigo(artigo.slug, idx)}
                  alt={`Ilustração editorial do artigo ${artigo.titulo}`}
                  aspectRatio="aspect-[16/10]"
                  className="border-0 h-full"
                  badge={`ARTIGO Nº ${String(idx + 1).padStart(2, "0")}`}
                />
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-ink-muted border-b border-paper-border pb-2.5">
                    <span className="font-semibold text-pine uppercase">
                      POR {artigo.autor}
                    </span>
                    <span className="tabular-nums">
                      {artigo.data} · LEITURA: {artigo.tempoLeitura}
                    </span>
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-snug">
                    <Link
                      href={`/conteudos/${artigo.slug}`}
                      className="hover:text-pine transition-colors"
                    >
                      {artigo.titulo}
                    </Link>
                  </h2>

                  <p className="text-base text-ink-muted leading-relaxed">
                    {artigo.resumo}
                  </p>
                </div>

                <div className="pt-4 border-t border-paper-border flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-1.5">
                    {artigo.tags.map((tag) => (
                      <span
                        key={tag}
                        className="font-mono px-2.5 py-0.5 bg-paper-bg border border-paper-border text-ink text-[11px] rounded-[2px]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <Link
                    href={`/conteudos/${artigo.slug}`}
                    className="inline-flex items-center min-h-[40px] px-4 py-1.5 font-mono text-xs font-semibold text-white bg-pine hover:bg-pine-dark rounded-[2px] transition-colors"
                  >
                    Ler Artigo Completo →
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
