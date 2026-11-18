import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { listarTemas, obterTemaPorSlug } from "@/lib/store";
import { imagemDoTema } from "@/lib/images";
import BotaoImprimirEmenta from "@/components/BotaoImprimirEmenta";

export const dynamic = "force-dynamic";

export async function generateMetadata(context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const tema = obterTemaPorSlug(slug, true);
  return tema
    ? { title: tema.titulo, description: tema.descricaoCurta }
    : { title: "Palestra não encontrada" };
}

export default async function TemaDetalhePage(context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const tema = obterTemaPorSlug(slug, true);
  if (!tema) notFound();

  const todos = listarTemas(true);
  const indice = todos.findIndex((t) => t.id === tema.id);
  const img = imagemDoTema(tema.slug, indice);
  const outros = todos.filter((t) => t.id !== tema.id).slice(0, 3);

  return (
    <div>
      {/* Capa */}
      <header className="relative bg-ink text-white overflow-hidden">
        <div className="absolute inset-0">
          <Image src={img.src} alt={img.alt} fill priority sizes="100vw" className="object-cover opacity-55" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b1a14] via-[#0b1a14]/75 to-[#0b1a14]/20" />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16 min-h-[24rem] sm:min-h-[30rem] flex flex-col">
          <nav aria-label="Você está em" className="font-mono text-xs text-white/75">
            <Link href="/temas" className="hover:text-white underline underline-offset-4">
              Catálogo
            </Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span className="text-white">{tema.codigo}</span>
          </nav>
          <div className="mt-auto pt-16 space-y-4 max-w-3xl">
            <div className="flex flex-wrap gap-2 font-mono text-xs">
              <span className="px-2.5 py-1 bg-pine font-semibold rounded-[2px]">{tema.codigo}</span>
              <span className="px-2.5 py-1 bg-paper-surface text-ink font-semibold tabular-nums rounded-[2px]">
                {tema.duracaoMinutos} min
              </span>
              <span className="px-2.5 py-1 border border-white/40 rounded-[2px]">{tema.formatos}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.08]">{tema.titulo}</h1>
            {tema.subtitulo && <p className="text-base sm:text-lg text-white/85">{tema.subtitulo}</p>}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-10">
            <section className="space-y-3">
              <h2 className="font-mono text-xs font-semibold text-pine uppercase">Objetivo</h2>
              <p className="font-display text-xl sm:text-2xl text-ink leading-snug">{tema.descricaoCurta}</p>
              <p className="text-base text-ink-muted leading-relaxed">{tema.descricaoCompleta}</p>
            </section>

            {tema.topicosProgramaticos?.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-mono text-xs font-semibold text-pine uppercase">Conteúdo programático</h2>
                <ol className="ruled-paper border border-paper-border rounded-[6px] divide-y divide-paper-border/70">
                  {tema.topicosProgramaticos.map((topico, idx) => (
                    <li key={topico} className="grid grid-cols-[2.75rem_1fr] items-start">
                      <span className="pt-4 text-center font-mono text-xs font-bold text-stamp tabular-nums">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <p className="py-3.5 px-4 text-sm sm:text-base text-ink">{topico}</p>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <section className="space-y-3">
              <h2 className="font-mono text-xs font-semibold text-pine uppercase">Público indicado</h2>
              <p className="text-base text-ink leading-relaxed">{tema.publicoAlvo}</p>
            </section>
          </div>

          {/* Ficha lateral fixa */}
          <aside className="lg:col-span-4">
            <div className="lg:sticky lg:top-28 ledger-sheet p-6 space-y-5">
              <h2 className="font-mono text-xs font-semibold text-ink uppercase border-b border-paper-border pb-2">
                Ficha da palestra
              </h2>
              <dl className="grid grid-cols-2 lg:grid-cols-1 gap-4 text-sm">
                <div>
                  <dt className="font-mono text-[11px] text-ink-muted uppercase">Duração</dt>
                  <dd className="font-display text-2xl font-bold text-ink tabular-nums">{tema.duracaoMinutos} min</dd>
                  <dd className="text-xs text-ink-muted">inclui perguntas</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] text-ink-muted uppercase">Formatos</dt>
                  <dd className="font-medium text-ink">{tema.formatos}</dd>
                </div>
              </dl>

              {tema.entregaveis?.length > 0 && (
                <div className="pt-4 border-t border-paper-border">
                  <h3 className="font-mono text-[11px] font-semibold text-ink uppercase mb-2">Material incluso</h3>
                  <ul className="space-y-2 text-sm text-ink-muted">
                    {tema.entregaveis.map((item) => (
                      <li key={item} className="flex gap-2.5">
                        <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 rotate-45 bg-pine shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-4 border-t border-paper-border space-y-2.5">
                <Link
                  href={`/solicitar?temaId=${tema.id}`}
                  className="no-print w-full inline-flex items-center justify-center min-h-[52px] px-5 text-sm font-semibold text-white bg-pine hover:bg-pine-dark rounded-[2px] shadow-[4px_4px_0_rgba(14,59,44,0.2)]"
                >
                  Solicitar esta palestra
                </Link>
                <BotaoImprimirEmenta />
                <p className="no-print font-mono text-[11px] text-ink-muted text-center">
                  O tema já vem selecionado na ficha.
                </p>
              </div>
            </div>
          </aside>
        </div>

        {outros.length > 0 && (
          <section className="mt-16 pt-10 border-t border-paper-border">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-6">Outras palestras</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {outros.map((t) => {
                const ti = imagemDoTema(t.slug, todos.findIndex((x) => x.id === t.id));
                return (
                  <article key={t.id} className="group relative">
                    <div className="photo-frame zoom-on-hover" style={{ aspectRatio: "3/2" }}>
                      <Image src={ti.src} alt={ti.alt} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" />
                    </div>
                    <p className="mt-3 font-mono text-[11px] text-ink-muted">
                      {t.codigo} · {t.duracaoMinutos} min
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-ink leading-snug group-hover:text-pine">
                      <Link href={`/temas/${t.slug}`} className="after:absolute after:inset-0">
                        {t.titulo}
                      </Link>
                    </h3>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
