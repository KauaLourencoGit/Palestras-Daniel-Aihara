"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AcaoDisponivelUI,
  ArtigoConteudo,
  BloqueioData,
  ConfiguracaoSistema,
  MensagemContato,
  PalestraTema,
  ReservaData,
  Solicitacao,
  StatusConfiguracaoEmail,
  StatusSolicitacao,
} from "@/lib/types";

interface SolicitacaoEnriquecida extends Solicitacao {
  pendenteRealizacao?: boolean;
  acoesDisponiveis?: AcaoDisponivelUI[];
}

const ROTULO_STATUS: Record<StatusSolicitacao, { texto: string; classe: string }> = {
  NOVA: {
    texto: "NOVA · AGUARDANDO ANÁLISE",
    classe: "border-stamp bg-stamp-subtle text-stamp",
  },
  EM_ANALISE: {
    texto: "EM ANÁLISE TÉCNICA",
    classe: "border-ink bg-paper-alt text-ink",
  },
  PROPOSTA_ENVIADA: {
    texto: "PROPOSTA ENVIADA · PRÉ-RESERVA",
    classe: "border-pine bg-pine-subtle text-pine",
  },
  CONFIRMADA: {
    texto: "CONFIRMADA NA AGENDA",
    classe: "border-pine bg-pine text-white",
  },
  REALIZADA: {
    texto: "REALIZADA · CONCLUÍDA",
    classe: "border-paper-border bg-paper-bg text-ink-muted",
  },
  RECUSADA: {
    texto: "RECUSADA",
    classe: "border-stamp bg-paper-bg text-stamp",
  },
  CANCELADA: {
    texto: "CANCELADA",
    classe: "border-stamp bg-paper-bg text-stamp",
  },
};

const FILTROS_FUNIL = [
  { id: "ABERTAS", rotulo: "Em Aberto (Ativas)" },
  { id: "NOVA", rotulo: "Novas" },
  { id: "EM_ANALISE", rotulo: "Em Análise" },
  { id: "PROPOSTA_ENVIADA", rotulo: "Proposta / Pré-Reserva" },
  { id: "CONFIRMADA", rotulo: "Confirmadas" },
  { id: "REALIZADA", rotulo: "Realizadas" },
  { id: "RECUSADA", rotulo: "Recusadas" },
  { id: "CANCELADA", rotulo: "Canceladas" },
  { id: "TODAS", rotulo: "Todas" },
];

