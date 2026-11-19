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
    <header className="sticky top-0 z-40 bg-paper-surface/95 backdrop-blur-md border-b border-paper-border">
      {/* Faixa superior executiva */}
      <div className="hidden md:block border-b border-paper-border bg-pine-dark text-[11px] font-mono text-[#d7e6df]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34d399]" aria-hidden="true" />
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
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between min-h-[4.25rem] sm:min-h-[4.75rem] gap-4">
          <Link
            href="/"
            className="flex items-center gap-3.5 py-2 min-w-0 group"
            aria-label="Daniel Takeo Aihara — página inicial"
          >
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-full overflow-hidden border-2 border-pine bg-paper-alt shadow-sm">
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
                Educador Financeiro &amp; Palestrante
              </span>
            </div>
          </Link>

          <nav aria-label="Navegação principal" className="hidden lg:flex items-center gap-1">
            {LINKS_NAVEGACAO.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={ativo(item.href) ? "page" : undefined}
                className={`relative px-3.5 py-2 text-sm font-medium transition-colors ${
                  ativo(item.href)
                    ? "text-pine font-semibold after:absolute after:left-3.5 after:right-3.5 after:-bottom-0.5 after:h-0.5 after:bg-pine"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/solicitar"
              className="hidden sm:inline-flex items-center justify-center min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-pine hover:bg-pine-dark transition-colors rounded-[2px] border border-pine-dark shadow-[3px_3px_0_rgba(13,56,41,0.2)]"
            >
              Solicitar Proposta
            </Link>
            <button
              type="button"
              onClick={() => setMenuAberto((v) => !v)}
              aria-expanded={menuAberto}
              aria-controls="menu-mobile"
              aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 border border-paper-border bg-paper-bg text-ink rounded-[2px]"
            >
              {menuAberto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Menu mobile responsivo (360px+) */}
      {menuAberto && (
        <nav
          id="menu-mobile"
          aria-label="Navegação móvel"
          className="lg:hidden fixed inset-x-0 top-[4.25rem] sm:top-[4.75rem] bottom-0 bg-paper-surface border-t border-paper-border overflow-y-auto z-50"
        >
          <ul className="px-4 py-3 divide-y divide-paper-border">
            {LINKS_NAVEGACAO.map((item, i) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={ativo(item.href) ? "page" : undefined}
                  className={`flex items-baseline justify-between min-h-[54px] py-3.5 ${
                    ativo(item.href) ? "text-pine font-bold" : "text-ink"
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
          <div className="px-4 pt-2 pb-8 space-y-3">
            <Link
              href="/solicitar"
              className="w-full inline-flex items-center justify-center min-h-[50px] px-4 text-base font-semibold text-white bg-pine rounded-[2px]"
            >
              Solicitar Proposta e Data
            </Link>
            <Link
              href="/admin"
              className="w-full inline-flex items-center justify-center min-h-[44px] px-4 text-xs font-mono text-ink-muted border border-paper-border rounded-[2px]"
            >
              Área Restrita do Palestrante
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
