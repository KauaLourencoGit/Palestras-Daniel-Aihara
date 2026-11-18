import React from "react";

interface TickerProps {
  itens: string[];
  variante?: "pine" | "paper";
}

/** Faixa corrida de pauta, como a régua de cotações de um jornal econômico. */
export default function Ticker({ itens, variante = "pine" }: TickerProps) {
  const cores =
    variante === "pine"
      ? "bg-pine text-paper-bg border-pine-dark"
      : "bg-paper-alt text-ink border-paper-border";

  const linha = (chave: string, oculto = false) => (
    <span className="ticker-track" aria-hidden={oculto || undefined} key={chave}>
      {itens.map((item, i) => (
        <span key={`${chave}-${i}`} className="inline-flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className={`w-1.5 h-1.5 rotate-45 ${variante === "pine" ? "bg-stamp-subtle" : "bg-stamp"}`}
          />
          {item}
        </span>
      ))}
    </span>
  );

  return (
    <div className={`border-y ${cores}`}>
      <div className="ticker py-3 font-mono text-xs sm:text-sm font-medium uppercase tracking-wide">
        {/* Duas cópias para o laço contínuo; a segunda fica oculta para leitores de tela */}
        <span className="inline-flex">
          {linha("a")}
          {linha("b", true)}
        </span>
      </div>
    </div>
  );
}
