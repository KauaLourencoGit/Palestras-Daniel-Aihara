"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AdminLoginPage() {
  const router = useRouter();
  const isDemoMode = process.env.NODE_ENV !== "production";
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, senha }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErro(
          data.mensagem || "Credenciais inválidas. Verifique seu e-mail e senha."
        );
      } else {
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setErro("Falha de comunicação com o servidor. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="ledger-sheet p-7 sm:p-9 space-y-6">
        <header className="border-b border-paper-border pb-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="stamp-badge">ACESSO RESTRITO</span>
            <span className="font-mono text-xs text-ink-muted">AUTENTICAÇÃO SEGURA</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink pt-1">
            Mesa Operacional — Daniel Aihara
          </h1>
          <p className="text-xs text-ink-muted">
            Autentique-se para gerenciar solicitações de palestra, propostas, pré-reservas e
            bloqueios de agenda.
          </p>
        </header>

        {erro && (
          <div
            role="alert"
            className="p-3.5 border border-stamp bg-stamp-subtle text-stamp text-xs font-medium rounded-[2px]"
          >
            {erro}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
            >
              E-mail do Administrador
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
            />
          </div>

          <div>
            <label
              htmlFor="login-senha"
              className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
            >
              Senha de Acesso
            </label>
            <input
              id="login-senha"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••••••"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
            />
          </div>

          <button
            type="submit"
            disabled={carregando}
            className="w-full inline-flex items-center justify-center min-h-[48px] px-5 py-3 text-sm font-semibold text-white bg-pine hover:bg-pine-dark disabled:opacity-60 rounded-[2px]"
          >
            {carregando ? "Verificando credenciais..." : "Entrar na Mesa Operacional"}
          </button>
        </form>

        {/* Atalho visível apenas em desenvolvimento local (oculto em produção real) */}
        {isDemoMode && (
          <footer className="pt-4 border-t border-paper-border bg-paper-bg p-3.5 rounded-[2px] space-y-1.5 font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="text-ink-muted font-semibold">MODO DESENVOLVIMENTO LOCAL:</span>
              <button
                type="button"
                onClick={() => {
                  setEmail("daniel.aihara@exemplo.com");
                  setSenha("admin123456");
                }}
                className="text-pine underline font-semibold hover:text-pine-dark"
              >
                Preencher credenciais locais
              </button>
            </div>
          </footer>
        )}

        <div className="text-center">
          <Link
            href="/"
            className="font-mono text-xs text-ink-muted hover:text-ink underline underline-offset-4"
          >
            Voltar ao site público
          </Link>
        </div>
      </div>
    </div>
  );
}
