"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { PalestraTema } from "@/lib/types";

const UFS_BRASIL = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO",
  "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI",
  "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
];

interface ProtocoloEmitido {
  protocolo: string;
  duplicada: boolean;
  organizacao: string;
  temaTitulo: string;
  dataDesejada: string;
  formato: string;
  mensagem: string;
}

function formatarDataBr(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function calcularDataMinimaPadrao(): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + 8);
  return dt.toISOString().slice(0, 10);
}

function FormularioSolicitacaoContent() {
  const searchParams = useSearchParams();
  const temaIdQuery = searchParams.get("temaId") || "";

  const [temas, setTemas] = useState<PalestraTema[]>([]);
  const [organizacao, setOrganizacao] = useState("");
  const [nomeContato, setNomeContato] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [dataDesejada, setDataDesejada] = useState(calcularDataMinimaPadrao);
  const [dataAlternativa, setDataAlternativa] = useState("");
  const [cidade, setCidade] = useState("");
  const [estado, setEstado] = useState("MG");
  const [formato, setFormato] = useState<"PRESENCIAL" | "ONLINE">("PRESENCIAL");
  const [perfilPublico, setPerfilPublico] = useState("");
  const [publicoEstimado, setPublicoEstimado] = useState("");
  const [temaId, setTemaId] = useState<string>(temaIdQuery);
  const [mensagem, setMensagem] = useState("");
  const [consentimento, setConsentimento] = useState(false);
  const [website, setWebsite] = useState(""); // Honeypot

  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({});
  const [erroServidor, setErroServidor] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [comprovante, setComprovante] = useState<ProtocoloEmitido | null>(null);

  useEffect(() => {
    fetch("/api/publico/temas")
      .then((r) => r.json())
      .then((lista: PalestraTema[]) => {
        setTemas(lista);
        if (temaIdQuery) {
          setTemaId(temaIdQuery);
        } else if (lista.length > 0 && !temaId) {
          setTemaId(String(lista[0].id));
        }
      })
      .catch(() => {});
  }, [temaIdQuery]);

  function validarLocalmente(): boolean {
    const novosErros: Record<string, string> = {};

    if (organizacao.trim().length < 2) {
      novosErros.organizacao =
        "Informe o nome da empresa, escola ou instituição (mínimo 2 caracteres).";
    }
    if (nomeContato.trim().length < 2) {
      novosErros.nomeContato =
        "Informe o nome completo do responsável pelo contato.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      novosErros.email = "Informe um endereço de e-mail válido para receber a proposta.";
    }
    if (!dataDesejada) {
      novosErros.dataDesejada = "Selecione a data desejada para a palestra.";
    } else {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      const minDate = new Date(hoje);
      minDate.setDate(minDate.getDate() + 7);
      const escolhida = new Date(`${dataDesejada}T12:00:00`);
      if (escolhida < minDate) {
        const minIso = minDate.toISOString().slice(0, 10);
        novosErros.dataDesejada = `Escolha uma data a partir de ${formatarDataBr(minIso)} (antecedência mínima de 7 dias).`;
      }
    }
    if (cidade.trim().length < 2) {
      novosErros.cidade = "Informe a cidade de realização ou sede da organização.";
    }
    if (estado.trim().length !== 2) {
      novosErros.estado = "Selecione a UF.";
    }
    if (perfilPublico.trim().length < 2) {
      novosErros.perfilPublico =
        "Descreva brevemente o perfil dos participantes (ex.: Colaboradores na SIPAT, Universitários).";
    }
    if (!consentimento) {
      novosErros.consentimento =
        "Marque a ciência de tratamento de dados (LGPD) para registrar o pedido.";
    }

    setErrosCampo(novosErros);
    return Object.keys(novosErros).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErroServidor(null);

    if (!validarLocalmente()) {
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/publico/solicitacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizacao,
          nomeContato,
          email,
          telefone: telefone || null,
          dataDesejada,
          dataAlternativa: dataAlternativa || null,
          cidade,
          estado,
          formato,
          perfilPublico,
          publicoEstimado: publicoEstimado ? Number(publicoEstimado) : null,
          temaId: temaId ? Number(temaId) : null,
          mensagem: mensagem || null,
          consentimento,
          website,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.detalhes?.campo) {
          setErrosCampo((prev) => ({
            ...prev,
            [String(data.detalhes.campo)]: data.mensagem,
          }));
        }
        setErroServidor(
          data.mensagem ||
            "Não foi possível enviar. Sua solicitação não foi registrada."
        );
      } else {
        setComprovante(data as ProtocoloEmitido);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setErroServidor(
        "Não foi possível enviar devido a falha de rede. Sua solicitação não foi registrada."
      );
    } finally {
      setEnviando(false);
    }
  }

  // PONTO MEMORÁVEL DO DESIGN: CANHOTO OFICIAL DE PROTOCOLO (T06)
  if (comprovante) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <section
          aria-labelledby="titulo-comprovante"
          className="ledger-sheet p-6 sm:p-10 border-2 border-pine space-y-8"
        >
          {/* Cabeçalho do canhoto com carimbo Hanko */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-paper-border pb-6">
            <div className="space-y-1">
              <p className="font-mono text-xs font-semibold text-pine uppercase">
                Comprovante Oficial de Registro de Solicitação
              </p>
              <h1
                id="titulo-comprovante"
                className="font-display text-2xl sm:text-3xl font-bold text-ink"
              >
                {comprovante.duplicada
                  ? "Pedido já registrado anteriormente"
                  : "Recebemos sua solicitação de palestra"}
              </h1>
            </div>

            <div className="border-2 border-stamp bg-stamp-subtle px-4 py-2 text-center rounded-[2px]">
              <span className="block font-mono text-[10px] font-bold text-stamp uppercase tracking-widest">
                受付 · PROTOCOLO OFICIAL
              </span>
              <span className="block font-mono text-2xl font-bold text-stamp tabular-nums tracking-wider">
                {comprovante.protocolo}
              </span>
            </div>
          </div>

          {/* Mensagem oficial da especificação (Seção 11.4 / RN-15) */}
          <div className="p-4 bg-paper-alt/70 border-l-4 border-pine text-sm text-ink leading-relaxed">
            <p className="font-medium">{comprovante.mensagem}</p>
          </div>

          {/* Resumo tabular do pedido */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border border-paper-border bg-paper-bg p-5 rounded-[2px]">
            <div>
              <dt className="font-mono text-xs text-ink-muted uppercase">
                Código do Protocolo
              </dt>
              <dd className="font-mono font-bold text-ink text-base mt-0.5 tabular-nums">
                {comprovante.protocolo}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-ink-muted uppercase">
                Status Inicial no Funil
              </dt>
              <dd className="font-mono font-semibold text-pine mt-0.5">
                NOVA (Aguardando Análise do Daniel)
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-ink-muted uppercase">
                Organização Solicitante
              </dt>
              <dd className="font-medium text-ink mt-0.5">{comprovante.organizacao}</dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-ink-muted uppercase">
                Data Pretendida &amp; Formato
              </dt>
              <dd className="font-mono text-ink mt-0.5 tabular-nums">
                {formatarDataBr(comprovante.dataDesejada)} · {comprovante.formato}
              </dd>
            </div>
            <div className="sm:col-span-2 pt-2 border-t border-paper-border">
              <dt className="font-mono text-xs text-ink-muted uppercase">
                Tema Selecionado
              </dt>
              <dd className="font-medium text-ink mt-0.5">{comprovante.temaTitulo}</dd>
            </div>
          </dl>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
            <Link
              href="/temas"
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 text-sm font-semibold text-ink bg-paper-bg border border-paper-border hover:border-ink rounded-[2px]"
            >
              Voltar ao Catálogo de Ementas
            </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 text-sm font-semibold text-ink bg-paper-surface border border-ink hover:bg-paper-alt rounded-[2px]"
              >
                Imprimir / Salvar Comprovante (PDF)
              </button>
              <button
                type="button"
                onClick={() => setComprovante(null)}
                className="no-print inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-pine hover:bg-pine-dark rounded-[2px]"
              >
                Registrar Outra Solicitação
              </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="border-b border-paper-border pb-6 space-y-2">
        <p className="font-mono text-xs font-semibold text-pine uppercase tracking-wider">
          REQUISIÇÃO DE PALESTRA · EMISSÃO IMEDIATA DE PROTOCOLO
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink">
          Ficha de Solicitação de Palestra
        </h1>
        <p className="text-base text-ink-muted max-w-2xl">
          Preencha os dados da sua organização e do evento pretendido. A data informada passará
          pela verificação de agenda do Daniel e só fica garantida após a confirmação da proposta.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="ledger-sheet p-6 sm:p-10 space-y-10"
      >
        {/* Honeypot anti-spam invisível (RN-16) */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="campo-website-armadilha">Website institucional</label>
          <input
            id="campo-website-armadilha"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        {erroServidor && (
          <div
            role="alert"
            className="p-4 border-2 border-stamp bg-stamp-subtle text-stamp text-sm rounded-[2px]"
          >
            <strong className="font-mono text-xs uppercase block mb-1">
              Não foi possível registrar o pedido
            </strong>
            {erroServidor}
          </div>
        )}

        {/* BLOCO 1: ORGANIZAÇÃO E CONTATO */}
        <fieldset className="space-y-5">
          <legend className="font-mono text-xs font-bold text-pine uppercase tracking-wider border-b border-paper-border pb-2 w-full">
            I. Organização e Responsável pelo Contato
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
            <div>
              <label
                htmlFor="sol-organizacao"
                className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
              >
                Empresa / Instituição / Escola *
              </label>
              <input
                id="sol-organizacao"
                type="text"
                required
                autoComplete="organization"
                placeholder="Ex.: Algar Tech, CDL, Escola Estadual..."
                value={organizacao}
                onChange={(e) => setOrganizacao(e.target.value)}
                aria-invalid={Boolean(errosCampo.organizacao)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
              />
              {errosCampo.organizacao && (
                <p className="text-xs text-stamp font-medium mt-1" role="alert">
                  {errosCampo.organizacao}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="sol-nome"
                className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
              >
                Nome do Contato Responsável *
              </label>
              <input
                id="sol-nome"
                type="text"
                required
                autoComplete="name"
                placeholder="Ex.: Mariana Oliveira (RH)"
                value={nomeContato}
                onChange={(e) => setNomeContato(e.target.value)}
                aria-invalid={Boolean(errosCampo.nomeContato)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
              />
              {errosCampo.nomeContato && (
                <p className="text-xs text-stamp font-medium mt-1" role="alert">
                  {errosCampo.nomeContato}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="sol-email"
                className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
              >
                E-mail Corporativo ou de Contato *
              </label>
              <input
                id="sol-email"
                type="email"
                required
                autoComplete="email"
                placeholder="mariana@empresa.com.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                htmlFor="sol-telefone"
                className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
              >
                Celular / WhatsApp (Opcional)
              </label>
              <input
                id="sol-telefone"
                type="tel"
                autoComplete="tel"
                placeholder="(34) 99999-0000"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
              />
            </div>
          </div>
        </fieldset>

        {/* BLOCO 2: DADOS DO EVENTO */}
        <fieldset className="space-y-5">
          <legend className="font-mono text-xs font-bold text-pine uppercase tracking-wider border-b border-paper-border pb-2 w-full">
            II. Data, Localidade e Perfil do Público
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2">
            <div>
              <label
                htmlFor="sol-data-desejada"
                className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
              >
                Data Desejada * (mín. +7 dias)
              </label>
              <input
                id="sol-data-desejada"
                type="date"
                required
                value={dataDesejada}
                onChange={(e) => setDataDesejada(e.target.value)}
                aria-invalid={Boolean(errosCampo.dataDesejada)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink font-mono rounded-[2px]"
              />
              {errosCampo.dataDesejada && (
                <p className="text-xs text-stamp font-medium mt-1" role="alert">
                  {errosCampo.dataDesejada}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="sol-data-alt"
                className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
              >
                Data Alternativa (Opcional)
              </label>
              <input
                id="sol-data-alt"
                type="date"
                value={dataAlternativa}
                onChange={(e) => setDataAlternativa(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink font-mono rounded-[2px]"
              />
            </div>

            <div>
              <label
                htmlFor="sol-formato"
                className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
              >
                Modalidade *
              </label>
              <select
                id="sol-formato"
                value={formato}
                onChange={(e) =>
                  setFormato(e.target.value as "PRESENCIAL" | "ONLINE")
                }
                className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
              >
                <option value="PRESENCIAL">Presencial no local do evento</option>
                <option value="ONLINE">Online (Transmissão ao vivo)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
            <div className="sm:col-span-6">
              <label
                htmlFor="sol-cidade"
                className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
              >
                Cidade *
              </label>
              <input
                id="sol-cidade"
                type="text"
                required
                placeholder="Ex.: Uberlândia"
                value={cidade}
                onChange={(e) => setCidade(e.target.value)}
                aria-invalid={Boolean(errosCampo.cidade)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
              />
              {errosCampo.cidade && (
                <p className="text-xs text-stamp font-medium mt-1" role="alert">
                  {errosCampo.cidade}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="sol-uf"
                className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
              >
                UF *
              </label>
              <select
                id="sol-uf"
                value={estado}
                onChange={(e) => setEstado(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-paper-bg border border-paper-border text-ink font-mono rounded-[2px]"
              >
                {UFS_BRASIL.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="sol-publico-estimado"
                className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
              >
                Público Estimado (Pessoas)
              </label>
              <input
                id="sol-publico-estimado"
                type="number"
                min={1}
                max={100000}
                placeholder="Ex.: 120"
                value={publicoEstimado}
                onChange={(e) => setPublicoEstimado(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink font-mono rounded-[2px]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="sol-perfil-publico"
              className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
            >
              Perfil dos Participantes * (até 200 caracteres)
            </label>
            <input
              id="sol-perfil-publico"
              type="text"
              required
              maxLength={200}
              placeholder="Ex.: Colaboradores operacionais e administrativos durante a SIPAT"
              value={perfilPublico}
              onChange={(e) => setPerfilPublico(e.target.value)}
              aria-invalid={Boolean(errosCampo.perfilPublico)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
            />
            {errosCampo.perfilPublico && (
              <p className="text-xs text-stamp font-medium mt-1" role="alert">
                {errosCampo.perfilPublico}
              </p>
            )}
          </div>
        </fieldset>

        {/* BLOCO 3: TEMA E MENSAGEM */}
        <fieldset className="space-y-5">
          <legend className="font-mono text-xs font-bold text-pine uppercase tracking-wider border-b border-paper-border pb-2 w-full">
            III. Escolha da Ementa, Detalhes e Privacidade
          </legend>

          <div className="pt-2">
            <label
              htmlFor="sol-tema"
              className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
            >
              Tema de Palestra do Catálogo
            </label>
            <select
              id="sol-tema"
              value={temaId}
              onChange={(e) => setTemaId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
            >
              {temas.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.codigo} — {t.titulo} ({t.duracaoMinutos} min)
                </option>
              ))}
              <option value="">Outro / Tema personalizado sob medida</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="sol-mensagem"
              className="block font-mono text-xs font-semibold text-ink uppercase mb-1.5"
            >
              Contexto do Evento ou Observações (Opcional)
            </label>
            <textarea
              id="sol-mensagem"
              rows={4}
              maxLength={2000}
              placeholder="Informe horário pretendido, objetivos específicos da empresa ou necessidades de logística..."
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              className="w-full p-3.5 bg-paper-bg border border-paper-border text-ink rounded-[2px]"
            />
          </div>

          {/* Consentimento LGPD obrigatório (RN-01 / RNF-09 / Seção 11.4) */}
          <div className="p-4 bg-paper-bg border border-paper-border rounded-[2px] space-y-2">
            <div className="flex items-start gap-3">
              <input
                id="sol-consentimento"
                type="checkbox"
                checked={consentimento}
                onChange={(e) => setConsentimento(e.target.checked)}
                className="w-5 h-5 mt-0.5 accent-pine shrink-0"
              />
              <label
                htmlFor="sol-consentimento"
                className="text-xs sm:text-sm text-ink leading-relaxed cursor-pointer"
              >
                <strong>Termo de Ciência e Privacidade (LGPD):</strong> Concordo com o envio
                destes dados. Usamos seus dados apenas para responder a esta solicitação. Eles
                não são compartilhados e são anonimizados 24 meses após o encerramento do
                pedido.
              </label>
            </div>
            {errosCampo.consentimento && (
              <p className="text-xs text-stamp font-medium pl-8" role="alert">
                {errosCampo.consentimento}
              </p>
            )}
          </div>
        </fieldset>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-paper-border">
          <p className="font-mono text-xs text-ink-muted">
            * Campos obrigatórios. A data solicitada depende de confirmação na agenda.
          </p>
          <button
            type="submit"
            disabled={enviando}
            className="inline-flex items-center justify-center min-h-[48px] px-8 py-3 text-base font-semibold text-white bg-pine hover:bg-pine-dark disabled:opacity-60 rounded-[2px]"
          >
            {enviando ? "Emitindo Protocolo..." : "Registrar Solicitação e Gerar Protocolo"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function SolicitarPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-4 py-12 font-mono text-sm text-ink-muted">
          Carregando ficha de solicitação...
        </div>
      }
    >
      <FormularioSolicitacaoContent />
    </Suspense>
  );
}
