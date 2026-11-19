import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listarArtigos, obterArtigoPorSlug } from "@/lib/store";
import { renderizarMarkdownHtml } from "@/lib/content";
import { Figura } from "@/components/Figura";
import { imagemDoArtigo } from "@/lib/images";

export const dynamic = "force-dynamic";

export default async function ArtigoDetalhePage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const artigo = obterArtigoPorSlug(slug, false);

  // RN-19 / CT-24: Conteúdos em rascunho não aparecem no site público (retornam 404)
  if (!artigo || !artigo.publicado) {
    notFound();
  }

  const conteudoHtml = renderizarMarkdownHtml(artigo.conteudoMarkdown);
  const outrosArtigos = listarArtigos(true)
    .filter((item) => item.slug !== artigo.slug)
    .slice(0, 2);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <nav aria-label="Migalhas de navegação" className="font-mono text-xs text-ink-muted">
        <Link href="/conteudos" className="hover:text-pine underline underline-offset-4">
          Caderno de Artigos
        </Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{artigo.titulo}</span>
      </nav>

      <article className="ledger-sheet overflow-hidden">
        <header className="p-6 sm:p-10 lg:p-12 border-b border-paper-border space-y-5 bg-paper-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-ink-muted border-b border-paper-border pb-3">
            <span className="text-pine font-semibold">AUTOR: {artigo.autor.toUpperCase()}</span>
            <span className="tabular-nums">
              PUBLICADO EM: {artigo.data} · LEITURA: {artigo.tempoLeitura}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-tight">
            {artigo.titulo}
          </h1>

          <p className="text-lg sm:text-xl text-ink-muted leading-relaxed">{artigo.resumo}</p>

          <div className="flex flex-wrap gap-2 pt-1">
            {artigo.tags.map((tag) => (
              <span
                key={tag}
                className="font-mono text-xs px-2.5 py-0.5 bg-paper-alt text-ink rounded-[2px]"
              >
                {tag}
              </span>
            ))}
          </div>
        </header>

        <div className="px-6 pt-6 sm:px-10 lg:px-12">
          <Figura
            src={imagemDoArtigo(artigo.slug, 0)}
            alt={`Ilustração principal do artigo ${artigo.titulo}`}
            ratio="3/2"
            fit="contain"
            badge="CADERNO DE EDUCAÇÃO FINANCEIRA"
            caption="Estudo visual sobre planejamento orçamentário, fluxo mensal e reserva financeira."
            priority
          />
        </div>

        <div className="p-6 sm:p-10 lg:p-12 space-y-10">
          <div
            className="editorial-prose drop-cap max-w-3xl mx-auto"
            dangerouslySetInnerHTML={{ __html: conteudoHtml }}
          />

          <footer className="pt-8 border-t border-paper-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-paper-bg p-6 rounded-[2px]">
            <div className="space-y-1">
              <p className="font-display text-xl font-bold text-ink">
                Deseja levar este tema em formato de palestra para sua instituição?
              </p>
              <p className="text-sm text-ink-muted">
                Consulte a disponibilidade de agenda de Daniel Takeo Aihara para encontros
                presenciais ou online.
              </p>
            </div>
            <Link
              href="/solicitar"
              className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 text-sm font-semibold text-white bg-pine hover:bg-pine-dark rounded-[2px] shrink-0 transition-colors"
            >
              Solicitar Palestra
            </Link>
          </footer>
        </div>
      </article>

      {outrosArtigos.length > 0 && (
        <section aria-labelledby="outros-artigos-heading" className="space-y-4 pt-4">
          <h2
            id="outros-artigos-heading"
            className="font-mono text-xs font-semibold text-pine uppercase"
          >
            CONTINUE A LEITURA NO CADERNO
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {outrosArtigos.map((item, idx) => (
              <Link
                key={item.slug}
                href={`/conteudos/${item.slug}`}
                className="ledger-sheet p-5 flex flex-col justify-between gap-3 hover:border-ink transition-colors group"
              >
                <div className="space-y-2">
                  <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {item.data} · {item.tempoLeitura}
                  </p>
                  <h3 className="font-display text-xl font-bold text-ink group-hover:text-pine transition-colors">
                    {item.titulo}
                  </h3>
                  <p className="text-sm text-ink-muted line-clamp-2">{item.resumo}</p>
                </div>
                <span className="font-mono text-xs font-semibold text-pine underline underline-offset-4">
                  Ler artigo ({idx + 1}) →
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