function formatarDataBr(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function formatarDataHoraBr(iso: string): string {
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatarMoedaBr(centavos: number | null | undefined): string {
  if (centavos === null || centavos === undefined) return "Não informado";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(centavos / 100);
}

const DIAS_SEMANA = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

function gerarCelulasCalendarioMensal(anoMes: string): Array<{
  dataIso: string | null;
  diaNumero: number | null;
}> {
  const [anoStr, mesStr] = anoMes.split("-");
  const ano = Number(anoStr);
  const mes = Number(mesStr);
  if (!ano || !mes) return [];

  const primeiroDiaSemana = new Date(Date.UTC(ano, mes - 1, 1)).getUTCDay();
  const totalDiasMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate();

  const celulas: Array<{ dataIso: string | null; diaNumero: number | null }> = [];
  for (let i = 0; i < primeiroDiaSemana; i++) {
    celulas.push({ dataIso: null, diaNumero: null });
  }
  for (let dia = 1; dia <= totalDiasMes; dia++) {
    const dataIso = `${anoStr}-${mesStr}-${String(dia).padStart(2, "0")}`;
    celulas.push({ dataIso, diaNumero: dia });
  }
  return celulas;
}

export default function AdminWorkspace({
  usuario,
}: {
  usuario: { nome: string; email: string };
}) {
  const router = useRouter();
  const [abaAtiva, setAbaAtiva] = useState<
    "solicitacoes" | "agenda" | "catalogo" | "configuracoes"
  >("solicitacoes");

  // Estado Aba 1: Solicitações
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoEnriquecida[]>([]);
  const [totais, setTotais] = useState<Record<string, number>>({});
  const [filtroStatus, setFiltroStatus] = useState("ABERTAS");
  const [busca, setBusca] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [ordem, setOrdem] = useState("criado_desc");
  const [pagina, setPagina] = useState(1);
  const [paginacao, setPaginacao] = useState({
    pagina: 1,
    porPagina: 20,
    totalFiltrado: 0,
    totalPaginas: 1,
  });
  const [selecionadaId, setSelecionadaId] = useState<number | null>(null);
  const [carregandoLista, setCarregandoLista] = useState(true);

  // Modais e formulários de transição
  const [acaoComMotivo, setAcaoComMotivo] = useState<AcaoDisponivelUI | null>(null);
  const [motivoInput, setMotivoInput] = useState("");
  const [modalPropostaAberto, setModalPropostaAberto] = useState(false);
  const [propDataEvento, setPropDataEvento] = useState("");
  const [propHorario, setPropHorario] = useState("19:00");
  const [propValorReais, setPropValorReais] = useState("");
  const [propObs, setPropObs] = useState("");

  // Feedback global de operação
  const [feedbackSucesso, setFeedbackSucesso] = useState<string | null>(null);
  const [feedbackErro, setFeedbackErro] = useState<string | null>(null);
  const [processandoAcao, setProcessandoAcao] = useState(false);

  // Estado Aba 2: Agenda Mensal & Bloqueios
  const [mesAgenda, setMesAgenda] = useState(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [reservasMes, setReservasMes] = useState<ReservaData[]>([]);
  const [bloqueiosMes, setBloqueiosMes] = useState<BloqueioData[]>([]);
  const [bloqData, setBloqData] = useState("");
  const [bloqMotivo, setBloqMotivo] = useState("");

  // Estado Aba 3: Catálogo de Temas & Conteúdos Markdown
  const [temasAdmin, setTemasAdmin] = useState<PalestraTema[]>([]);
  const [artigosAdmin, setArtigosAdmin] = useState<ArtigoConteudo[]>([]);
  const [novoArtTitulo, setNovoArtTitulo] = useState("");
  const [novoArtResumo, setNovoArtResumo] = useState("");
  const [novoArtConteudo, setNovoArtConteudo] = useState("");
  const [novoArtPublicado, setNovoArtPublicado] = useState(false);
  const [previewArtigoAtivo, setPreviewArtigoAtivo] = useState(false);

  // Estado Aba 4: Configuração, Mensagens & LGPD
  const [config, setConfig] = useState<ConfiguracaoSistema | null>(null);
  const [statusEmail, setStatusEmail] =
    useState<StatusConfiguracaoEmail | null>(null);
  const [enviandoEmailTeste, setEnviandoEmailTeste] = useState(false);
  const [resultadoEmailTeste, setResultadoEmailTeste] = useState<{
    ok: boolean;
    mensagem: string;
  } | null>(null);
  const [mensagens, setMensagens] = useState<MensagemContato[]>([]);
  const [emailAnonimizar, setEmailAnonimizar] = useState("");

  const carregarSolicitacoes = useCallback(async () => {
    setCarregandoLista(true);
    try {
      const qs = new URLSearchParams({
        status: filtroStatus,
        busca,
        ordem,
        pagina: String(pagina),
        porPagina: "20",
      });
      if (dataInicio) qs.set("dataInicio", dataInicio);
      if (dataFim) qs.set("dataFim", dataFim);
      const res = await fetch(`/api/solicitacoes?${qs.toString()}`);
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      const lista: SolicitacaoEnriquecida[] = data.solicitacoes || [];
      setSolicitacoes(lista);
      setTotais(data.totais || {});
      if (data.paginacao) {
        setPaginacao(data.paginacao);
      }
      if (lista.length > 0 && !lista.some((s) => s.id === selecionadaId)) {
        setSelecionadaId(lista[0].id);
      } else if (lista.length === 0) {
        setSelecionadaId(null);
      }
    } catch {
      setFeedbackErro("Erro ao carregar a lista de solicitações.");
    } finally {
      setCarregandoLista(false);
    }
  }, [filtroStatus, busca, dataInicio, dataFim, ordem, pagina, router, selecionadaId]);

  const carregarAgenda = useCallback(async () => {
    try {
      const res = await fetch(`/api/agenda?mes=${mesAgenda}`);
      if (!res.ok) return;
      const data = await res.json();
      setReservasMes(data.reservas || []);
      setBloqueiosMes(data.bloqueios || []);
      if (data.configuracao) setConfig(data.configuracao);
    } catch {}
  }, [mesAgenda]);

  const carregarCatalogo = useCallback(async () => {
    try {
      const [rTemas, rArtigos] = await Promise.all([
        fetch("/api/admin/temas"),
        fetch("/api/admin/conteudos"),
      ]);
      if (rTemas.ok) setTemasAdmin(await rTemas.json());
      if (rArtigos.ok) setArtigosAdmin(await rArtigos.json());
    } catch {}
  }, []);

  const carregarConfigEMensagens = useCallback(async () => {
    try {
      const [rCfg, rMsg] = await Promise.all([
        fetch("/api/admin/configuracao"),
        fetch("/api/admin/mensagens"),
      ]);
      if (rCfg.ok) {
        const cfgData = await rCfg.json();
        const { statusEmail: st, ...cfgLimpo } = cfgData;
        setConfig(cfgLimpo);
        if (st) setStatusEmail(st);
      }
      if (rMsg.ok) setMensagens(await rMsg.json());
    } catch {}
  }, []);

  useEffect(() => {
    carregarSolicitacoes();
  }, [carregarSolicitacoes]);

  useEffect(() => {
    if (abaAtiva === "agenda") carregarAgenda();
    if (abaAtiva === "catalogo") carregarCatalogo();
    if (abaAtiva === "configuracoes") carregarConfigEMensagens();
  }, [abaAtiva, carregarAgenda, carregarCatalogo, carregarConfigEMensagens]);

  const selecionada =
    solicitacoes.find((s) => s.id === selecionadaId) || null;

  function limparAvisos() {
    setFeedbackErro(null);
    setFeedbackSucesso(null);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  // Disparo de ações da máquina de estados
  async function dispararAcao(acaoUi: AcaoDisponivelUI) {
    if (!selecionada) return;
    limparAvisos();

    if (acaoUi.requerModalProposta) {
      setPropDataEvento(
        selecionada.proposta?.dataEvento || selecionada.dataDesejada
      );
      setPropHorario(selecionada.proposta?.horario || "19:00");
      setPropValorReais(
        selecionada.proposta?.valorCentavos
          ? String(selecionada.proposta.valorCentavos / 100)
          : ""
      );
      setPropObs(selecionada.proposta?.observacao || "");
      setModalPropostaAberto(true);
      return;
    }

    if (acaoUi.exigeMotivo) {
      setMotivoInput("");
      setAcaoComMotivo(acaoUi);
      return;
    }

    setProcessandoAcao(true);
    try {
      let url = `/api/solicitacoes/${selecionada.id}/acoes/${acaoUi.acao}`;
      if (acaoUi.acao === "confirmar") {
        url = `/api/solicitacoes/${selecionada.id}/confirmacao`;
      } else if (acaoUi.acao === "renovar") {
        url = `/api/solicitacoes/${selecionada.id}/proposta/renovacao`;
      }

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versao: selecionada.versao }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedbackErro(data.mensagem || "Operação recusada pela regra de negócio.");
        if (data.codigo === "VERSAO_DESATUALIZADA") {
          await carregarSolicitacoes();
        }
      } else {
        setFeedbackSucesso(
          `Ação "${acaoUi.rotulo}" registrada com sucesso no protocolo ${selecionada.protocolo}.`
        );
        await carregarSolicitacoes();
      }
    } catch {
      setFeedbackErro("Falha ao comunicar com o servidor.");
    } finally {
      setProcessandoAcao(false);
    }
  }

  async function confirmarAcaoComMotivo(e: React.FormEvent) {
    e.preventDefault();
    if (!selecionada || !acaoComMotivo) return;
    limparAvisos();
    setProcessandoAcao(true);

    try {
      const res = await fetch(
        `/api/solicitacoes/${selecionada.id}/acoes/${acaoComMotivo.acao}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            versao: selecionada.versao,
            motivo: motivoInput,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedbackErro(data.mensagem || "Erro ao registrar justificativa.");
      } else {
        setFeedbackSucesso(
          `Decisão "${acaoComMotivo.rotulo}" gravada no histórico do protocolo ${selecionada.protocolo}.`
        );
        setAcaoComMotivo(null);
        setMotivoInput("");
        await carregarSolicitacoes();
      }
    } finally {
      setProcessandoAcao(false);
    }
  }

  async function submeterProposta(e: React.FormEvent) {
    e.preventDefault();
    if (!selecionada) return;
    limparAvisos();
    setProcessandoAcao(true);

    try {
      const valorCentavos = propValorReais.trim()
        ? Math.round(Number(propValorReais.replace(",", ".")) * 100)
        : null;

      const res = await fetch(
        `/api/solicitacoes/${selecionada.id}/proposta`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            versao: selecionada.versao,
            dataEvento: propDataEvento,
            horario: propHorario,
            valorCentavos,
            observacao: propObs,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setFeedbackErro(data.mensagem || "Conflito ao registrar proposta.");
      } else {
        setFeedbackSucesso(
          `Proposta registrada e data ${formatarDataBr(propDataEvento)} pré-reservada por 7 dias.`
        );
        setModalPropostaAberto(false);
        await carregarSolicitacoes();
      }
    } finally {
      setProcessandoAcao(false);
    }
  }

  async function handleCriarBloqueio(e: React.FormEvent) {
    e.preventDefault();
    limparAvisos();
    const res = await fetch("/api/bloqueios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: bloqData, motivo: bloqMotivo }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedbackErro(data.mensagem || "Não foi possível bloquear a data.");
    } else {
      setFeedbackSucesso(`Data ${formatarDataBr(bloqData)} bloqueada na agenda.`);
      setBloqData("");
      setBloqMotivo("");
      if (bloqData.slice(0, 7) !== mesAgenda) {
        setMesAgenda(bloqData.slice(0, 7));
      } else {
        await carregarAgenda();
      }
    }
  }

  async function handleRemoverBloqueio(dataIso: string) {
    limparAvisos();
    const res = await fetch(`/api/bloqueios/${dataIso}`, { method: "DELETE" });
    if (res.ok) {
      setFeedbackSucesso(`Bloqueio do dia ${formatarDataBr(dataIso)} removido.`);
      await carregarAgenda();
    }
  }

  async function handleAlternarTemaAtivo(tema: PalestraTema) {
    limparAvisos();
    const res = await fetch("/api/admin/temas", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...tema, ativo: !tema.ativo }),
    });
    if (res.ok) {
      setFeedbackSucesso(
        `Tema "${tema.titulo}" ${!tema.ativo ? "ativado" : "desativado"} no catálogo público.`
      );
      await carregarCatalogo();
    }
  }

  async function handleSalvarArtigo(e: React.FormEvent) {
    e.preventDefault();
    limparAvisos();
    const res = await fetch("/api/admin/conteudos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titulo: novoArtTitulo,
        resumo: novoArtResumo,
        conteudoMarkdown: novoArtConteudo,
        publicado: novoArtPublicado,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedbackErro(data.mensagem || "Erro ao salvar artigo.");
    } else {
      setFeedbackSucesso(
        `Artigo "${data.titulo}" salvo como ${data.publicado ? "PUBLICADO" : "RASCUNHO"}.`
      );
      setNovoArtTitulo("");
      setNovoArtResumo("");
      setNovoArtConteudo("");
      await carregarCatalogo();
    }
  }

  async function handleAlternarPublicacaoArtigo(artigo: ArtigoConteudo) {
    limparAvisos();
    const res = await fetch("/api/admin/conteudos", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...artigo, publicado: !artigo.publicado }),
    });
    if (res.ok) {
      setFeedbackSucesso(
        `Artigo "${artigo.titulo}" alterado para ${!artigo.publicado ? "PUBLICADO" : "RASCUNHO"}.`
      );
      await carregarCatalogo();
    }
  }

  async function handleSalvarConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!config) return;
    limparAvisos();
    const res = await fetch("/api/admin/configuracao", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedbackErro(data.mensagem || "Erro ao salvar configuração.");
    } else {
      const { statusEmail: st, ...cfgLimpo } = data;
      setConfig(cfgLimpo);
      if (st) setStatusEmail(st);
      setFeedbackSucesso("Parâmetros de agenda e e-mail de avisos atualizados.");
    }
  }

  async function handleEnviarEmailTeste() {
    if (!config) return;
    limparAvisos();
    setResultadoEmailTeste(null);
    setEnviandoEmailTeste(true);
    try {
      const res = await fetch("/api/admin/email-teste", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailDestino: config.emailAvisos }),
      });
      const data = await res.json();
      if (data.statusEmail) setStatusEmail(data.statusEmail);
      setResultadoEmailTeste({
        ok: Boolean(res.ok && data.ok),
        mensagem:
          data.mensagem ||
          (res.ok
            ? "E-mail de teste enviado com sucesso."
            : "Não foi possível enviar o e-mail de teste."),
      });
    } catch {
      setResultadoEmailTeste({
        ok: false,
        mensagem: "Falha de comunicação ao disparar o e-mail de teste.",
      });
    } finally {
      setEnviandoEmailTeste(false);
    }
  }

  async function handleAnonimizar(e: React.FormEvent) {
    e.preventDefault();
    limparAvisos();
    const res = await fetch("/api/admin/anonimizacoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailAnonimizar }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedbackErro(data.mensagem);
    } else {
      setFeedbackSucesso(data.mensagem);
      setEmailAnonimizar("");
      await carregarSolicitacoes();
    }
  }

  async function handleMarcarMensagemLida(id: number) {
    limparAvisos();
    const res = await fetch("/api/admin/mensagens", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setFeedbackSucesso("Mensagem marcada como lida.");
      await carregarConfigEMensagens();
    }
  }

  function handleExportarCsv() {
    if (solicitacoes.length === 0) return;
    const cabecalho = [
      "Protocolo",
      "Status",
      "Organizacao",
      "Contato",
      "Email",
      "Telefone",
      "DataDesejada",
      "DataEventoProposta",
      "Cidade",
      "UF",
      "Formato",
      "Tema",
    ];
    const linhas = solicitacoes.map((s) =>
      [
        s.protocolo,
        s.status,
        `"${s.organizacao.replace(/"/g, '""')}"`,
        `"${s.nomeContato.replace(/"/g, '""')}"`,
        s.email,
        s.telefone || "",
        s.dataDesejada,
        s.proposta?.dataEvento || "",
        `"${s.cidade.replace(/"/g, '""')}"`,
        s.estado,
        s.formato,
        `"${s.temaTitulo.replace(/"/g, '""')}"`,
      ].join(",")
    );
    const csvContent = "\uFEFF" + [cabecalho.join(","), ...linhas].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `solicitacoes-daniel-aihara-${filtroStatus.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Cabeçalho da Mesa Operacional */}
      <header className="ledger-sheet p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 font-mono text-xs">
            <span className="px-2 py-0.5 bg-pine text-white font-semibold rounded-[2px]">
              MESA OPERACIONAL
            </span>
            <span className="text-ink-muted">
              OPERADOR: {usuario.nome.toUpperCase()} ({usuario.email})
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Controle de Solicitações, Propostas &amp; Agenda Sem Conflito
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              limparAvisos();
              setAbaAtiva("solicitacoes");
            }}
            className={`min-h-[44px] px-4 py-2 text-xs font-mono font-semibold rounded-[2px] border ${
              abaAtiva === "solicitacoes"
                ? "bg-pine text-white border-pine"
                : "bg-paper-bg text-ink border-paper-border hover:border-ink"
            }`}
          >
            1. FUNIL DE PEDIDOS ({totais.ABERTAS ?? 0})
          </button>
          <button
            type="button"
            onClick={() => {
              limparAvisos();
              setAbaAtiva("agenda");
            }}
            className={`min-h-[44px] px-4 py-2 text-xs font-mono font-semibold rounded-[2px] border ${
              abaAtiva === "agenda"
                ? "bg-pine text-white border-pine"
                : "bg-paper-bg text-ink border-paper-border hover:border-ink"
            }`}
          >
            2. AGENDA &amp; BLOQUEIOS
          </button>
          <button
            type="button"
            onClick={() => {
              limparAvisos();
              setAbaAtiva("catalogo");
            }}
            className={`min-h-[44px] px-4 py-2 text-xs font-mono font-semibold rounded-[2px] border ${
              abaAtiva === "catalogo"
                ? "bg-pine text-white border-pine"
                : "bg-paper-bg text-ink border-paper-border hover:border-ink"
            }`}
          >
            3. TEMAS &amp; ARTIGOS
          </button>
          <button
            type="button"
            onClick={() => {
              limparAvisos();
              setAbaAtiva("configuracoes");
            }}
            className={`min-h-[44px] px-4 py-2 text-xs font-mono font-semibold rounded-[2px] border ${
              abaAtiva === "configuracoes"
                ? "bg-pine text-white border-pine"
                : "bg-paper-bg text-ink border-paper-border hover:border-ink"
            }`}
          >
            4. PARÂMETROS &amp; LGPD
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[44px] px-3.5 py-2 text-xs font-mono font-semibold text-stamp border border-stamp bg-stamp-subtle hover:bg-stamp hover:text-white transition-colors rounded-[2px]"
          >
            SAIR
          </button>
        </div>
      </header>

      {/* Alertas globais de retorno de ação */}
      {feedbackErro && (
        <div
          role="alert"
          className="p-4 border-2 border-stamp bg-stamp-subtle text-stamp text-sm flex items-center justify-between gap-4 rounded-[2px]"
        >
          <div>
            <strong className="font-mono text-xs uppercase block">
              Impedimento de Regra de Negócio
            </strong>
            <span>{feedbackErro}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackErro(null)}
            className="font-mono text-xs underline px-2 py-1"
          >
            Fechar
          </button>
        </div>
      )}

      {feedbackSucesso && (
        <div
          role="status"
          className="p-4 border-2 border-pine bg-pine-subtle text-pine text-sm flex items-center justify-between gap-4 rounded-[2px]"
        >
          <div>
            <strong className="font-mono text-xs uppercase block">
              Operação Registrada e Auditada
            </strong>
            <span>{feedbackSucesso}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackSucesso(null)}
            className="font-mono text-xs underline px-2 py-1"
          >
            Fechar
          </button>
        </div>
      )}

      {/* =====================================================================
          ABA 1: FUNIL DE SOLICITAÇÕES & AUDITORIA IMUTÁVEL
         ===================================================================== */}
      {abaAtiva === "solicitacoes" && (
        <div className="space-y-6">
          {/* Contadores por Status do Funil (RF-15) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 gap-2">
            {FILTROS_FUNIL.map((f) => {
              const ativo = filtroStatus === f.id;
              const qtd = totais[f.id] ?? 0;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setFiltroStatus(f.id);
                    setPagina(1);
                  }}
                  className={`p-3 text-left border rounded-[2px] transition-colors ${
                    ativo
                      ? "bg-pine text-white border-pine"
                      : "bg-paper-surface text-ink border-paper-border hover:bg-paper-alt"
                  }`}
                >
                  <span className="block font-mono text-xl font-bold tabular-nums">
                    {qtd}
                  </span>
                  <span
                    className={`block font-mono text-[11px] mt-0.5 truncate ${
                      ativo ? "text-paper-bg" : "text-ink-muted"
                    }`}
                  >
                    {f.rotulo}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Barra de Busca, Filtro por Período e Ordenação (RF-15, RF-21, RNF-02) */}
          <div className="ledger-sheet p-4 space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <label htmlFor="busca-sol" className="sr-only">
                  Buscar por protocolo, organização, contato ou cidade
                </label>
                <input
                  id="busca-sol"
                  type="search"
                  placeholder="Buscar por protocolo (PAL-XXXX), organização, contato, cidade ou e-mail..."
                  value={busca}
                  onChange={(e) => {
                    setBusca(e.target.value);
                    setPagina(1);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-paper-bg border border-paper-border text-sm text-ink rounded-[2px]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <label
                  htmlFor="ordem-sol"
                  className="font-mono text-xs text-ink-muted shrink-0"
                >
                  ORDENAR:
                </label>
                <select
                  id="ordem-sol"
                  value={ordem}
                  onChange={(e) => {
                    setOrdem(e.target.value);
                    setPagina(1);
                  }}
                  className="min-h-[44px] px-3 py-2 bg-paper-bg border border-paper-border text-xs font-mono text-ink rounded-[2px]"
                >
                  <option value="criado_desc">Mais recentes no topo</option>
                  <option value="data_asc">Data do evento (mais próximas)</option>
                  <option value="data_desc">Data do evento (mais distantes)</option>
                </select>
                <button
                  type="button"
                  onClick={handleExportarCsv}
                  disabled={solicitacoes.length === 0}
                  className="min-h-[44px] px-3.5 py-2 font-mono text-xs font-semibold text-pine liquid-pill hover:bg-pine hover:text-white disabled:opacity-40 transition-colors"
                >
                  Exportar CSV ({solicitacoes.length})
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-black/10">
              <div className="flex flex-wrap items-center gap-2.5">
                <label htmlFor="filtro-data-inicio" className="font-mono text-xs text-ink-muted">
                  PERÍODO:
                </label>
                <input
                  id="filtro-data-inicio"
                  type="date"
                  aria-label="Filtrar data inicial do evento"
                  value={dataInicio}
                  onChange={(e) => {
                    setDataInicio(e.target.value);
                    setPagina(1);
                  }}
                  className="min-h-[40px] px-2.5 py-1.5 bg-paper-bg border border-paper-border font-mono text-xs text-ink rounded-[2px]"
                />
                <span className="font-mono text-xs text-ink-muted">até</span>
                <input
                  id="filtro-data-fim"
                  type="date"
                  aria-label="Filtrar data final do evento"
                  value={dataFim}
                  onChange={(e) => {
                    setDataFim(e.target.value);
                    setPagina(1);
                  }}
                  className="min-h-[40px] px-2.5 py-1.5 bg-paper-bg border border-paper-border font-mono text-xs text-ink rounded-[2px]"
                />
                {(dataInicio || dataFim) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDataInicio("");
                      setDataFim("");
                      setPagina(1);
                    }}
                    className="font-mono text-xs text-stamp underline px-2 py-1"
                  >
                    Limpar datas
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 font-mono text-xs text-ink-muted">
                <span className="tabular-nums">
                  {paginacao.totalFiltrado} registro(s) · Pág. {paginacao.pagina}/
                  {paginacao.totalPaginas}
                </span>
                {paginacao.totalPaginas > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={paginacao.pagina <= 1}
                      onClick={() => setPagina((p) => Math.max(1, p - 1))}
                      className="min-h-[36px] px-2.5 border border-paper-border bg-paper-bg text-ink disabled:opacity-40 rounded-[2px]"
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      disabled={paginacao.pagina >= paginacao.totalPaginas}
                      onClick={() =>
                        setPagina((p) => Math.min(paginacao.totalPaginas, p + 1))
                      }
                      className="min-h-[36px] px-2.5 border border-paper-border bg-paper-bg text-ink disabled:opacity-40 rounded-[2px]"
                    >
                      Próxima
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Layout Mestre-Detalhe das Solicitações */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Coluna Esquerda: Lista de Pedidos (5 cols) */}
            <div className="lg:col-span-5 space-y-3">
              {carregandoLista ? (
                <div className="ledger-sheet p-6 font-mono text-xs text-ink-muted">
                  Consultando registros de solicitações...
                </div>
              ) : solicitacoes.length === 0 ? (
                <div className="ledger-sheet p-6 space-y-2">
                  <p className="font-display text-lg font-bold text-ink">
                    Nenhuma solicitação neste filtro
                  </p>
                  <p className="text-xs text-ink-muted">
                    Altere o filtro de status acima ou limpe o termo de busca.
                  </p>
                </div>
              ) : (
                solicitacoes.map((sol) => {
                  const isAtiva = sol.id === selecionada?.id;
                  const badge = ROTULO_STATUS[sol.status];
                  const dataRef = sol.proposta?.dataEvento || sol.dataDesejada;
                  return (
                    <button
                      key={sol.id}
                      type="button"
                      onClick={() => {
                        limparAvisos();
                        setSelecionadaId(sol.id);
                      }}
                      className={`w-full text-left p-4 border rounded-[2px] transition-colors ${
                        isAtiva
                          ? "bg-paper-surface border-2 border-pine shadow-sm"
                          : "bg-paper-surface border-paper-border hover:bg-paper-alt/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-xs mb-2">
                        <span className="font-bold text-ink tabular-nums">
                          {sol.protocolo}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold border rounded-[2px] ${badge.classe}`}
                        >
                          {sol.status}
                        </span>
                      </div>

                      <p className="font-display text-base font-bold text-ink leading-snug">
                        {sol.organizacao}
                      </p>
                      <p className="text-xs text-ink-muted mt-0.5 truncate">
                        {sol.temaTitulo}
                      </p>

                      <div className="mt-3 pt-2 border-t border-paper-border flex items-center justify-between font-mono text-[11px] text-ink-muted tabular-nums">
                        <span>
                          DATA: <strong className="text-ink">{formatarDataBr(dataRef)}</strong>
                        </span>
                        <span>
                          {sol.cidade}/{sol.estado} · {sol.formato}
                        </span>
                      </div>

                      {sol.pendenteRealizacao && (
                        <p className="mt-2 px-2 py-1 bg-stamp-subtle border border-stamp text-stamp font-mono text-[10px] font-semibold">
                          EVENTO JÁ OCORREU — MARCAR COMO REALIZADA (RF-26)
                        </p>
                      )}
                      {!sol.avisoEmailEnviado && (
                        <p className="mt-1.5 px-2 py-1 bg-amber-50 border border-amber-600/40 text-amber-800 font-mono text-[10px] font-semibold rounded">
                          AVISO POR E-MAIL PENDENTE / FALHOU (RNF-10)
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Coluna Direita: Ficha Completa, Proposta e Auditoria (7 cols) */}
            <div className="lg:col-span-7">
              {!selecionada ? (
                <div className="ledger-sheet p-8 text-center font-mono text-xs text-ink-muted">
                  Selecione uma solicitação à esquerda para inspecionar e operar.
                </div>
              ) : (
                <div className="ledger-sheet p-6 sm:p-8 space-y-8">
                  {/* Cabeçalho do Pedido Selecionado */}
                  <div className="border-b border-paper-border pb-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span className="px-2.5 py-1 bg-ink text-white font-bold tabular-nums rounded-[2px]">
                          {selecionada.protocolo}
                        </span>
                        <span className="text-ink-muted tabular-nums">
                          VERSÃO #{selecionada.versao}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-xs font-semibold px-2.5 py-1 border rounded-[2px] ${
                          ROTULO_STATUS[selecionada.status].classe
                        }`}
                      >
                        {ROTULO_STATUS[selecionada.status].texto}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                      {selecionada.organizacao}
                    </h2>
                    <p className="text-sm text-pine font-semibold">
                      Tema: {selecionada.temaTitulo}
                    </p>
                  </div>

                  {/* Ações Permitidas pela Máquina de Estados (Seção 10.3 / RF-17) */}
                  <section className="space-y-3 bg-paper-bg border border-paper-border p-4 rounded-[2px]">
                    <div className="flex items-center justify-between">
                      <h3 className="font-mono text-xs font-bold text-ink uppercase">
                        Operações Disponíveis neste Estado ({selecionada.status})
                      </h3>
                      {selecionada.status === "EM_ANALISE" ||
                      selecionada.status === "PROPOSTA_ENVIADA" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPropDataEvento(
                              selecionada.proposta?.dataEvento ||
                                selecionada.dataDesejada
                            );
                            setPropHorario(
                              selecionada.proposta?.horario || "19:00"
                            );
                            setPropValorReais(
                              selecionada.proposta?.valorCentavos
                                ? String(
                                    selecionada.proposta.valorCentavos / 100
                                  )
                                : ""
                            );
                            setPropObs(selecionada.proposta?.observacao || "");
                            setModalPropostaAberto(true);
                          }}
                          className="font-mono text-xs text-pine underline font-semibold"
                        >
                          {selecionada.proposta
                            ? "Alterar Data/Termos da Proposta"
                            : "Abrir Editor de Proposta"}
                        </button>
                      ) : null}
                    </div>

                    {!selecionada.acoesDisponiveis ||
                    selecionada.acoesDisponiveis.length === 0 ? (
                      <p className="text-xs font-mono text-ink-muted">
                        Solicitação em estado final ({selecionada.status}). O histórico
                        permanece preservado para auditoria (RN-12).
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2.5 pt-1">
                        {selecionada.acoesDisponiveis.map((ac) => {
                          let btnStyle =
                            "bg-pine text-white hover:bg-pine-dark border-pine-dark";
                          if (ac.variante === "perigo") {
                            btnStyle =
                              "bg-stamp-subtle text-stamp hover:bg-stamp hover:text-white border-stamp";
                          } else if (ac.variante === "neutra") {
                            btnStyle =
                              "bg-paper-surface text-ink hover:bg-paper-alt border-paper-border";
                          }

                          return (
                            <button
                              key={ac.acao}
                              type="button"
                              disabled={ac.desabilitada || processandoAcao}
                              title={ac.motivoDesabilitada || ac.descricao}
                              onClick={() => dispararAcao(ac)}
                              className={`min-h-[44px] px-4 py-2 text-xs font-mono font-semibold border rounded-[2px] transition-colors disabled:opacity-45 ${btnStyle}`}
                            >
                              {ac.rotulo}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Modal Inline para Justificativa Obrigatória (RN-09: recusar, cancelar, retirar) */}
                  {acaoComMotivo && (
                    <form
                      onSubmit={confirmarAcaoComMotivo}
                      className="p-5 border-2 border-stamp bg-stamp-subtle space-y-4 rounded-[2px]"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-mono text-xs font-bold text-stamp uppercase">
                          Justificativa Obrigatória — {acaoComMotivo.rotulo} (RN-09)
                        </h4>
                        <button
                          type="button"
                          onClick={() => setAcaoComMotivo(null)}
                          className="font-mono text-xs text-ink underline"
                        >
                          Cancelar
                        </button>
                      </div>
                      <div>
                        <label
                          htmlFor="motivo-transicao"
                          className="block text-xs text-ink mb-1"
                        >
                          Informe o motivo (entre 3 e 300 caracteres) para registro no
                          histórico:
                        </label>
                        <textarea
                          id="motivo-transicao"
                          rows={3}
                          required
                          minLength={3}
                          maxLength={300}
                          value={motivoInput}
                          onChange={(e) => setMotivoInput(e.target.value)}
                          className="w-full p-3 bg-paper-surface border border-paper-border text-sm text-ink rounded-[2px]"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={processandoAcao}
                        className="min-h-[44px] px-5 py-2 bg-stamp text-white font-mono text-xs font-semibold rounded-[2px]"
                      >
                        Confirmar {acaoComMotivo.rotulo}
                      </button>
                    </form>
                  )}

                  {/* Modal Inline para Registro de Proposta e Pré-Reserva (UC07 / RN-05) */}
                  {modalPropostaAberto && (
                    <form
                      onSubmit={submeterProposta}
                      className="p-5 border-2 border-pine bg-pine-subtle space-y-4 rounded-[2px]"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-mono text-xs font-bold text-pine uppercase">
                          Registrar Proposta Comercial &amp; Pré-Reservar Data (RN-05)
                        </h4>
                        <button
                          type="button"
                          onClick={() => setModalPropostaAberto(false)}
                          className="font-mono text-xs text-ink underline"
                        >
                          Fechar
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label
                            htmlFor="prop-data"
                            className="block font-mono text-xs font-semibold text-ink mb-1"
                          >
                            Data do Evento *
                          </label>
                          <input
                            id="prop-data"
                            type="date"
                            required
                            value={propDataEvento}
                            onChange={(e) => setPropDataEvento(e.target.value)}
                            className="w-full min-h-[44px] px-3 py-2 bg-paper-surface border border-paper-border font-mono text-xs text-ink rounded-[2px]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="prop-hora"
                            className="block font-mono text-xs font-semibold text-ink mb-1"
                          >
                            Horário *
                          </label>
                          <input
                            id="prop-hora"
                            type="time"
                            required
                            value={propHorario}
                            onChange={(e) => setPropHorario(e.target.value)}
                            className="w-full min-h-[44px] px-3 py-2 bg-paper-surface border border-paper-border font-mono text-xs text-ink rounded-[2px]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="prop-valor"
                            className="block font-mono text-xs font-semibold text-ink mb-1"
                          >
                            Valor Interno R$ (RN-14)
                          </label>
                          <input
                            id="prop-valor"
                            type="number"
                            step="0.01"
                            placeholder="Ex.: 3500.00"
                            value={propValorReais}
                            onChange={(e) => setPropValorReais(e.target.value)}
                            className="w-full min-h-[44px] px-3 py-2 bg-paper-surface border border-paper-border font-mono text-xs text-ink rounded-[2px]"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="prop-obs"
                          className="block font-mono text-xs font-semibold text-ink mb-1"
                        >
                          Condições Combinadas / Observações Internas
                        </label>
                        <textarea
                          id="prop-obs"
                          rows={2}
                          value={propObs}
                          onChange={(e) => setPropObs(e.target.value)}
                          className="w-full p-2.5 bg-paper-surface border border-paper-border text-xs text-ink rounded-[2px]"
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                        <span className="font-mono text-[11px] text-ink-muted">
                          Verifica conflito no servidor e cria pré-reserva automática.
                        </span>
                        <button
                          type="submit"
                          disabled={processandoAcao}
                          className="min-h-[44px] px-5 py-2 bg-pine text-white font-mono text-xs font-semibold rounded-[2px]"
                        >
                          Gravar Proposta e Pré-Reservar Dia
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Quadro da Proposta Vigente (se existir) */}
                  {selecionada.proposta && (
                    <section className="p-4 border border-pine bg-pine-subtle/50 rounded-[2px] space-y-2">
                      <div className="flex items-center justify-between font-mono text-xs">
                        <span className="font-bold text-pine uppercase">
                          Proposta Registrada &amp; Reserva de Data
                        </span>
                        <span className="tabular-nums text-ink-muted">
                          Pré-reserva até:{" "}
                          {formatarDataHoraBr(selecionada.proposta.preReservaAte)}
                        </span>
                      </div>
                      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                        <div>
                          <dt className="font-mono text-ink-muted">DATA COMBINADA</dt>
                          <dd className="font-mono font-bold text-ink text-sm tabular-nums">
                            {formatarDataBr(selecionada.proposta.dataEvento)} às{" "}
                            {selecionada.proposta.horario}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-mono text-ink-muted">
                            VALOR INTERNO (RN-14)
                          </dt>
                          <dd className="font-mono font-semibold text-ink tabular-nums">
                            {formatarMoedaBr(selecionada.proposta.valorCentavos)}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-mono text-ink-muted">OBSERVAÇÕES</dt>
                          <dd className="text-ink">
                            {selecionada.proposta.observacao || "—"}
                          </dd>
                        </div>
                      </dl>
                    </section>
                  )}

                  {/* Dados Completos do Contratante e do Evento */}
                  <section className="space-y-3">
                    <div className="flex items-center justify-between border-b border-paper-border pb-2">
                      <h3 className="font-mono text-xs font-bold text-ink uppercase">
                        Ficha Cadastral do Pedido
                      </h3>
                      {selecionada.telefone && (
                        <a
                          href={`https://wa.me/55${selecionada.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(
                            `Olá ${selecionada.nomeContato}, aqui é Daniel Takeo Aihara sobre a solicitação de palestra protocolo ${selecionada.protocolo} (${selecionada.organizacao}).`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-xs font-semibold text-pine underline"
                        >
                          Contatar via WhatsApp
                        </a>
                      )}
                    </div>

                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <dt className="font-mono text-xs text-ink-muted">
                          RESPONSÁVEL PELO CONTATO
                        </dt>
                        <dd className="font-medium text-ink">
                          {selecionada.nomeContato}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono text-xs text-ink-muted">
                          E-MAIL &amp; TELEFONE
                        </dt>
                        <dd className="font-mono text-xs text-ink">
                          {selecionada.email}{" "}
                          {selecionada.telefone ? `· ${selecionada.telefone}` : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono text-xs text-ink-muted">
                          DATA DESEJADA / ALTERNATIVA
                        </dt>
                        <dd className="font-mono text-ink tabular-nums">
                          {formatarDataBr(selecionada.dataDesejada)}
                          {selecionada.dataAlternativa
                            ? ` (Alt: ${formatarDataBr(selecionada.dataAlternativa)})`
                            : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono text-xs text-ink-muted">
                          LOCALIDADE &amp; MODALIDADE
                        </dt>
                        <dd className="text-ink">
                          {selecionada.cidade}/{selecionada.estado} ·{" "}
                          <span className="font-mono text-xs font-semibold">
                            {selecionada.formato}
                          </span>
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="font-mono text-xs text-ink-muted">
                          PERFIL E PÚBLICO ESTIMADO
                        </dt>
                        <dd className="text-ink">
                          {selecionada.perfilPublico}{" "}
                          {selecionada.publicoEstimado
                            ? `(${selecionada.publicoEstimado} participantes estimados)`
                            : ""}
                        </dd>
                      </div>
                      {selecionada.mensagem && (
                        <div className="sm:col-span-2 p-3.5 bg-paper-bg border border-paper-border rounded-[2px]">
                          <dt className="font-mono text-xs text-ink-muted mb-1">
                            MENSAGEM DO CONTRATANTE
                          </dt>
                          <dd className="text-xs sm:text-sm text-ink leading-relaxed">
                            {selecionada.mensagem}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </section>

                  {/* Histórico Imutável de Auditoria (RN-12 / RF-19) */}
                  <section className="space-y-3 pt-4 border-t border-paper-border">
                    <h3 className="font-mono text-xs font-bold text-ink uppercase">
                      Razão de Auditoria Imutável (RN-12 · {selecionada.historico.length}{" "}
                      eventos)
                    </h3>

                    <ol className="divide-y divide-paper-border border border-paper-border bg-paper-bg rounded-[2px]">
                      {selecionada.historico.map((ev) => (
                        <li key={ev.id} className="p-3.5 space-y-1 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                            <div>
                              <span className="font-bold text-pine">{ev.acao}</span>
                              <span className="text-ink-muted mx-1.5">·</span>
                              <span className="text-ink">
                                {ev.statusAnterior ? `${ev.statusAnterior} → ` : ""}
                                <strong>{ev.statusNovo}</strong>
                              </span>
                            </div>
                            <span className="text-ink-muted tabular-nums">
                              {formatarDataHoraBr(ev.criadoEm)} · AUTOR: {ev.autor}
                            </span>
                          </div>
                          {ev.motivo && (
                            <p className="text-ink-muted leading-relaxed">
                              {ev.motivo}
                            </p>
                          )}
                        </li>
                      ))}
                    </ol>
                  </section>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          ABA 2: AGENDA MENSAL & BLOQUEIO DE DATAS (US-08 / RF-22 / RF-23)
         ===================================================================== */}
      {abaAtiva === "agenda" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 ledger-sheet p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-paper-border pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-pine uppercase">
                  Ocupação Mensal da Agenda (RN-04)
                </p>
                <h2 className="font-display text-2xl font-bold text-ink">
                  Reservas Confirmadas, Pré-Reservas &amp; Bloqueios
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="seletor-mes" className="font-mono text-xs text-ink-muted">
                  MÊS:
                </label>
                <input
                  id="seletor-mes"
                  type="month"
                  value={mesAgenda}
                  onChange={(e) => setMesAgenda(e.target.value)}
                  className="min-h-[44px] px-3 py-1.5 bg-paper-bg border border-paper-border font-mono text-xs text-ink rounded-[2px]"
                />
              </div>
            </div>

            {/* Grade Visual do Calendário Mensal (T12 / RF-22) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="font-bold text-ink uppercase">
                  Calendário Visual de {mesAgenda}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-pine" /> Confirmada
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border border-pine" /> Pré-reserva
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-stamp" /> Bloqueado
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center font-mono text-[11px] font-semibold text-ink-muted">
                {DIAS_SEMANA.map((d) => (
                  <div key={d} className="py-1.5">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {gerarCelulasCalendarioMensal(mesAgenda).map((cel, idx) => {
                  if (!cel.dataIso || !cel.diaNumero) {
                    return (
                      <div
                        key={`vazio-${idx}`}
                        className="min-h-[64px] sm:min-h-[82px] rounded-xl bg-white/25 border border-white/40"
                      />
                    );
                  }
                  const resDia = reservasMes.filter((r) => r.data === cel.dataIso);
                  const bloqDia = bloqueiosMes.find((b) => b.data === cel.dataIso);

                  let bgClass = "bg-white/65 border-white/80 hover:border-pine/50";
                  if (bloqDia) {
                    bgClass = "bg-stamp-subtle border-stamp/40";
                  } else if (resDia.some((r) => r.tipo === "CONFIRMADA")) {
                    bgClass = "bg-pine text-white border-pine";
                  } else if (resDia.length > 0) {
                    bgClass = "bg-emerald-500/15 border-pine/40";
                  }

                  return (
                    <button
                      key={cel.dataIso}
                      type="button"
                      onClick={() => {
                        if (resDia.length > 0) {
                          setFiltroStatus("TODAS");
                          setSelecionadaId(resDia[0].solicitacaoId);
                          setAbaAtiva("solicitacoes");
                        } else if (!bloqDia && cel.dataIso) {
                          setBloqData(cel.dataIso);
                        }
                      }}
                      title={
                        bloqDia
                          ? `Bloqueado: ${bloqDia.motivo}`
                          : resDia.length > 0
                          ? resDia.map((r) => `${r.protocolo} (${r.tipo})`).join(", ")
                          : `Dia livre (${formatarDataBr(cel.dataIso)}) — clique para preencher no bloqueio`
                      }
                      className={`min-h-[64px] sm:min-h-[82px] p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition-all ${bgClass}`}
                    >
                      <span className="font-mono text-xs font-bold tabular-nums">
                        {String(cel.diaNumero).padStart(2, "0")}
                      </span>
                      <div className="space-y-0.5 w-full overflow-hidden">
                        {bloqDia && (
                          <span className="block font-mono text-[9px] sm:text-[10px] font-bold text-stamp truncate">
                            BLOQUEADO
                          </span>
                        )}
                        {resDia.map((r) => (
                          <span
                            key={`${r.data}-${r.slot}`}
                            className={`block font-mono text-[9px] sm:text-[10px] font-bold truncate ${
                              r.tipo === "CONFIRMADA" ? "text-white" : "text-pine"
                            }`}
                          >
                            {r.protocolo}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Lista de Ocupações do Mês */}
            <div className="space-y-4">
              <h3 className="font-mono text-xs font-bold text-ink uppercase">
                Palestras Ocupando Vagas em {mesAgenda} ({reservasMes.length})
              </h3>
              {reservasMes.length === 0 ? (
                <p className="text-sm text-ink-muted p-4 bg-paper-bg border border-paper-border rounded-[2px]">
                  Nenhuma confirmação ou pré-reserva ativa para este mês.
                </p>
              ) : (
                <div className="divide-y divide-paper-border border border-paper-border bg-paper-bg rounded-[2px]">
                  {reservasMes.map((r) => (
                    <div
                      key={`${r.data}-${r.slot}`}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 font-mono text-xs">
                          <span className="font-bold text-ink tabular-nums">
                            {formatarDataBr(r.data)} (VAGA {r.slot}/
                            {config?.palestrasPorDia ?? 1})
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded-[2px] ${
                              r.tipo === "CONFIRMADA"
                                ? "bg-pine text-white"
                                : "bg-pine-subtle text-pine border border-pine"
                            }`}
                          >
                            {r.tipo}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-ink">
                          {r.protocolo} — {r.organizacao}
                        </p>
                        {r.expiraEm && (
                          <p className="font-mono text-[11px] text-ink-muted">
                            Pré-reserva expira em: {formatarDataHoraBr(r.expiraEm)}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setFiltroStatus("TODAS");
                          setSelecionadaId(r.solicitacaoId);
                          setAbaAtiva("solicitacoes");
                        }}
                        className="font-mono text-xs font-semibold text-pine underline"
                      >
                        Abrir Solicitação {r.protocolo}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bloqueios Pessoais / Viagens do Mês */}
            <div className="space-y-4 pt-4 border-t border-paper-border">
              <h3 className="font-mono text-xs font-bold text-ink uppercase">
                Dias Bloqueados Manualmente em {mesAgenda} ({bloqueiosMes.length})
              </h3>
              {bloqueiosMes.length === 0 ? (
                <p className="text-sm text-ink-muted p-4 bg-paper-bg border border-paper-border rounded-[2px]">
                  Nenhum bloqueio de agenda registrado neste mês.
                </p>
              ) : (
                <div className="divide-y divide-paper-border border border-paper-border bg-paper-bg rounded-[2px]">
                  {bloqueiosMes.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-bold text-stamp tabular-nums">
                          {formatarDataBr(b.data)} · DIA INTEIRO BLOQUEADO
                        </span>
                        <p className="text-sm text-ink mt-0.5 break-words">{b.motivo}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoverBloqueio(b.data)}
                        className="min-h-[40px] px-3 py-1.5 font-mono text-xs font-semibold text-stamp border border-stamp hover:bg-stamp hover:text-white rounded-[2px] shrink-0"
                      >
                        Desbloquear Dia
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Formulário de Bloqueio de Data (RN-08) */}
          <aside className="lg:col-span-4 ledger-sheet p-6 space-y-4">
            <h3 className="font-mono text-xs font-bold text-ink uppercase border-b border-paper-border pb-2">
              Bloquear Data na Agenda (RN-08)
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              Bloqueios impedem novas propostas e confirmações no dia escolhido. Não é
              permitido bloquear um dia que já possua palestra confirmada ou pré-reserva
              vigente.
            </p>
            <form onSubmit={handleCriarBloqueio} className="space-y-4">
              <div>
                <label
                  htmlFor="bloq-data"
                  className="block font-mono text-xs font-semibold text-ink mb-1"
                >
                  Data a Bloquear *
                </label>
                <input
                  id="bloq-data"
                  type="date"
                  required
                  value={bloqData}
                  onChange={(e) => setBloqData(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-paper-bg border border-paper-border font-mono text-xs text-ink rounded-[2px]"
                />
              </div>
              <div>
                <label
                  htmlFor="bloq-motivo"
                  className="block font-mono text-xs font-semibold text-ink mb-1"
                >
                  Motivo Interno (3 a 120 caracteres) *
                </label>
                <input
                  id="bloq-motivo"
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  placeholder="Ex.: Viagem institucional / Compromisso pessoal"
                  value={bloqMotivo}
                  onChange={(e) => setBloqMotivo(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-paper-bg border border-paper-border text-sm text-ink rounded-[2px]"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] px-4 py-2.5 bg-pine text-white font-mono text-xs font-semibold hover:bg-pine-dark rounded-[2px]"
              >
                Registrar Bloqueio de Dia Inteiro
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* =====================================================================
          ABA 3: CATÁLOGO DE TEMAS & EDITOR DE ARTIGOS (RF-27, RF-29, US-11)
         ===================================================================== */}
      {abaAtiva === "catalogo" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Gestão de Temas do Catálogo (RF-27 / RN-18) */}
          <div className="lg:col-span-6 ledger-sheet p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-ink border-b border-paper-border pb-3">
              Catálogo de Temas de Palestra (RF-27)
            </h2>
            <p className="text-xs text-ink-muted">
              Temas desativados saem imediatamente do site público e do formulário, mas
              solicitações antigas preservam o título copiado no momento do pedido (RN-18).
            </p>
            <div className="divide-y divide-paper-border border border-paper-border bg-paper-bg rounded-[2px]">
              {temasAdmin.map((t) => (
                <div
                  key={t.id}
                  className="p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="font-mono text-xs font-bold text-pine">
                      {t.codigo} · {t.duracaoMinutos} MIN
                    </span>
                    <p className="font-semibold text-sm text-ink">{t.titulo}</p>
                    <span className="font-mono text-[11px] text-ink-muted">
                      Status: {t.ativo ? "ATIVO NO SITE" : "INATIVO (OCULTO)"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAlternarTemaAtivo(t)}
                    className={`min-h-[40px] px-3 py-1.5 font-mono text-xs font-semibold border rounded-[2px] ${
                      t.ativo
                        ? "border-stamp text-stamp hover:bg-stamp-subtle"
                        : "border-pine bg-pine text-white"
                    }`}
                  >
                    {t.ativo ? "Desativar" : "Ativar"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Editor de Conteúdos Markdown (RF-29 / US-11 / RN-19) */}
          <div className="lg:col-span-6 space-y-6">
            <div className="ledger-sheet p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold text-ink border-b border-paper-border pb-3">
                Publicar Artigo ou Rascunho em Markdown (US-11)
              </h2>
              <form onSubmit={handleSalvarArtigo} className="space-y-4">
                <div>
                  <label
                    htmlFor="art-titulo"
                    className="block font-mono text-xs font-semibold text-ink mb-1"
                  >
                    Título do Artigo *
                  </label>
                  <input
                    id="art-titulo"
                    type="text"
                    required
                    value={novoArtTitulo}
                    onChange={(e) => setNovoArtTitulo(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-paper-bg border border-paper-border text-sm text-ink rounded-[2px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="art-resumo"
                    className="block font-mono text-xs font-semibold text-ink mb-1"
                  >
                    Resumo Editorial *
                  </label>
                  <input
                    id="art-resumo"
                    type="text"
                    required
                    value={novoArtResumo}
                    onChange={(e) => setNovoArtResumo(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-paper-bg border border-paper-border text-sm text-ink rounded-[2px]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="art-md"
                      className="block font-mono text-xs font-semibold text-ink"
                    >
                      Corpo do Artigo (Markdown) *
                    </label>
                    <button
                      type="button"
                      onClick={() => setPreviewArtigoAtivo((v) => !v)}
                      className="font-mono text-xs text-pine underline font-semibold"
                    >
                      {previewArtigoAtivo ? "Voltar ao Editor" : "Pré-visualizar Artigo"}
                    </button>
                  </div>
                  {previewArtigoAtivo ? (
                    <div className="p-4 rounded-xl bg-white/80 border border-paper-border space-y-2 min-h-[140px]">
                      <p className="font-display text-lg font-bold text-ink">
                        {novoArtTitulo || "Título do Artigo"}
                      </p>
                      <p className="text-xs text-ink-muted italic">
                        {novoArtResumo || "Resumo editorial..."}
                      </p>
                      <div className="pt-2 border-t border-black/10 text-sm text-ink whitespace-pre-wrap">
                        {novoArtConteudo || "Nenhum conteúdo digitado ainda."}
                      </div>
                    </div>
                  ) : (
                    <textarea
                      id="art-md"
                      rows={5}
                      required
                      placeholder="## Subtítulo&#10;Texto do artigo..."
                      value={novoArtConteudo}
                      onChange={(e) => setNovoArtConteudo(e.target.value)}
                      className="w-full p-3 bg-paper-bg border border-paper-border font-mono text-xs text-ink rounded-[2px]"
                    />
                  )}
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-mono text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={novoArtPublicado}
                      onChange={(e) => setNovoArtPublicado(e.target.checked)}
                      className="w-4 h-4 accent-pine shrink-0"
                    />
                    Publicar imediatamente no site (desmarcado = Rascunho)
                  </label>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2 bg-pine text-white font-mono text-xs font-semibold rounded-[2px] shrink-0"
                  >
                    Salvar Conteúdo
                  </button>
                </div>
              </form>
            </div>

            <div className="ledger-sheet p-6 space-y-3">
              <h3 className="font-mono text-xs font-bold text-ink uppercase">
                Artigos Existentes ({artigosAdmin.length})
              </h3>
              <div className="divide-y divide-paper-border border border-paper-border bg-paper-bg rounded-[2px]">
                {artigosAdmin.map((art) => (
                  <div
                    key={art.slug}
                    className="p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ink">{art.titulo}</p>
                      <span className="font-mono text-[11px] text-ink-muted">
                        /{art.slug} ·{" "}
                        <strong>{art.publicado ? "PUBLICADO" : "RASCUNHO"}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAlternarPublicacaoArtigo(art)}
                      className="min-h-[38px] px-3 py-1 font-mono text-xs font-semibold border border-paper-border bg-paper-surface hover:border-ink rounded-[2px]"
                    >
                      {art.publicado ? "Despublicar" : "Publicar"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          ABA 4: PARÂMETROS DO SISTEMA, CONTATOS & LGPD (US-12 / RF-28 / RF-30)
         ===================================================================== */}
      {abaAtiva === "configuracoes" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Configuração de Regras da Agenda (RF-28) */}
          <div className="lg:col-span-6 ledger-sheet p-6 space-y-5">
            <h2 className="font-display text-2xl font-bold text-ink border-b border-paper-border pb-3">
              Parâmetros Operacionais da Agenda (Seção 5.1)
            </h2>
            {config && (
              <form onSubmit={handleSalvarConfig} className="space-y-4">
                <div>
                  <label
                    htmlFor="cfg-limite"
                    className="block font-mono text-xs font-semibold text-ink mb-1"
                  >
                    Limite de Palestras por Dia (palestrasPorDia)
                  </label>
                  <input
                    id="cfg-limite"
                    type="number"
                    min={1}
                    max={10}
                    value={config.palestrasPorDia}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        palestrasPorDia: Number(e.target.value),
                      })
                    }
                    className="w-full min-h-[44px] px-3 py-2 bg-paper-bg border border-paper-border font-mono text-sm text-ink rounded-[2px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cfg-prereserva"
                    className="block font-mono text-xs font-semibold text-ink mb-1"
                  >
                    Dias de Validade da Pré-Reserva (diasPreReserva)
                  </label>
                  <input
                    id="cfg-prereserva"
                    type="number"
                    min={1}
                    max={30}
                    value={config.diasPreReserva}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        diasPreReserva: Number(e.target.value),
                      })
                    }
                    className="w-full min-h-[44px] px-3 py-2 bg-paper-bg border border-paper-border font-mono text-sm text-ink rounded-[2px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cfg-antecedencia"
                    className="block font-mono text-xs font-semibold text-ink mb-1"
                  >
                    Antecedência Mínima em Dias (antecedenciaMinimaDias)
                  </label>
                  <input
                    id="cfg-antecedencia"
                    type="number"
                    min={1}
                    max={90}
                    value={config.antecedenciaMinimaDias}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        antecedenciaMinimaDias: Number(e.target.value),
                      })
                    }
                    className="w-full min-h-[44px] px-3 py-2 bg-paper-bg border border-paper-border font-mono text-sm text-ink rounded-[2px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cfg-email-avisos"
                    className="block font-mono text-xs font-semibold text-ink mb-1"
                  >
                    E-mail para Recebimento de Propostas e Avisos (emailAvisos)
                  </label>
                  <input
                    id="cfg-email-avisos"
                    type="email"
                    required
                    value={config.emailAvisos}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        emailAvisos: e.target.value,
                      })
                    }
                    className="w-full min-h-[44px] px-3 py-2 bg-paper-bg border border-paper-border font-mono text-sm text-ink rounded-[2px]"
                  />
                  <p className="text-[11px] text-ink-muted mt-1">
                    Recebe automaticamente novas solicitações de palestra (/solicitar) e mensagens de contato (/contato).
                  </p>
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-6 py-2.5 bg-pine text-white font-mono text-xs font-semibold rounded-[2px]"
                >
                  Salvar Parâmetros
                </button>
              </form>
            )}

            {/* Status e Teste de Envio via Resend (RF-12 / RF-13) */}
            <div className="pt-5 border-t border-paper-border space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-mono text-xs font-bold text-ink uppercase">
                  Serviço de E-mail Transacional (Resend)
                </h3>
                {statusEmail && (
                  <span
                    className={`font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                      statusEmail.configurado
                        ? "border-pine bg-pine-subtle text-pine"
                        : "border-stamp bg-stamp-subtle text-stamp"
                    }`}
                  >
                    {statusEmail.configurado
                      ? "CHAVE RESEND ATIVA"
                      : "PENDENTE RESEND_API_KEY"}
                  </span>
                )}
              </div>

              {statusEmail && (
                <div className="p-3.5 bg-paper-bg border border-paper-border rounded-[2px] space-y-1.5 text-xs">
                  <p className="font-mono text-[11px] text-ink">
                    <strong>Remetente:</strong> {statusEmail.remetente}
                  </p>
                  <p className="text-ink-muted leading-relaxed">
                    {statusEmail.usandoDominioVerificado
                      ? "Domínio próprio configurado: avisos ao Daniel (RF-12) e confirmações automáticas ao solicitante (RF-13) liberados para qualquer destinatário."
                      : "Modo gratuito sem domínio próprio (onboarding@resend.dev): os avisos de propostas chegam normalmente no e-mail dono da conta Resend. Para liberar a confirmação automática ao solicitante (RF-13) para e-mails externos, verifique um domínio próprio no painel da Resend."}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={enviandoEmailTeste || !config?.emailAvisos}
                  onClick={handleEnviarEmailTeste}
                  className="min-h-[44px] px-4 py-2 border border-ink text-ink hover:bg-paper-alt disabled:opacity-50 font-mono text-xs font-semibold rounded-[2px]"
                >
                  {enviandoEmailTeste
                    ? "Enviando e-mail de teste..."
                    : "Enviar E-mail de Teste"}
                </button>
              </div>

              {resultadoEmailTeste && (
                <div
                  role={resultadoEmailTeste.ok ? "status" : "alert"}
                  className={`p-3 border rounded-[2px] text-xs ${
                    resultadoEmailTeste.ok
                      ? "border-pine bg-pine-subtle text-pine"
                      : "border-stamp bg-stamp-subtle text-stamp"
                  }`}
                >
                  {resultadoEmailTeste.mensagem}
                </div>
              )}
            </div>
          </div>

          {/* Anonimização LGPD (RF-30) & Caixa de Mensagens (RF-32) */}
          <div className="lg:col-span-6 space-y-6">
            <div className="ledger-sheet p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold text-ink border-b border-paper-border pb-3">
                Anonimização de Dados de Titular — LGPD (RN-17 / RF-30)
              </h2>
              <p className="text-xs text-ink-muted leading-relaxed">
                Substitui nome, e-mail, telefone e mensagem de todas as solicitações
                associadas ao e-mail informado, preservando organização, datas, tema e
                status para fins estatísticos.
              </p>
              <form onSubmit={handleAnonimizar} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="email"
                  required
                  placeholder="E-mail do contratante a anonimizar"
                  value={emailAnonimizar}
                  onChange={(e) => setEmailAnonimizar(e.target.value)}
                  className="flex-1 min-h-[44px] px-3 py-2 bg-paper-bg border border-paper-border text-sm text-ink rounded-[2px]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 bg-stamp text-white font-mono text-xs font-semibold rounded-[2px] shrink-0"
                >
                  Anonimizar
                </button>
              </form>
            </div>

            <div className="ledger-sheet p-6 space-y-3">
              <h3 className="font-mono text-xs font-bold text-ink uppercase">
                Caixa de Mensagens de Contato Geral ({mensagens.length})
              </h3>
              {mensagens.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  Nenhuma mensagem enviada pelo formulário de contato geral.
                </p>
              ) : (
                <div className="divide-y divide-paper-border border border-paper-border bg-paper-bg rounded-[2px]">
                  {mensagens.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3.5 space-y-1.5 text-xs ${
                        m.lida ? "opacity-70" : "bg-white/60"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                        <strong>
                          {m.nome} ({m.email})
                        </strong>
                        <div className="flex items-center gap-2">
                          <span>{formatarDataHoraBr(m.criadoEm)}</span>
                          {m.lida ? (
                            <span className="px-2 py-0.5 rounded-full bg-black/10 text-[10px]">
                              LIDA
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleMarcarMensagemLida(m.id)}
                              className="px-2.5 py-0.5 rounded-full bg-pine text-white text-[10px] font-semibold hover:bg-pine-dark"
                            >
                              Marcar como lida
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="font-semibold text-pine">{m.assunto}</p>
                      <p className="text-ink-muted">{m.mensagem}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
