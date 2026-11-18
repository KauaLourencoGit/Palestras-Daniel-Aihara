"use client";

import React from "react";
import { Printer } from "lucide-react";

export default function BotaoImprimirEmenta() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-xs font-mono font-semibold text-ink bg-paper-bg border border-paper-border hover:border-ink rounded-[2px] transition-colors"
    >
      <Printer className="w-4 h-4 text-pine" aria-hidden="true" />
      Baixar Ementa Executiva (PDF / 1 pág.)
    </button>
  );
}
