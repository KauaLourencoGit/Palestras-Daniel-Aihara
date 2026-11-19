import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { listarTemas, obterTemaPorSlug } from "@/lib/store";
import { IMG, imagemDoTema } from "@/lib/images";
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* Capa Liquid Glass Dark com fotografia real de palco ao fundo */}
      <header className="relative liquid-glass-dark text-white overflow-hidden p-6 sm:p-10 lg:p-12">
        <div className="absolute inset-0">
          <Image
            src={IMG.danielPalcoCorporativo}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[center_20%] opacity-20"
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#062218] via-[#062218]/90 to-[#062218]/50" />
        </div>

        <div className="relative space-y-6 max-w-4xl">
          <nav aria-label="Você está em" className="font-mono text-xs text-white/75 flex items-center gap-2">
            <Link href="/temas" className="hover:text-white underline underline-offset-4">
              Catálogo de Palestras
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#9ce2c6] font-semibold">{tema.codigo}</span>
          </nav>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 font-mono text-xs">
              <span className="px-3 py-1 bg-white/15 backdrop-blur-md border border-white/25 text-[#9ce2c6] font-semibold rounded-full">
                {tema.codigo}
              </span>
              <span className="px-3 py-1 bg-white text-ink font-semibold tabular-nums rounded-full">
                Duração: {tema.duracaoMinutos} min
              </span>
              <span className="px-3 py-1 border border-white/35 rounded-full">
                {tema.formatos}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.08]">
              {tema.titulo}
            </h1>
            {tema.subtitulo && (
              <p className="text-base sm:text-lg text-white/85 leading-relaxed">
                {tema.subtitulo}
              </p>
            )}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-8 space-y-8">
          {/* Diagrama Visual da Pauta em 3:2 com object-contain (100% visível sem cortes) */}
          <section className="ledger-sheet p-4 sm:p-6 space-y-3">
            <div className="flex items-center justify-between font-mono text-xs text-ink-muted px-1">
              <span className="font-semibold text-pine uppercase">
                Quadro Visual da Ementa ({tema.codigo})
              </span>
              <span>Proporção integral 3:2</span>
            </div>
            <div
              className="photo-frame diagram-contain w-full"
              style={{ aspectRatio: "3/2" }}
            >
              <Image
                src={img.src}
                alt={img.alt}
                fill
                priority
                sizes="(min-width: 1024px) 60vw, 100vw"
                className="object-contain object-center p-2"
                unoptimized
              />
            </div>
          </section>

          <section className="ledger-sheet p-6 sm:p-8 space-y-4">
            <h2 className="font-mono text-xs font-semibold text-pine uppercase tracking-wider">
              Objetivo &amp; Abordagem
            </h2>
            <p className="font-display text-xl sm:text-2xl text-ink leading-snug">
              {tema.descricaoCurta}
            </p>
            <p className="text-base text-ink-muted leading-relaxed">
              {tema.descricaoCompleta}
            </p>
          </section>

          {tema.topicosProgramaticos?.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-mono text-xs font-semibold text-pine uppercase tracking-wider px-1">
                Conteúdo Programático da Palestra
              </h2>
              <ol className="ledger-sheet divide-y divide-black/10 overflow-hidden">
                {tema.topicosProgramaticos.map((topico, idx) => (
                  <li key={topico} className="grid grid-cols-[3.25rem_1fr] items-start hover:bg-white/45 transition-colors">
                    <span className="pt-4 text-center font-mono text-xs font-bold text-stamp tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <p className="py-3.5 px-4 text-sm sm:text-base text-ink font-medium">
                      {topico}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="ledger-sheet p-6 sm:p-8 space-y-2">
            <h2 className="font-mono text-xs font-semibold text-pine uppercase tracking-wider">
              Público Indicado
            </h2>
            <p className="text-base text-ink leading-relaxed">{tema.publicoAlvo}</p>
          </section>
        </div>

        {/* Ficha lateral fixa Liquid Glass */}
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-28 ledger-sheet p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-black/10">
              <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-sm shrink-0">
                <Image
                  src={IMG.danielRetratoExecutivo}
                  alt="Daniel Takeo Aihara"
                  fill
                  sizes="48px"
                  className="object-cover object-top"
                  unoptimized
                />
              </div>
              <div>
                <p className="font-mono text-[10px] font-semibold text-pine uppercase">
                  Palestrante
                </p>
                <p className="font-display text-base font-bold text-ink">
                  Daniel Takeo Aihara
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 lg:grid-cols-1 gap-4 text-sm">
              <div className="p-3.5 rounded-2xl bg-white/55 border border-white/80">
                <dt className="font-mono text-[11px] text-ink-muted uppercase">Carga Horária</dt>
                <dd className="font-display text-2xl font-bold text-ink tabular-nums mt-0.5">
                  {tema.duracaoMinutos} min
                </dd>
                <dd className="text-xs text-ink-muted">inclui sessão de perguntas</dd>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/55 border border-white/80">
                <dt className="font-mono text-[11px] text-ink-muted uppercase">Formatos</dt>
                <dd className="font-semibold text-ink mt-0.5">{tema.formatos}</dd>
              </div>
            </dl>

            {tema.entregaveis?.length > 0 && (
              <div className="pt-4 border-t border-black/10">
                <h3 className="font-mono text-[11px] font-semibold text-ink uppercase mb-2.5">
                  Entregáveis Inclusos
                </h3>
                <ul className="space-y-2 text-sm text-ink-muted">
                  {tema.entregaveis.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 w-1.5 h-1.5 rounded-full bg-pine shrink-0"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-4 border-t border-black/10 space-y-2.5">
              <Link
                href={`/solicitar?temaId=${tema.id}`}
                className="no-print w-full inline-flex items-center justify-center min-h-[50px] px-5 text-sm font-semibold text-white bg-gradient-to-b from-pine to-pine-dark hover:brightness-110 rounded-full shadow-[0_10px_24px_-6px_rgba(11,79,58,0.45)]"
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
        <section className="no-print pt-10 border-t border-black/10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-6">
            Outras palestras do catálogo
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {outros.map((t) => {
              const ti = imagemDoTema(t.slug, todos.findIndex((x) => x.id === t.id));
              return (
                <article key={t.id} className="group relative ledger-sheet p-4">
                  <div
                    className="photo-frame diagram-contain zoom-on-hover"
                    style={{ aspectRatio: "3/2" }}
                  >
                    <Image
                      src={ti.src}
                      alt={ti.alt}
                      fill
                      sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
                      className="object-contain object-center p-2"
                      unoptimized
                    />
                  </div>
                  <p className="mt-3 font-mono text-[11px] text-pine font-semibold">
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
  );
}
