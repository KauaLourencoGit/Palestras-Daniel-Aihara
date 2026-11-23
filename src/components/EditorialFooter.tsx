import React from "react";
import Link from "next/link";
import Image from "next/image";
import { IMG } from "@/lib/images";

export default function EditorialFooter() {
  return (
    <footer className="mt-20 bg-pine-dark text-paper-bg cv-auto">
      {/* Faixa de chamada executiva com fotografia real do Daniel em palestra */}
      <div className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <Image
            src={IMG.danielPalcoCorporativo}
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-top opacity-20"
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-r from-pine-dark via-pine-dark/95 to-pine-dark/65" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 font-mono text-xs text-[#9ce2c6] uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-[#34d399]" aria-hidden="true" />
              Retorno de Viabilidade em até 2 Dias Úteis · Protocolo Oficial
            </div>
            <p className="font-display text-2xl sm:text-4xl font-bold leading-tight max-w-2xl text-white">
              Planejando uma SIPAT, convenção corporativa, semana acadêmica ou encontro de cooperados?
            </p>
            <p className="text-sm sm:text-base text-[#c9dbd2] max-w-xl">
              Envie os dados preliminares do evento para verificar disponibilidade na agenda de
              Daniel Takeo Aihara e receber uma proposta sob medida com pré-reserva de 7 dias.
            </p>
          </div>
          <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-3">
            <Link
              href="/solicitar"
              className="inline-flex items-center justify-center min-h-[48px] px-6 text-sm font-semibold bg-paper-bg text-pine-dark hover:bg-white transition-colors rounded-[2px] shadow-sm"
            >
              Solicitar Proposta e Data
            </Link>
            <Link
              href="/contato"
              className="inline-flex items-center justify-center min-h-[48px] px-6 text-sm font-semibold border border-white/35 text-white hover:border-white hover:bg-white/5 transition-colors rounded-[2px]"
            >
              Falar com a Assessoria / Dúvidas
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="relative w-12 h-12 rounded-full overflow-hidden border border-white/30 shrink-0">
                <Image
                  src={IMG.danielRetratoBlazer}
                  alt="Daniel Takeo Aihara"
                  fill
                  sizes="48px"
                  className="object-cover object-top"
                  unoptimized
                />
              </div>
              <div>
                <p className="font-display text-xl font-bold text-white leading-tight">
                  Daniel Takeo Aihara
                </p>
                <p className="font-mono text-xs text-[#9fbcae]">
                  Educação Financeira &amp; Governança Orçamentária
                </p>
              </div>
            </div>
            <p className="text-sm text-[#c9dbd2] max-w-md leading-relaxed">
              Palestras presenciais e online sobre orçamento familiar, prevenção ao
              superendividamento, indicadores econômicos e gestão de caixa para empresas,
              universidades, escolas e instituições em todo o Brasil.
            </p>
            <p className="font-mono text-[11px] text-[#9fbcae] max-w-md border-l-2 border-white/25 pl-3">
              Isenção Comercial: todo o conteúdo apresentado possui finalidade estritamente
              educativa, sem venda de produtos bancários ou recomendação individual de ativos.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-xs">
              <a
                href="https://www.linkedin.com/in/daniel-takeo-aihara-76a591b7/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-[38px] px-3 border border-white/25 hover:border-white text-white rounded-[2px] transition-colors"
              >
                LinkedIn Oficial ↗
              </a>
              <a
                href="mailto:dtakeo@gmail.com"
                className="inline-flex items-center min-h-[38px] px-3 border border-white/25 hover:border-white text-[#dfe9e4] hover:text-white rounded-[2px] transition-colors"
              >
                dtakeo@gmail.com
              </a>
            </div>
          </div>

          <nav aria-label="Rodapé — navegação" className="lg:col-span-3 space-y-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#9fbcae]">
              Mapa do Site
            </h2>
            <ul className="space-y-2 text-sm">
              {[
                ["/", "Início & Metodologia"],
                ["/temas", "Catálogo de Palestras"],
                ["/solicitar", "Solicitar Palestra (Protocolo)"],
                ["/sobre", "Trajetória Profissional"],
                ["/conteudos", "Artigos & Publicações"],
                ["/contato", "Contato & WhatsApp"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-[#dfe9e4] hover:text-white hover:underline underline-offset-4 inline-block py-0.5"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-4 space-y-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#9fbcae]">
              Privacidade &amp; Governança (LGPD)
            </h2>
            <p className="text-sm text-[#c9dbd2] leading-relaxed">
              Os dados informados nas solicitações são utilizados exclusivamente para análise de
              agenda e envio de proposta comercial, com proteção por Row Level Security e
              anonimização após 24 meses.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <Link
                href="/admin"
                className="inline-flex items-center min-h-[40px] px-3.5 font-mono text-xs border border-white/25 hover:border-white text-white/90 hover:text-white rounded-[2px] transition-colors"
              >
                Mesa Operacional (Acesso Restrito)
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono text-[#9fbcae]">
          <p>© {new Date().getFullYear()} Daniel Takeo Aihara · Uberlândia, MG · Brasil</p>
          <p>Auditoria de Agenda Sem Conflito &amp; Gestão por Protocolo</p>
        </div>
      </div>
    </footer>
  );
}
