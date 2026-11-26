"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function ContatoPage() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [assunto, setAssunto] = useState("Dúvida sobre formato de palestra");
  const [mensagem, setMensagem] = useState("");
  const [website, setWebsite] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  function validarLocalmente(): boolean {
    const novosErros: Record<string, string> = {};
    if (nome.trim().length < 2) {
      novosErros.nome = "Informe seu nome completo (mínimo 2 caracteres).";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      novosErros.email = "Informe um endereço de e-mail válido para resposta.";
    }
    if (mensagem.trim().length < 5) {
      novosErros.mensagem = "Escreva uma mensagem com pelo menos 5 caracteres.";
    }
    setErrosCampo(novosErros);
    return Object.keys(novosErros).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setSucesso(null);

    if (!validarLocalmente()) {
      return;
    }

    setEnviando(true);

    try {
      const res = await fetch("/api/publico/contato", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, email, assunto, mensagem, website }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.detalhes?.campo) {
          setErrosCampo((prev) => ({
            ...prev,
            [String(data.detalhes.campo)]: data.mensagem,
          }));
        }
        setErro(data.mensagem || "Não foi possível enviar a mensagem.");
      } else {
        setSucesso(data.mensagem);
        setErrosCampo({});
        setNome("");
        setEmail("");
        setMensagem("");
      }
    } catch {
      setErro("Falha de conexão ao enviar sua mensagem. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <header className="border-b border-paper-border pb-8 space-y-3">
        <p className="font-mono text-xs font-semibold text-pine uppercase tracking-wider">
          CANAL DIRETO DE ATENDIMENTO &amp; ASSESSORIA
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink tracking-tight">
          Contato Geral &amp; Dúvidas Preliminares
        </h1>
        <p className="text-base sm:text-lg text-ink-muted max-w-2xl">
          Se você já possui uma data e formato estimados para o seu evento, recomendamos usar a{" "}
          <Link href="/solicitar" className="text-pine font-semibold underline">
            Ficha de Solicitação de Palestra
          </Link>{" "}
          para gerar protocolo imediato. Para dúvidas gerais ou imprensa, utilize o formulário
          abaixo.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 ledger-sheet p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-mono text-xs font-semibold text-ink uppercase border-b border-paper-border pb-2">
            Enviar Mensagem para a Caixa do Painel
          </h2>

          {/* Honeypot */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contato-website">Não preencha este campo</label>
            <input
              id="contato-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          {erro && (
            <div
              role="alert"
              className="p-4 border border-stamp bg-stamp-subtle text-stamp text-sm rounded-[2px]"
            >
              <strong className="font-mono text-xs uppercase block mb-0.5">
                Atenção na validação
              </strong>
              {erro}
            </div>
          )}

          {sucesso && (
            <div
              role="status"
              className="p-4 border border-pine bg-pine-subtle text-pine text-sm rounded-[2px]"
            >
              <strong className="font-mono text-xs uppercase block mb-0.5">
                Mensagem Registrada
              </strong>
              {sucesso}
            </div>
          )}

          <div>
            <label
              htmlFor="contato-nome"
              className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
            >
              Seu Nome Completo *
            </label>
            <input
              id="contato-nome"
              type="text"
              required
              autoComplete="name"
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                if (errosCampo.nome) setErrosCampo((prev) => ({ ...prev, nome: "" }));
              }}
              aria-invalid={Boolean(errosCampo.nome)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
            />
            {errosCampo.nome && (
              <p className="text-xs text-stamp font-medium mt-1" role="alert">
                {errosCampo.nome}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contato-email"
              className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
            >
              E-mail para Resposta *
            </label>
            <input
              id="contato-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errosCampo.email) setErrosCampo((prev) => ({ ...prev, email: "" }));
              }}
              aria-invalid={Boolean(errosCampo.email)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
            />
            {errosCampo.email && (
              <p className="text-xs text-stamp font-medium mt-1" role="alert">
                {errosCampo.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contato-assunto"
              className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
            >
              Assunto
            </label>
            <select
              id="contato-assunto"
              value={assunto}
              onChange={(e) => setAssunto(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
            >
              <option value="Dúvida sobre formato de palestra">
                Dúvida sobre formato de palestra
              </option>
              <option value="Convite para podcast, entrevista ou painel">
                Convite para podcast, entrevista ou painel
              </option>
              <option value="Parceria institucional / acadêmica">
                Parceria institucional / acadêmica
              </option>
              <option value="Direitos de titular de dados (LGPD)">
                Direitos de titular de dados (LGPD)
              </option>
            </select>
          </div>

          <div>
            <label
              htmlFor="contato-mensagem"
              className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
            >
              Mensagem *
            </label>
            <textarea
              id="contato-mensagem"
              rows={5}
              required
              value={mensagem}
              onChange={(e) => {
                setMensagem(e.target.value);
                if (errosCampo.mensagem) {
                  setErrosCampo((prev) => ({ ...prev, mensagem: "" }));
                }
              }}
              aria-invalid={Boolean(errosCampo.mensagem)}
              className="w-full p-3.5 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
            />
            {errosCampo.mensagem && (
              <p className="text-xs text-stamp font-medium mt-1" role="alert">
                {errosCampo.mensagem}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={enviando}
            className="w-full sm:w-auto inline-flex items-center justify-center min-h-[48px] px-6 py-3 text-sm font-semibold text-white bg-pine hover:bg-pine-dark disabled:opacity-60 rounded-[2px]"
          >
            {enviando ? "Enviando mensagem..." : "Enviar Mensagem"}
          </button>
        </form>

        <aside className="lg:col-span-5 space-y-6">
          <div className="ledger-sheet p-6 space-y-4">
            <h2 className="font-mono text-xs font-semibold text-ink uppercase border-b border-paper-border pb-2">
              Canais Diretos, LinkedIn &amp; WhatsApp
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              Prefere conversar diretamente ou acompanhar a atuação profissional de Daniel Takeo
              Aihara pelo LinkedIn?
            </p>
            <div className="space-y-2.5">
              <a
                href="https://www.linkedin.com/in/daniel-takeo-aihara-76a591b7/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center min-h-[48px] px-5 py-3 text-sm font-semibold text-white bg-pine hover:bg-pine-dark transition-colors rounded-[2px]"
              >
                Conectar no LinkedIn Oficial →
              </a>
              <a
                href="mailto:dtakeo@gmail.com?subject=Convite%20para%20Palestra%20—%20Daniel%20Takeo%20Aihara"
                className="w-full inline-flex items-center justify-center min-h-[48px] px-5 py-3 text-sm font-semibold text-ink bg-paper-surface border border-ink hover:bg-paper-alt transition-colors rounded-[2px]"
              >
                Enviar E-mail Direto (dtakeo@gmail.com)
              </a>
              <a
                href="https://wa.me/5534999990000?text=Ol%C3%A1%20Daniel%2C%20gostaria%20de%20conversar%20sobre%20uma%20palestra%20de%20educa%C3%A7%C3%A3o%20financeira."
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center min-h-[48px] px-5 py-3 text-sm font-semibold text-ink bg-paper-alt border border-paper-border hover:border-ink transition-colors rounded-[2px]"
              >
                Iniciar Conversa via WhatsApp
              </a>
            </div>
            <dl className="pt-3 border-t border-paper-border space-y-2.5 text-xs font-mono">
              <div>
                <dt className="text-ink-muted">E-MAIL OFICIAL</dt>
                <dd className="text-ink font-semibold">
                  <a href="mailto:dtakeo@gmail.com" className="hover:text-pine underline">
                    dtakeo@gmail.com
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">LINKEDIN PROFISSIONAL</dt>
                <dd className="text-ink font-semibold truncate">
                  <a
                    href="https://www.linkedin.com/in/daniel-takeo-aihara-76a591b7/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-pine underline"
                  >
                    linkedin.com/in/daniel-takeo-aihara-76a591b7
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">ATENDIMENTO</dt>
                <dd className="text-ink font-semibold">
                  Presencial e Online em todo o Brasil
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
