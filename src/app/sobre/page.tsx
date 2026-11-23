import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Figura } from "@/components/Figura";
import { IMG } from "@/lib/images";

export const metadata = {
  title: "Trajetória Profissional & Metodologia de Ensino",
  description:
    "Conheça a trajetória profissional, áreas de atuação e metodologia de educação financeira de Daniel Takeo Aihara para empresas, universidades e cooperativas.",
};

export default function SobrePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-14">
      {/* Cabeçalho Institucional com Fotografia Editorial */}
      <header className="ledger-sheet overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span className="stamp-badge">PERFIL PROFISSIONAL &amp; DOCÊNCIA</span>
              <span className="text-ink-muted">Uberlândia, MG · Atendimento Nacional</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink tracking-tight leading-[1.08]">
              Daniel Takeo Aihara
            </h1>
            <p className="text-base sm:text-lg text-ink-muted leading-relaxed">
              Bacharel em Ciências Contábeis, profissional da área financeira, educador e
              palestrante dedicado a traduzir orçamento doméstico, indicadores econômicos,
              governança contábil, crédito e formação patrimonial em decisões práticas para
              trabalhadores, estudantes universitários e gestores.
            </p>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-6 border-t border-paper-border">
            <div>
              <dt className="font-mono text-[11px] text-ink-muted uppercase">Formação &amp; Base</dt>
              <dd className="font-display text-lg font-bold text-ink mt-0.5">
                Ciências Contábeis &amp; Finanças
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] text-ink-muted uppercase">Diretriz Ética</dt>
              <dd className="font-display text-lg font-bold text-pine mt-0.5">
                100% Isenção Comercial
              </dd>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <dt className="font-mono text-[11px] text-ink-muted uppercase">Contato Direto</dt>
              <dd className="font-mono text-sm font-bold text-ink mt-1">
                <a href="mailto:dtakeo@gmail.com" className="hover:text-pine underline">
                  dtakeo@gmail.com
                </a>
              </dd>
            </div>
          </dl>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
            <Link
              href="/solicitar"
              className="inline-flex items-center justify-center min-h-[48px] px-6 py-2.5 text-sm font-semibold text-white bg-pine hover:bg-pine-dark rounded-[2px] transition-colors"
            >
              Convidar Daniel para um Evento
            </Link>
            <a
              href="https://www.linkedin.com/in/daniel-takeo-aihara-76a591b7/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center min-h-[48px] px-6 py-2.5 text-sm font-semibold text-ink bg-paper-bg border border-ink hover:bg-paper-alt rounded-[2px] transition-colors"
            >
              Perfil no LinkedIn ↗
            </a>
            <Link
              href="/temas"
              className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 text-sm font-semibold text-ink bg-paper-bg border border-paper-border hover:border-ink rounded-[2px] transition-colors"
            >
              Catálogo de Palestras
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[24rem] sm:min-h-[30rem] p-3">
          <div className="relative w-full h-full min-h-[22rem] sm:min-h-[28rem] rounded-[20px] overflow-hidden border border-white/80 shadow-lg bg-paper-alt">
            <Image
              src={IMG.danielRetratoEditorial}
              alt="Daniel Takeo Aihara — Retrato Profissional"
              fill
              priority
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover object-[center_12%]"
              unoptimized
            />
            <div className="absolute inset-x-3 bottom-3 p-4 rounded-2xl bg-black/65 sm:bg-black/55 sm:backdrop-blur-sm border border-white/20 text-white">
              <p className="font-mono text-[11px] text-[#9ce2c6]">
                DANIEL TAKEO AIHARA · CIÊNCIAS CONTÁBEIS &amp; FINANÇAS
              </p>
              <p className="text-xs text-white/90">
                Linguagem acessível, rigor técnico e respeito à realidade de cada plateia.
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Galeria Real de Atuação em Palco e Metodologia */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <Figura
            src={IMG.danielPalcoCorporativo}
            alt="Daniel Takeo Aihara apresentando palestra de educação financeira para executivos e equipes"
            aspectRatio="aspect-[4/5]"
            badge="ATUAÇÃO EM AUDITÓRIO"
            caption="Apresentações estruturadas com estudos de caso reais, quadros claros de fluxo de caixa e sessão aberta de perguntas."
          />

          <Figura
            src={IMG.danielPalestraAuditorio}
            alt="Daniel Takeo Aihara durante dinâmica presencial com público corporativo"
            aspectRatio="aspect-[4/3]"
            badge="DINÂMICA PARTICIPATIVA"
            caption="Engajamento direto com a plateia para transformar conceitos de juros, inflação e orçamento em ação imediata."
          />
        </div>

        <div className="lg:col-span-7 space-y-8">
          <div className="ledger-sheet p-6 sm:p-10 space-y-6 editorial-prose">
            <h2>Por que falar de finanças sem jargões nem promessas fáceis</h2>
            <p>
              A maior parte do estresse financeiro dentro de famílias e organizações brasileiras
              não nasce da falta de produtos financeiros sofisticados, mas da ausência de um
              método claro de previsibilidade mensal. Quando colaboradores enfrentam descontrole
              orçamentário e juros rotativos, o reflexo aparece na saúde emocional, na queda de
              concentração, na segurança do trabalho e no clima organizacional.
            </p>
            <p>
              A atuação de <strong>Daniel Takeo Aihara</strong> combina a formação em{" "}
              <strong>Ciências Contábeis</strong> e a experiência técnica na área financeira com a
              clareza do planejamento orçamentário estruturado em quatro pilares de decisão — onde
              a tomada de consciência sobre entradas, proteção patrimonial e despesas precede
              qualquer ferramenta complexa.
            </p>

            <h2>Três Compromissos Inegociáveis em Sala e Auditório</h2>
            <ul>
              <li>
                <strong>Isenção comercial absoluta:</strong> as palestras não vendem produtos
                bancários, carteiras recomendadas, corretoras, cursos paralelos nem fórmulas de
                enriquecimento rápido. O contratante tem total segurança institucional sobre o que
                será dito no palco.
              </li>
              <li>
                <strong>Aderência à realidade brasileira:</strong> todos os exemplos são
                construídos sobre regras reais de salário líquido, FGTS, INSS, crédito consignado,
                rotativo do cartão, FGC, Tesouro Direto e tributação vigente no Brasil.
              </li>
              <li>
                <strong>Calibragem prévia para o público contratante:</strong> um encontro para
                jovens aprendizes ou universitários de 20 anos utiliza casos e exercícios
                completamente distintos de uma palestra para associados de uma CDL ou cooperativa.
              </li>
            </ul>
          </div>

          {/* Públicos e Instituições Atendidas */}
          <aside className="ledger-sheet p-6 sm:p-8 space-y-6">
            <h2 className="font-mono text-xs font-semibold text-ink uppercase border-b border-paper-border pb-3">
              Frentes de Atuação Institucional
            </h2>

            <dl className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
              <div className="space-y-2 border-l-2 border-pine pl-4">
                <dt className="font-mono text-xs font-semibold text-pine">
                  1. EMPRESAS &amp; INDÚSTRIAS (RH / SIPAT)
                </dt>
                <dd className="text-ink-muted leading-relaxed">
                  Programas de bem-estar e saúde financeira para redução do estresse com dívidas e
                  uso consciente do salário, décimo terceiro e crédito consignado.
                </dd>
              </div>
              <div className="space-y-2 border-l-2 border-pine pl-4">
                <dt className="font-mono text-xs font-semibold text-pine">
                  2. UNIVERSIDADES &amp; ESCOLAS TÉCNICAS
                </dt>
                <dd className="text-ink-muted leading-relaxed">
                  Semanas acadêmicas e aulas magnas focadas na gestão dos primeiros salários,
                  bolsas de estágio, limite de cartão e efeito do tempo nos investimentos.
                </dd>
              </div>
              <div className="space-y-2 border-l-2 border-pine pl-4">
                <dt className="font-mono text-xs font-semibold text-pine">
                  3. ASSOCIAÇÕES, CDLs &amp; COOPERATIVAS
                </dt>
                <dd className="text-ink-muted leading-relaxed">
                  Encontros voltados a pequenos e médios empresários e cooperados sobre disciplina
                  de caixa, pró-labore e separação entre contas PF e PJ.
                </dd>
              </div>
            </dl>

            <div className="pt-4 border-t border-paper-border flex flex-col sm:flex-row gap-3">
              <Link
                href="/temas"
                className="flex-1 inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-sm font-semibold text-ink bg-paper-bg border border-paper-border hover:border-ink rounded-[2px] transition-colors"
              >
                Consultar Ementas das Palestras
              </Link>
              <Link
                href="/solicitar"
                className="flex-1 inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-pine hover:bg-pine-dark rounded-[2px] transition-colors"
              >
                Solicitar Proposta com Protocolo
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
