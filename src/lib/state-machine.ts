import { AcaoDisponivelUI, AcaoSolicitacao, StatusSolicitacao } from "./types";

/**
 * Tabela canônica única de transições (Seção 10.3 da Especificação)
 * Estado Atual + Ação -> Novo Estado
 */
export const TRANSICOES: Record<string, StatusSolicitacao> = {
  "NOVA:assumir": "EM_ANALISE",
  "EM_ANALISE:propor": "PROPOSTA_ENVIADA",
  "PROPOSTA_ENVIADA:renovar": "PROPOSTA_ENVIADA",
  "PROPOSTA_ENVIADA:retirar": "EM_ANALISE",
  "PROPOSTA_ENVIADA:expirar": "EM_ANALISE",
  "PROPOSTA_ENVIADA:confirmar": "CONFIRMADA",
  "CONFIRMADA:realizar": "REALIZADA",
  "NOVA:recusar": "RECUSADA",
  "EM_ANALISE:recusar": "RECUSADA",
  "PROPOSTA_ENVIADA:recusar": "RECUSADA",
  "CONFIRMADA:cancelar": "CANCELADA",
};

export class BusinessRuleError extends Error {
  public readonly codigo: string;
  public readonly mensagem: string;
  public readonly statusHttp: number;
  public readonly detalhes: Record<string, unknown>;

  constructor(
    codigo: string,
    mensagem: string,
    statusHttp: number = 422,
    detalhes: Record<string, unknown> = {}
  ) {
    super(mensagem);
    this.name = "BusinessRuleError";
    this.codigo = codigo;
    this.mensagem = mensagem;
    this.statusHttp = statusHttp;
    this.detalhes = detalhes;
  }
}

interface MetadadoAcao {
  rotulo: string;
  exigeMotivo: boolean;
  requerModalProposta?: boolean;
  descricao: string;
  variante: "primaria" | "perigo" | "neutra" | "confirmacao";
}

const METADADOS_ACOES: Record<AcaoSolicitacao, MetadadoAcao> = {
  assumir: {
    rotulo: "Assumir análise",
    exigeMotivo: false,
    descricao: "Inicia a avaliação técnica de viabilidade e pauta do pedido.",
    variante: "primaria",
  },
  propor: {
    rotulo: "Registrar proposta e pré-reservar data",
    exigeMotivo: false,
    requerModalProposta: true,
    descricao: "Define a data do evento e bloqueia provisoriamente a vaga por 7 dias.",
    variante: "primaria",
  },
  renovar: {
    rotulo: "Renovar pré-reserva (+7 dias)",
    exigeMotivo: false,
    descricao: "Estende a validade da pré-reserva enquanto o contratante delibera.",
    variante: "neutra",
  },
  confirmar: {
    rotulo: "Confirmar palestra na agenda",
    exigeMotivo: false,
    descricao: "Converte a pré-reserva em confirmação definitiva sem conflito.",
    variante: "confirmacao",
  },
  retirar: {
    rotulo: "Retirar proposta e liberar data",
    exigeMotivo: true,
    descricao: "Devolve o pedido para análise e libera a data pré-reservada.",
    variante: "neutra",
  },
  realizar: {
    rotulo: "Marcar palestra como realizada",
    exigeMotivo: false,
    descricao: "Encerra o ciclo após a ocorrência efetiva do evento.",
    variante: "confirmacao",
  },
  recusar: {
    rotulo: "Recusar solicitação",
    exigeMotivo: true,
    descricao: "Encerra o pedido registrando o motivo no histórico auditável.",
    variante: "perigo",
  },
  cancelar: {
    rotulo: "Cancelar palestra confirmada",
    exigeMotivo: true,
    descricao: "Cancela o evento confirmado mediante justificativa e libera a agenda.",
    variante: "perigo",
  },
  expirar: {
    rotulo: "Expirar pré-reserva",
    exigeMotivo: false,
    descricao: "Ação interna disparada pelo relógio do sistema.",
    variante: "neutra",
  },
};

export function proximoStatus(
  statusAtual: StatusSolicitacao,
  acao: AcaoSolicitacao
): StatusSolicitacao {
  const chave = `${statusAtual}:${acao}`;
  const destino = TRANSICOES[chave];
  if (!destino) {
    throw new BusinessRuleError(
      "TRANSICAO_INVALIDA",
      `Ação '${acao}' não é permitida quando a solicitação está em '${statusAtual}'.`,
      409,
      { statusAtual, acao }
    );
  }
  return destino;
}

export function validarTransicao(params: {
  statusAtual: StatusSolicitacao;
  acao: AcaoSolicitacao;
  motivo?: string | null;
  dataEventoIso?: string | null;
  hojeIso: string;
}): StatusSolicitacao {
  const { statusAtual, acao, motivo, dataEventoIso, hojeIso } = params;
  const novoStatus = proximoStatus(statusAtual, acao);

  // RN-09: Recusa, cancelamento e retirada exigem motivo (3 a 300 caracteres)
  if (acao === "recusar" || acao === "cancelar" || acao === "retirar") {
    const limpo = (motivo ?? "").trim();
    if (limpo.length < 3 || limpo.length > 300) {
      throw new BusinessRuleError(
        "MOTIVO_OBRIGATORIO",
        "Informe um motivo entre 3 e 300 caracteres para registrar esta decisão.",
        422
      );
    }
  }

  // RN-10: Realizada só depois do evento (dataEvento <= hoje)
  if (acao === "realizar" && dataEventoIso) {
    if (dataEventoIso > hojeIso) {
      throw new BusinessRuleError(
        "DATA_FUTURA",
        "A palestra só pode ser marcada como realizada a partir da data do evento.",
        409,
        { dataEvento: dataEventoIso, hoje: hojeIso }
      );
    }
  }

  return novoStatus;
}

export function obterAcoesDisponiveis(
  statusAtual: StatusSolicitacao,
  dataEventoIso: string,
  hojeIso: string
): AcaoDisponivelUI[] {
  const acoes: AcaoDisponivelUI[] = [];

  for (const [chave, destino] of Object.entries(TRANSICOES)) {
    const [st, acaoRaw] = chave.split(":") as [StatusSolicitacao, AcaoSolicitacao];
    if (st !== statusAtual) continue;
    if (acaoRaw === "expirar") continue; // Exclusivo do relógio do sistema (RN-07)

    let desabilitada = false;
    let motivoDesabilitada: string | null = null;

    if (acaoRaw === "realizar" && dataEventoIso > hojeIso) {
      desabilitada = true;
      motivoDesabilitada = `Disponível apenas a partir da data do evento (${formatarDataBr(dataEventoIso)})`;
    }

    const meta = METADADOS_ACOES[acaoRaw];
    acoes.push({
      acao: acaoRaw,
      destino,
      rotulo: meta.rotulo,
      exigeMotivo: meta.exigeMotivo,
      requerModalProposta: meta.requerModalProposta,
      descricao: meta.descricao,
      variante: meta.variante,
      desabilitada,
      motivoDesabilitada,
    });
  }

  return acoes;
}

export function formatarDataBr(isoDate: string): string {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.slice(0, 10).split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}
