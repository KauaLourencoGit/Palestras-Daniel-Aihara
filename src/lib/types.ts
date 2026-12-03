export type StatusSolicitacao =
  | "NOVA"
  | "EM_ANALISE"
  | "PROPOSTA_ENVIADA"
  | "CONFIRMADA"
  | "REALIZADA"
  | "RECUSADA"
  | "CANCELADA";

export type FormatoPalestra = "PRESENCIAL" | "ONLINE" | "HIBRIDO";

export type AcaoSolicitacao =
  | "assumir"
  | "propor"
  | "renovar"
  | "retirar"
  | "expirar"
  | "confirmar"
  | "realizar"
  | "recusar"
  | "cancelar";

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  senhaHash: string;
  criadoEm: string;
}

export interface PalestraTema {
  id: number;
  slug: string;
  codigo: string;
  titulo: string;
  subtitulo: string;
  descricaoCurta: string;
  descricaoCompleta: string;
  publicoAlvo: string;
  duracaoMinutos: number;
  formatos: string;
  topicosProgramaticos: string[];
  entregaveis: string[];
  ordem: number;
  ativo: boolean;
  criadoEm: string;
}

export interface Proposta {
  dataEvento: string; // YYYY-MM-DD
  horario: string; // HH:MM
  valorCentavos?: number | null; // Interno e opcional (RN-14)
  observacao?: string | null;
  enviadaEm: string; // ISO
  preReservaAte: string; // ISO
}

export interface ReservaData {
  solicitacaoId: number;
  protocolo: string;
  organizacao: string;
  data: string; // YYYY-MM-DD
  slot: number; // 1..palestrasPorDia (UNIQUE data + slot)
  tipo: "PRE_RESERVA" | "CONFIRMADA";
  expiraEm: string | null; // ISO quando PRE_RESERVA
}

export interface BloqueioData {
  id: number;
  data: string; // YYYY-MM-DD (único)
  motivo: string;
  criadoEm: string;
}

export interface EventoSolicitacao {
  id: number;
  solicitacaoId: number;
  statusAnterior: StatusSolicitacao | null;
  statusNovo: StatusSolicitacao;
  acao: string;
  motivo: string | null;
  autor: "SOLICITANTE" | "DANIEL" | "SISTEMA";
  criadoEm: string;
}

export interface Solicitacao {
  id: number;
  protocolo: string;
  organizacao: string;
  nomeContato: string;
  email: string;
  telefone: string | null;
  dataDesejada: string; // YYYY-MM-DD
  dataAlternativa: string | null; // YYYY-MM-DD
  cidade: string;
  estado: string;
  formato: FormatoPalestra;
  perfilPublico: string;
  publicoEstimado: number | null;
  temaId: number | null;
  temaTitulo: string; // Cópia imutável (RN-18)
  mensagem: string | null;
  status: StatusSolicitacao;
  versao: number; // Lock otimista (RN-13)
  proposta: Proposta | null;
  consentimento: boolean;
  consentimentoEm: string;
  anonimizadoEm?: string | null;
  avisoEmailEnviado: boolean;
  ipOrigem?: string;
  criadoEm: string;
  atualizadoEm: string;
  historico: EventoSolicitacao[];
}

export interface MensagemContato {
  id: number;
  nome: string;
  email: string;
  assunto: string;
  mensagem: string;
  lida: boolean;
  criadoEm: string;
}

export interface ConfiguracaoSistema {
  palestrasPorDia: number;
  diasPreReserva: number;
  antecedenciaMinimaDias: number;
  horizonteMeses: number;
  emailAvisos: string;
  whatsappNumero: string;
}

export interface StatusConfiguracaoEmail {
  provedor: "resend";
  configurado: boolean;
  remetente: string;
  usandoDominioVerificado: boolean;
  modoSimulacaoFalha: boolean;
}

export interface ArtigoConteudo {
  slug: string;
  titulo: string;
  resumo: string;
  data: string; // DD/MM/AAAA
  dataIso: string; // YYYY-MM-DD
  autor: string;
  tempoLeitura: string;
  tags: string[];
  publicado: boolean;
  conteudoMarkdown: string;
}

export interface AcaoDisponivelUI {
  acao: AcaoSolicitacao;
  destino: StatusSolicitacao;
  rotulo: string;
  exigeMotivo: boolean;
  requerModalProposta?: boolean;
  descricao: string;
  variante: "primaria" | "perigo" | "neutra" | "confirmacao";
  desabilitada: boolean;
  motivoDesabilitada: string | null;
}
