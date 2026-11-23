"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { IMG } from "@/lib/images";

const LINKS_NAVEGACAO = [
  { href: "/", label: "Início" },
  { href: "/temas", label: "Catálogo de Palestras" },
  { href: "/sobre", label: "Trajetória & Método" },
  { href: "/conteudos", label: "Artigos" },
  { href: "/contato", label: "Contato" },
];

export default function EditorialHeader() {
  const pathname = usePathname();
  const [menuAberto, setMenuAberto] = useState(false);
  const isPainel = pathname?.startsWith("/admin");

  useEffect(() => {
    setMenuAberto(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuAberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuAberto(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuAberto]);

  const ativo = (href: string) =>
    href === "/" ? pathname === "/" : pathname?.startsWith(href);

  return (
    <header className="sticky top-0 z-40 px-2 sm:px-4 pt-2 sm:pt-3">
      <div className="max-w-7xl mx-auto">
        {/* Faixa superior executiva translúcida */}
        <div className="hidden md:flex items-center justify-between gap-4 px-5 py-1.5 mb-2 rounded-full liquid-glass-dark text-[11px] font-mono text-[#d7e6df]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <span className="w-2 h-2 rounded-full bg-[#34d399] shadow-[0_0_8px_#34d399]" aria-hidden="true" />
              DANIEL TAKEO AIHARA · EDUCAÇÃO FINANCEIRA
            </span>
            <span aria-hidden="true" className="text-white/30">|</span>
            <span>Palestras Corporativas, SIPAT, Universidades e Cooperativas</span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="https://www.linkedin.com/in/daniel-takeo-aihara-76a591b7/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/85 hover:text-white underline-offset-4 hover:underline"
            >
              LinkedIn
            </a>
            <span aria-hidden="true" className="text-white/30">|</span>
            <a
              href="mailto:dtakeo@gmail.com"
              className="text-white/85 hover:text-white underline-offset-4 hover:underline"
            >
              dtakeo@gmail.com
            </a>
            <span aria-hidden="true" className="text-white/30">|</span>
            <Link
              href="/admin"
              className={`underline-offset-4 hover:underline ${
                isPainel ? "text-[#34d399] font-semibold underline" : "text-white/90 hover:text-white"
              }`}
            >
              {isPainel ? "Mesa Operacional (Ativa)" : "Área do Palestrante"}
            </Link>
          </div>
        </div>

        {/* Barra principal Liquid Glass iOS 26 */}
        <div className="liquid-header px-4 sm:px-6 rounded-[24px]">
          <div className="flex items-center justify-between min-h-[4.25rem] sm:min-h-[4.6rem] gap-4">
            <Link
              href="/"
              className="flex items-center gap-3.5 py-2 min-w-0 group"
              aria-label="Daniel Takeo Aihara — página inicial"
            >
              <div className="relative w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-full overflow-hidden border-2 border-white shadow-md bg-paper-alt">
                <Image
                  src={IMG.danielRetratoExecutivo}
                  alt="Daniel Takeo Aihara"
                  fill
                  sizes="48px"
                  className="object-cover object-top"
                  unoptimized
                />
              </div>
              <div className="min-w-0">
                <span className="block font-display text-lg sm:text-xl font-bold text-ink tracking-tight leading-none truncate group-hover:text-pine transition-colors">
                  Daniel Takeo Aihara
                </span>
                <span className="block font-mono text-[10px] sm:text-[11px] text-ink-muted mt-1 truncate uppercase tracking-wider">
                  Ciências Contábeis &amp; Educação Financeira
                </span>
              </div>
            </Link>

            <nav aria-label="Navegação principal" className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-white/45 border border-white/70 shadow-inner">
              {LINKS_NAVEGACAO.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={ativo(item.href) ? "page" : undefined}
                  className={`relative px-4 py-1.5 text-sm font-medium rounded-full transition-colors ${
                    ativo(item.href)
                      ? "bg-pine text-white font-semibold shadow-sm"
                      : "text-ink-muted hover:text-ink hover:bg-white/60"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-2.5">
              <Link
                href="/solicitar"
                className="hidden sm:inline-flex items-center justify-center min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-gradient-to-b from-pine to-pine-dark hover:brightness-110 transition-[filter] rounded-full border border-white/25 shadow-[0_8px_20px_-4px_rgba(11,79,58,0.45)]"
              >
                Solicitar Proposta
              </Link>
              <button
                type="button"
                onClick={() => setMenuAberto((v) => !v)}
                aria-expanded={menuAberto}
                aria-controls="menu-mobile"
                aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
                className="lg:hidden inline-flex items-center justify-center w-11 h-11 liquid-pill text-ink"
              >
                {menuAberto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Menu mobile responsivo com fundo sólido para máxima legibilidade (360px+) */}
      {menuAberto && (
        <nav
          id="menu-mobile"
          aria-label="Navegação móvel"
          className="lg:hidden fixed inset-x-3 top-[5.25rem] bottom-4 bg-[#f7f9f8] border border-pine/15 shadow-2xl rounded-[28px] overflow-y-auto z-50 p-5 flex flex-col justify-between"
        >
          <ul className="divide-y divide-black/10">
            {LINKS_NAVEGACAO.map((item, i) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={ativo(item.href) ? "page" : undefined}
                  className={`flex items-baseline justify-between min-h-[54px] py-3.5 px-2 rounded-xl ${
                    ativo(item.href) ? "text-pine font-bold bg-pine/10" : "text-ink"
                  }`}
                >
                  <span className="font-display text-xl font-bold">{item.label}</span>
                  <span className="font-mono text-xs text-ink-muted tabular-nums">
                    0{i + 1}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="pt-4 space-y-3">
            <Link
              href="/solicitar"
              className="w-full inline-flex items-center justify-center min-h-[50px] px-4 text-base font-semibold text-white bg-gradient-to-b from-pine to-pine-dark rounded-full shadow-md"
            >
              Solicitar Proposta e Data
            </Link>
            <Link
              href="/admin"
              className="w-full inline-flex items-center justify-center min-h-[44px] px-4 text-xs font-mono text-ink-muted liquid-pill"
            >
              Área Restrita do Palestrante
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
