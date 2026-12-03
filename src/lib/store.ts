import fs from "fs";
import path from "path";
import {
  AcaoSolicitacao,
  ArtigoConteudo,
  BloqueioData,
  ConfiguracaoSistema,
  EventoSolicitacao,
  FormatoPalestra,
  MensagemContato,
  PalestraTema,
  ReservaData,
  Solicitacao,
  StatusSolicitacao,
  Usuario,
} from "./types";
import { BusinessRuleError, validarTransicao } from "./state-machine";
import {
  gerarProtocolo,
  hashPassword,
  verificarRateLimitIp,
} from "./security";
import { lerArtigosMarkdownDisco } from "./content";

export interface DatabaseState {
  usuarios: Usuario[];
  temas: PalestraTema[];
  solicitacoes: Solicitacao[];
  reservas: ReservaData[];
  bloqueios: BloqueioData[];
  mensagens: MensagemContato[];
  artigosCustomizados: ArtigoConteudo[];
  configuracao: ConfiguracaoSistema;
  seqSolicitacao: number;
  seqEvento: number;
  seqTema: number;
  seqBloqueio: number;
  seqMensagem: number;
}

// Relógio injetável para testes determinísticos (RN-20 / RNF-14)
let customNowFn: (() => Date) | null = null;

export function getNow(): Date {
  return customNowFn ? customNowFn() : new Date();
}

export function getTodayIso(): string {
  const now = getNow();
  // Calcula data no fuso America/Sao_Paulo (UTC-3)
  const brTime = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  return brTime.toISOString().slice(0, 10);
}

export function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function addMonthsIso(baseIso: string, months: number): string {
  const [y, m, d] = baseIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + months, d));
  return dt.toISOString().slice(0, 10);
}

export function setClockForTests(fn: (() => Date) | null): void {
  customNowFn = fn;
}

function getStoreFilePath(): string {
  if (process.env.VERCEL || process.env.NODE_ENV === "test") {
    const tmpDir = process.env.VERCEL ? "/tmp" : path.join(process.cwd(), "data");
    return path.join(
      tmpDir,
      process.env.NODE_ENV === "test"
        ? "palestras-test-store.json"
        : "palestras-store.json"
    );
  }
  return path.join(process.cwd(), "data", "palestras-store.json");
}

let memoryStore: DatabaseState | null = null;

// Trava assíncrona global de transação (simula SELECT ... FOR UPDATE na linha do dia - D-04)
let mutexPromise: Promise<void> = Promise.resolve();

export async function withTransactionLock<T>(fn: () => Promise<T> | T): Promise<T> {
  let release!: () => void;
  const nextLock = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previousLock = mutexPromise;
  mutexPromise = previousLock.then(() => nextLock);
  await previousLock;
  try {
    return await fn();
  } finally {
    release();
  }
}

function criarSeedInicial(): DatabaseState {
  const hoje = getTodayIso();
  const agoraIso = getNow().toISOString();

  const rawAdminEmail = (process.env.ADMIN_EMAIL || "").trim();
  const adminEmail = (
    rawAdminEmail &&
    !rawAdminEmail.toUpperCase().startsWith("PREENCHER_") &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawAdminEmail)
      ? rawAdminEmail
      : "dtakeo@gmail.com"
  ).toLowerCase();
  const adminName = process.env.ADMIN_NAME || "Daniel Takeo Aihara";
  const rawAdminPass = (process.env.ADMIN_PASSWORD || "").trim();
  const adminPass =
    rawAdminPass && !rawAdminPass.toUpperCase().startsWith("PREENCHER_")
      ? rawAdminPass
      : "admin123456";

  const temas: PalestraTema[] = [
    {
      id: 1,
      slug: "financas-pessoais-e-metodo-kakeibo",
      codigo: "PAUTA 01",
      titulo: "Arquitetura do Orçamento Pessoal e Planejamento Mensal",
      subtitulo:
        "Diagnóstico de vazamentos financeiros, renegociação estruturada e formação de reserva patrimonial",
      descricaoCurta:
        "Abordagem prática de controle mensal em 4 pilares e regra 50-30-20 adaptada à realidade salarial brasileira.",
      descricaoCompleta:
        "Nesta palestra de aplicação imediata, Daniel Takeo Aihara conduz os participantes por um diagnóstico claro do fluxo mensal de renda. Sem jargões econométricos e sem fórmulas irreais, o encontro demonstra como mapear despesas invisíveis, estancar juros compostos de crédito rotativo e criar um sistema de alocação mensal que protege a tranquilidade familiar.",
      publicoAlvo:
        "Colaboradores em SIPAT, programas de bem-estar corporativo (RH), servidores públicos e convenções internas",
      duracaoMinutos: 90,
      formatos: "Presencial e Online",
      topicosProgramaticos: [
        "Auditoria de 30 dias: separando custo de sobrevivência, estilo de vida e ralos invisíveis",
        "Estrutura 50-30-20 calibrada para faixas salariais reais no Brasil",
        "Protocolo de estancamento de dívidas bancárias (rotativo, consignado e financiamentos)",
        "Construção do colchão de liquidez diária sem cair em armadilhas comerciais",
      ],
      entregaveis: [
        "Folha de balanço mensal dos 4 pilares orçamentários (PDF imprimível)",
        "Sessão de perguntas e respostas ao vivo de 20 minutos",
      ],
      ordem: 1,
      ativo: true,
      criadoEm: agoraIso,
    },
    {
      id: 2,
      slug: "investimentos-sem-especulacao-renda-fixa-e-variavel",
      codigo: "PAUTA 02",
      titulo: "Decisões de Investimento: Renda Fixa, Inflação e Patrimônio",
      subtitulo:
        "Como proteger o poder de compra e construir carteira sólida longe de promessas especulativas",
      descricaoCurta:
        "Leitura crítica de taxas (Selic, IPCA, CDI), títulos públicos, proteção do FGC e introdução responsável à renda variável.",
      descricaoCompleta:
        "Projetada para equipes e profissionais que já poupam ou desejam sair da caderneta de poupança com critério técnico. Daniel explica o mecanismo real da taxa básica de juros, a diferença entre rentabilidade nominal e ganho real acima da inflação, e como avaliar liquidez, risco de crédito e horizonte temporal antes de assinar qualquer aplicação.",
      publicoAlvo:
        "Equipes corporativas, lideranças, associações profissionais e pós-graduações",
      duracaoMinutos: 75,
      formatos: "Presencial e Online",
      topicosProgramaticos: [
        "Anatomia dos indexadores brasileiros: Taxa Selic, CDI e IPCA no poder de compra",
        "Tesouro Direto (Selic, IPCA+ e Prefixado) vs. emissões bancárias (CDB, LCI, LCA)",
        "Limites e regras reais do FGC (Fundo Garantidor de Créditos)",
        "Critérios objetivos para ingressar em Fundos Imobiliários e Ações de valor",
      ],
      entregaveis: [
        "Guia comparativo de indexadores e tributação regressiva de IR",
        "Alinhamento prévio com o RH ou coordenação do evento",
      ],
      ordem: 2,
      ativo: true,
      criadoEm: agoraIso,
    },
    {
      id: 3,
      slug: "inicio-de-carreira-e-primeiros-salarios",
      codigo: "PAUTA 03",
      titulo: "Primeiros Salários, Crédito e Autonomia para Universitários",
      subtitulo:
        "Prevenção ao endividamento precoce e uso estratégico do fator tempo no início da vida profissional",
      descricaoCurta:
        "Linguagem direta para estagiários, trainees e universitários sobre limite de cartão, compras parceladas e reserva inicial.",
      descricaoCompleta:
        "O ingresso no mercado de trabalho costuma vir acompanhado de oferta agressiva de crédito bancário e pressão de consumo. Nesta palestra voltada a universidades, programas de trainee e jovens aprendizes, Daniel desmonta as ilusões de limite disponível e demonstra matematicamente o impacto de começar a acumular patrimônio aos 20 anos.",
      publicoAlvo:
        "Universidades, semanas acadêmicas, programas de estágio/trainee e ensino médio técnico",
      duracaoMinutos: 60,
      formatos: "Presencial e Online",
      topicosProgramaticos: [
        "Por que o limite do cartão de crédito não faz parte da sua renda líquida",
        "O custo oculto do parcelamento sucessivo de itens de consumo rápido",
        "Matemática dos juros compostos: tempo de aporte vs. tamanho do aporte",
        "Planejamento financeiro para transição de estágio para efetivação",
      ],
      entregaveis: [
        "Roteiro prático de organização do primeiro contracheque",
        "Estudo de casos reais do cotidiano universitário",
      ],
      ordem: 3,
      ativo: true,
      criadoEm: agoraIso,
    },
    {
      id: 4,
      slug: "planejamento-orcamentario-e-caixa-empresarial",
      codigo: "PAUTA 04",
      titulo: "Disciplina de Caixa e Separação Patrimonial para Negócios",
      subtitulo:
        "Previsibilidade operacional, capital de giro e fronteira clara entre conta dos sócios e caixa da empresa",
      descricaoCurta:
        "Diretrizes práticas para pequenos e médios empresários organizarem pró-labore, margem de contribuição e fôlego de caixa.",
      descricaoCompleta:
        "A confusão patrimonial entre pessoa física e pessoa jurídica é a principal causa de asfixia financeira em empresas brasileiras. Daniel apresenta um protocolo enxuto de governança de caixa para gestores, definindo pró-labore fixo, ciclo operacional, ponto de equilíbrio e formação de fundo de reserva corporativo.",
      publicoAlvo:
        "Associações comerciais (ACI/CDL), encontros de empreendedores, gestores e diretores",
      duracaoMinutos: 90,
      formatos: "Presencial e Online",
      topicosProgramaticos: [
        "O princípio da entidade: definindo pró-labore e distribuição de lucros sem sangrar o caixa",
        "Diferença entre faturamento contábil, lucro econômico e geração livre de caixa",
        "Cálculo de capital de giro e descasamento entre prazos de recebimento e pagamento",
        "Reserva de contingência operacional para períodos de retração",
      ],
      entregaveis: [
        "Matriz de diagnóstico de separação PF/PJ",
        "Debate executivo com estudos de caso do setor",
      ],
      ordem: 4,
      ativo: true,
      criadoEm: agoraIso,
    },
  ];

  const data1 = addDaysIso(hoje, 14);
  const data2 = addDaysIso(hoje, 21);
  const data3 = addDaysIso(hoje, 28);
  const data4 = addDaysIso(hoje, 35);
  const dataBloqueio = addDaysIso(hoje, 18);
  const preReservaExpira = new Date(
    getNow().getTime() + 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  const solicitacoes: Solicitacao[] = [
    {
      id: 1,
      protocolo: "PAL-7H2K",
      organizacao: "Algar Tech — Diretoria de Gente & Gestão",
      nomeContato: "Mariana Oliveira",
      email: "mariana.oliveira@algartech.exemplo.com.br",
      telefone: "(34) 99812-4410",
      dataDesejada: data1,
      dataAlternativa: addDaysIso(data1, 2),
      cidade: "Uberlândia",
      estado: "MG",
      formato: "PRESENCIAL",
      perfilPublico: "Colaboradores administrativos e lideranças na Semana Interna (SIPAT)",
      publicoEstimado: 180,
      temaId: 1,
      temaTitulo: temas[0].titulo,
      mensagem:
        "Gostaríamos de realizar a palestra de abertura da nossa semana de qualidade de vida e saúde financeira no auditório central.",
      status: "NOVA",
      versao: 1,
      proposta: null,
      consentimento: true,
      consentimentoEm: agoraIso,
      avisoEmailEnviado: true,
      criadoEm: agoraIso,
      atualizadoEm: agoraIso,
      historico: [
        {
          id: 1,
          solicitacaoId: 1,
          statusAnterior: null,
          statusNovo: "NOVA",
          acao: "CRIACAO",
          motivo: "Solicitação registrada pelo formulário público do site.",
          autor: "SOLICITANTE",
          criadoEm: agoraIso,
        },
      ],
    },
    {
      id: 2,
      protocolo: "PAL-4M9R",
      organizacao: "CDL Uberaba — Câmara de Dirigentes Lojistas",
      nomeContato: "Ricardo Martins",
      email: "ricardo.martins@cdluberaba.exemplo.org.br",
      telefone: "(34) 99145-8820",
      dataDesejada: data2,
      dataAlternativa: null,
      cidade: "Uberaba",
      estado: "MG",
      formato: "PRESENCIAL",
      perfilPublico: "Empresários varejistas e gestores financeiros associados",
      publicoEstimado: 110,
      temaId: 4,
      temaTitulo: temas[3].titulo,
      mensagem:
        "Encontro mensal de empresários para preparação do planejamento orçamentário do próximo trimestre.",
      status: "EM_ANALISE",
      versao: 2,
      proposta: null,
      consentimento: true,
      consentimentoEm: agoraIso,
      avisoEmailEnviado: true,
      criadoEm: agoraIso,
      atualizadoEm: agoraIso,
      historico: [
        {
          id: 2,
          solicitacaoId: 2,
          statusAnterior: null,
          statusNovo: "NOVA",
          acao: "CRIACAO",
          motivo: "Solicitação registrada pelo formulário público do site.",
          autor: "SOLICITANTE",
          criadoEm: agoraIso,
        },
        {
          id: 3,
          solicitacaoId: 2,
          statusAnterior: "NOVA",
          statusNovo: "EM_ANALISE",
          acao: "ASSUMIR",
          motivo: "Análise de logística de deslocamento Uberlândia-Uberaba iniciada.",
          autor: "DANIEL",
          criadoEm: agoraIso,
        },
      ],
    },
    {
      id: 3,
      protocolo: "PAL-2C8T",
      organizacao: "Sicoob Aracoop — Cooperativa de Crédito",
      nomeContato: "Fernanda Vasconcelos",
      email: "fernanda.eventos@sicoob.exemplo.com.br",
      telefone: "(34) 99604-3190",
      dataDesejada: data3,
      dataAlternativa: addDaysIso(data3, 5),
      cidade: "Araguari",
      estado: "MG",
      formato: "ONLINE",
      perfilPublico: "Cooperados e jovens profissionais da região do Triângulo",
      publicoEstimado: 320,
      temaId: 2,
      temaTitulo: temas[1].titulo,
      mensagem:
        "Transmissão ao vivo para os cooperados sobre investimentos conservadores e cenário de taxa Selic.",
      status: "PROPOSTA_ENVIADA",
      versao: 3,
      proposta: {
        dataEvento: data3,
        horario: "19:30",
        valorCentavos: 380000,
        observacao:
          "Transmissão de 75 min + 15 min de Q&A via estúdio dedicado. Pré-reserva ativa por 7 dias.",
        enviadaEm: agoraIso,
        preReservaAte: preReservaExpira,
      },
      consentimento: true,
      consentimentoEm: agoraIso,
      avisoEmailEnviado: true,
      criadoEm: agoraIso,
      atualizadoEm: agoraIso,
      historico: [
        {
          id: 4,
          solicitacaoId: 3,
          statusAnterior: null,
          statusNovo: "NOVA",
          acao: "CRIACAO",
          motivo: "Solicitação registrada pelo formulário público do site.",
          autor: "SOLICITANTE",
          criadoEm: agoraIso,
        },
        {
          id: 5,
          solicitacaoId: 3,
          statusAnterior: "NOVA",
          statusNovo: "EM_ANALISE",
          acao: "ASSUMIR",
          motivo: null,
          autor: "DANIEL",
          criadoEm: agoraIso,
        },
        {
          id: 6,
          solicitacaoId: 3,
          statusAnterior: "EM_ANALISE",
          statusNovo: "PROPOSTA_ENVIADA",
          acao: "PROPOR",
          motivo: `Proposta registrada para ${data3} às 19:30 (pré-reserva de 7 dias).`,
          autor: "DANIEL",
          criadoEm: agoraIso,
        },
      ],
    },
    {
      id: 4,
      protocolo: "PAL-9V5N",
      organizacao: "UNITRI — Centro Universitário do Triângulo",
      nomeContato: "Coordenação Acadêmica TI & Negócios",
      email: "extensao@unitri.exemplo.edu.br",
      telefone: "(34) 3228-7600",
      dataDesejada: data4,
      dataAlternativa: null,
      cidade: "Uberlândia",
      estado: "MG",
      formato: "PRESENCIAL",
      perfilPublico: "Estudantes de Ciência da Computação, ADS e Administração",
      publicoEstimado: 240,
      temaId: 3,
      temaTitulo: temas[2].titulo,
      mensagem:
        "Palestra magna na Semana Acadêmica sobre gestão dos primeiros salários na carreira de tecnologia.",
      status: "CONFIRMADA",
      versao: 4,
      proposta: {
        dataEvento: data4,
        horario: "19:00",
        valorCentavos: 290000,
        observacao: "Confirmado no Bloco E — Auditório Principal.",
        enviadaEm: agoraIso,
        preReservaAte: preReservaExpira,
      },
      consentimento: true,
      consentimentoEm: agoraIso,
      avisoEmailEnviado: true,
      criadoEm: agoraIso,
      atualizadoEm: agoraIso,
      historico: [
        {
          id: 7,
          solicitacaoId: 4,
          statusAnterior: null,
          statusNovo: "NOVA",
          acao: "CRIACAO",
          motivo: "Solicitação registrada pelo formulário público do site.",
          autor: "SOLICITANTE",
          criadoEm: agoraIso,
        },
        {
          id: 8,
          solicitacaoId: 4,
          statusAnterior: "NOVA",
          statusNovo: "EM_ANALISE",
          acao: "ASSUMIR",
          motivo: null,
          autor: "DANIEL",
          criadoEm: agoraIso,
        },
        {
          id: 9,
          solicitacaoId: 4,
          statusAnterior: "EM_ANALISE",
          statusNovo: "PROPOSTA_ENVIADA",
          acao: "PROPOR",
          motivo: `Proposta registrada para ${data4} às 19:00.`,
          autor: "DANIEL",
          criadoEm: agoraIso,
        },
        {
          id: 10,
          solicitacaoId: 4,
          statusAnterior: "PROPOSTA_ENVIADA",
          statusNovo: "CONFIRMADA",
          acao: "CONFIRMAR",
          motivo: "Aceite formal recebido da coordenação acadêmica.",
          autor: "DANIEL",
          criadoEm: agoraIso,
        },
      ],
    },
  ];

  const reservas: ReservaData[] = [
    {
      solicitacaoId: 3,
      protocolo: "PAL-2C8T",
      organizacao: "Sicoob Aracoop — Cooperativa de Crédito",
      data: data3,
      slot: 1,
      tipo: "PRE_RESERVA",
      expiraEm: preReservaExpira,
    },
    {
      solicitacaoId: 4,
      protocolo: "PAL-9V5N",
      organizacao: "UNITRI — Centro Universitário do Triângulo",
      data: data4,
      slot: 1,
      tipo: "CONFIRMADA",
      expiraEm: null,
    },
  ];

  const bloqueios: BloqueioData[] = [
    {
      id: 1,
      data: dataBloqueio,
      motivo: "Compromisso externo — Congresso Nacional de Planejamento Financeiro (SP)",
      criadoEm: agoraIso,
    },
  ];

  return {
    usuarios: [
      {
        id: 1,
        nome: adminName,
        email: adminEmail,
        senhaHash: hashPassword(adminPass),
        criadoEm: agoraIso,
      },
    ],
    temas,
    solicitacoes,
    reservas,
    bloqueios,
    mensagens: [],
    artigosCustomizados: [],
    configuracao: {
      palestrasPorDia: Number(process.env.PALESTRAS_POR_DIA || 1),
      diasPreReserva: Number(process.env.DIAS_PRE_RESERVA || 7),
      antecedenciaMinimaDias: Number(process.env.ANTECEDENCIA_MINIMA_DIAS || 7),
      horizonteMeses: Number(process.env.HORIZONTE_MESES || 18),
      emailAvisos: adminEmail,
      whatsappNumero: "5534999990000",
    },
    seqSolicitacao: 5,
    seqEvento: 11,
    seqTema: 5,
    seqBloqueio: 2,
    seqMensagem: 1,
  };
}

export function getStore(): DatabaseState {
  if (memoryStore) return memoryStore;
  const filePath = getStoreFilePath();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf-8");
      memoryStore = JSON.parse(raw) as DatabaseState;
      return memoryStore;
    }
  } catch {
    // Fallback para seed em memória caso disco não esteja acessível
  }

  memoryStore = criarSeedInicial();
  persistStore();
  return memoryStore;
}

export function persistStore(): void {
  if (!memoryStore) return;
  const filePath = getStoreFilePath();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(memoryStore, null, 2), "utf-8");
  } catch {
    // Em ambientes read-only fora de /tmp, mantém em memória sem falhar
  }
}

export function resetStoreForTests(): DatabaseState {
  memoryStore = criarSeedInicial();
  persistStore();
  return memoryStore;
}

// ============================================================================
// SERVIÇOS DE DOMÍNIO — TEMAS E CONTEÚDOS (MÓDULOS A e E)
// ============================================================================

export function listarTemas(apenasAtivos: boolean = true): PalestraTema[] {
  const store = getStore();
  return store.temas
    .filter((t) => (apenasAtivos ? t.ativo : true))
    .sort((a, b) => a.ordem - b.ordem);
}

export function obterTemaPorSlug(
  slug: string,
  apenasAtivos: boolean = true
): PalestraTema | null {
  const store = getStore();
  const tema = store.temas.find((t) => t.slug === slug);
  if (!tema) return null;
  if (apenasAtivos && !tema.ativo) return null;
  return tema;
}

export function salvarTema(input: {
  id?: number;
  titulo: string;
  subtitulo?: string;
  descricaoCurta: string;
  descricaoCompleta: string;
  publicoAlvo: string;
  duracaoMinutos: number;
  formatos: string;
  topicosProgramaticos?: string[];
  entregaveis?: string[];
  ordem?: number;
  ativo?: boolean;
}): PalestraTema {
  const store = getStore();
  const titulo = input.titulo.trim();
  if (titulo.length < 3 || titulo.length > 100) {
    throw new BusinessRuleError(
      "VALIDACAO",
      "O título do tema deve ter entre 3 e 100 caracteres.",
      422
    );
  }
  if (input.duracaoMinutos < 15 || input.duracaoMinutos > 480) {
    throw new BusinessRuleError(
      "VALIDACAO",
      "A duração da palestra deve estar entre 15 e 480 minutos.",
      422
    );
  }

  const slugBase = titulo
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  if (input.id) {
    const existente = store.temas.find((t) => t.id === input.id);
    if (!existente) {
      throw new BusinessRuleError("NAO_ENCONTRADO", "Tema não encontrado.", 404);
    }
    existente.titulo = titulo;
    existente.subtitulo = (input.subtitulo ?? existente.subtitulo).trim();
    existente.descricaoCurta = input.descricaoCurta.trim();
    existente.descricaoCompleta = input.descricaoCompleta.trim();
    existente.publicoAlvo = input.publicoAlvo.trim();
    existente.duracaoMinutos = input.duracaoMinutos;
    existente.formatos = input.formatos.trim();
    if (input.topicosProgramaticos) {
      existente.topicosProgramaticos = input.topicosProgramaticos;
    }
    if (input.entregaveis) {
      existente.entregaveis = input.entregaveis;
    }
    if (input.ordem !== undefined) existente.ordem = input.ordem;
    if (input.ativo !== undefined) existente.ativo = input.ativo;
    persistStore();
    return existente;
  }

  const id = store.seqTema++;
  const novo: PalestraTema = {
    id,
    slug: `${slugBase}-${id}`,
    codigo: `PAUTA ${String(id).padStart(2, "0")}`,
    titulo,
    subtitulo: (input.subtitulo || "").trim(),
    descricaoCurta: input.descricaoCurta.trim(),
    descricaoCompleta: input.descricaoCompleta.trim(),
    publicoAlvo: input.publicoAlvo.trim(),
    duracaoMinutos: input.duracaoMinutos,
    formatos: input.formatos.trim() || "Presencial e Online",
    topicosProgramaticos: input.topicosProgramaticos || [
      "Diagnóstico inicial do cenário",
      "Ferramentas práticas e plano de ação",
    ],
    entregaveis: input.entregaveis || ["Material de apoio em PDF"],
    ordem: input.ordem ?? store.temas.length + 1,
    ativo: input.ativo ?? true,
    criadoEm: getNow().toISOString(),
  };

  store.temas.push(novo);
  persistStore();
  return novo;
}

export function listarArtigos(apenasPublicados: boolean = true): ArtigoConteudo[] {
  const store = getStore();
  const doDisco = lerArtigosMarkdownDisco();
  const mapa = new Map<string, ArtigoConteudo>();

  for (const art of doDisco) {
    mapa.set(art.slug, art);
  }
  for (const custom of store.artigosCustomizados) {
    mapa.set(custom.slug, custom);
  }

  return Array.from(mapa.values())
    .filter((a) => (apenasPublicados ? a.publicado : true))
    .sort((a, b) => b.dataIso.localeCompare(a.dataIso));
}

export function obterArtigoPorSlug(
  slug: string,
  incluirRascunho: boolean = false
): ArtigoConteudo | null {
  const todos = listarArtigos(!incluirRascunho);
  return todos.find((a) => a.slug === slug) ?? null;
}

export function salvarArtigo(input: {
  slug?: string;
  titulo: string;
  resumo: string;
  tempoLeitura?: string;
  tags?: string[];
  publicado: boolean;
  conteudoMarkdown: string;
}): ArtigoConteudo {
  const store = getStore();
  const titulo = input.titulo.trim();
  if (titulo.length < 5) {
    throw new BusinessRuleError(
      "VALIDACAO",
      "O título do artigo deve ter pelo menos 5 caracteres.",
      422
    );
  }

  const slug =
    input.slug?.trim() ||
    titulo
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  const hojeIso = getTodayIso();
  const [y, m, d] = hojeIso.split("-");
  const dataBr = `${d}/${m}/${y}`;

  const artigo: ArtigoConteudo = {
    slug,
    titulo,
    resumo: input.resumo.trim(),
    data: dataBr,
    dataIso: hojeIso,
    autor: "Daniel Takeo Aihara",
    tempoLeitura: input.tempoLeitura?.trim() || "5 min",
    tags: input.tags?.length ? input.tags : ["Educação Financeira"],
    publicado: input.publicado,
    conteudoMarkdown: input.conteudoMarkdown,
  };

  const idx = store.artigosCustomizados.findIndex((a) => a.slug === slug);
  if (idx >= 0) {
    store.artigosCustomizados[idx] = artigo;
  } else {
    store.artigosCustomizados.push(artigo);
  }
  persistStore();
  return artigo;
}

// ============================================================================
// SERVIÇOS DE DOMÍNIO — AGENDA E OCUPAÇÃO DE DATAS (RN-04 a RN-08, D-04)
// ============================================================================

export function validarJanelaData(dataIso: string): void {
  const store = getStore();
  const hoje = getTodayIso();
  const minIso = addDaysIso(hoje, store.configuracao.antecedenciaMinimaDias);
  const maxIso = addMonthsIso(hoje, store.configuracao.horizonteMeses);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataIso) || dataIso < minIso || dataIso > maxIso) {
    const [y, m, d] = minIso.split("-");
    throw new BusinessRuleError(
      "DATA_FORA_DA_JANELA",
      `Escolha uma data a partir de ${d}/${m}/${y} (antecedência mínima de ${store.configuracao.antecedenciaMinimaDias} dias e horizonte de ${store.configuracao.horizonteMeses} meses).`,
      422,
      { dataInformada: dataIso, dataMinima: minIso, dataMaxima: maxIso }
    );
  }
}

/**
 * Filtra reservas vigentes para uma data (CONFIRMADA ou PRE_RESERVA com expiraEm > agora)
 * excluindo opcionalmente a própria solicitação (RN-04).
 */
export function obterReservasVigentesNoDia(
  dataIso: string,
  excluirSolicitacaoId?: number
): ReservaData[] {
  const store = getStore();
  const agoraIso = getNow().toISOString();

  return store.reservas.filter((r) => {
    if (r.data !== dataIso) return false;
    if (excluirSolicitacaoId !== undefined && r.solicitacaoId === excluirSolicitacaoId) {
      return false;
    }
    if (r.tipo === "CONFIRMADA") return true;
    return r.expiraEm !== null && r.expiraEm > agoraIso;
  });
}

/**
 * Executa a expiração idempotente de pré-reservas vencidas (RN-07 / UC13).
 */
export function expirarPreReservasVencidas(): number {
  const store = getStore();
  const agoraIso = getNow().toISOString();
  let expiradasCount = 0;

  const vencidas = store.reservas.filter(
    (r) => r.tipo === "PRE_RESERVA" && r.expiraEm !== null && r.expiraEm <= agoraIso
  );

  for (const reserva of vencidas) {
    const sol = store.solicitacoes.find((s) => s.id === reserva.solicitacaoId);
    // Remove a reserva da tabela de ocupação
    store.reservas = store.reservas.filter(
      (r) => r.solicitacaoId !== reserva.solicitacaoId
    );

    if (sol && sol.status === "PROPOSTA_ENVIADA") {
      const statusAnterior = sol.status;
      sol.status = "EM_ANALISE";
      sol.versao += 1;
      sol.atualizadoEm = agoraIso;

      const evento: EventoSolicitacao = {
        id: store.seqEvento++,
        solicitacaoId: sol.id,
        statusAnterior,
        statusNovo: "EM_ANALISE",
        acao: "PRE_RESERVA_EXPIRADA",
        motivo: `Pré-reserva da data ${reserva.data} expirou sem confirmação no prazo.`,
        autor: "SISTEMA",
        criadoEm: agoraIso,
      };
      sol.historico.unshift(evento);
      expiradasCount++;
    }
  }

  if (expiradasCount > 0) {
    persistStore();
  }
  return expiradasCount;
}

/**
 * Núcleo crítico Seção 10.1 / 10.2:
 * Verifica disponibilidade sob trava e aloca o menor slot livre 1..palestrasPorDia.
 */
function alocarReservaNoDia(params: {
  solicitacao: Solicitacao;
  dataIso: string;
  tipo: "PRE_RESERVA" | "CONFIRMADA";
  expiraEm: string | null;
}): ReservaData {
  const store = getStore();
  const { solicitacao, dataIso, tipo, expiraEm } = params;

  // 1. Verifica bloqueio de agenda no dia (RN-08)
  const bloqueio = store.bloqueios.find((b) => b.data === dataIso);
  if (bloqueio) {
    throw new BusinessRuleError(
      "DATA_BLOQUEADA",
      `Este dia está bloqueado: ${bloqueio.motivo}.`,
      409,
      { data: dataIso, motivo: bloqueio.motivo }
    );
  }

  // 2. Limpa pré-reservas vencidas naquela data antes de alocar vaga
  const agoraIso = getNow().toISOString();
  store.reservas = store.reservas.filter(
    (r) =>
      !(
        r.data === dataIso &&
        r.tipo === "PRE_RESERVA" &&
        r.expiraEm !== null &&
        r.expiraEm <= agoraIso &&
        r.solicitacaoId !== solicitacao.id
      )
  );

  // 3. Consulta ocupações vigentes de outras solicitações (RN-04)
  const ocupadas = obterReservasVigentesNoDia(dataIso, solicitacao.id);
  const limite = store.configuracao.palestrasPorDia;

  if (ocupadas.length >= limite) {
    const protocolos = ocupadas.map((o) => o.protocolo);
    const detalhePrimeiro = ocupadas[0];
    const sufixo =
      detalhePrimeiro.tipo === "PRE_RESERVA" && detalhePrimeiro.expiraEm
        ? ` (pré-reserva até ${detalhePrimeiro.expiraEm.slice(8, 10)}/${detalhePrimeiro.expiraEm.slice(5, 7)})`
        : " (confirmada)";

    throw new BusinessRuleError(
      "CONFLITO_DE_DATA",
      `Esta data já está ocupada por ${protocolos.join(", ")}${sufixo}. Escolha outra data.`,
      409,
      {
        data: dataIso,
        ocupadoPor: protocolos,
        limiteDiario: limite,
      }
    );
  }

  // 4. Determina o menor slot livre em 1..palestrasPorDia — garante UNIQUE(data, slot) (D-04)
  const slotsOcupados = new Set(ocupadas.map((o) => o.slot));
  let slotLivre = 1;
  while (slotsOcupados.has(slotLivre) && slotLivre <= limite) {
    slotLivre++;
  }
  if (slotLivre > limite) {
    throw new BusinessRuleError(
      "CONFLITO_DE_DATA",
      "Limite diário atingido para esta data.",
      409,
      { ocupadoPor: ocupadas.map((o) => o.protocolo) }
    );
  }

  // Remove reserva anterior desta solicitação (caso estivesse em outra data - RN-05 / CT-12)
  store.reservas = store.reservas.filter((r) => r.solicitacaoId !== solicitacao.id);

  const novaReserva: ReservaData = {
    solicitacaoId: solicitacao.id,
    protocolo: solicitacao.protocolo,
    organizacao: solicitacao.organizacao,
    data: dataIso,
    slot: slotLivre,
    tipo,
    expiraEm,
  };

  store.reservas.push(novaReserva);
  return novaReserva;
}

// ============================================================================
// SERVIÇOS DE DOMÍNIO — SOLICITAÇÕES (MÓDULOS B e C)
// ============================================================================

export interface CriarSolicitacaoInput {
  organizacao: string;
  nomeContato: string;
  email: string;
  telefone?: string | null;
  dataDesejada: string;
  dataAlternativa?: string | null;
  cidade: string;
  estado: string;
  formato: FormatoPalestra;
  perfilPublico: string;
  publicoEstimado?: number | null;
  temaId?: number | null;
  temaLivre?: string | null;
  mensagem?: string | null;
  consentimento: boolean;
  website?: string | null; // Honeypot (RN-16)
}

export async function criarSolicitacao(
  input: CriarSolicitacaoInput,
  ipCliente: string = "127.0.0.1"
): Promise<{ solicitacao: Solicitacao; duplicada: boolean }> {
  return withTransactionLock(() => {
    const store = getStore();
    const agora = getNow();
    const agoraIso = agora.toISOString();

    // RN-16: Campo-armadilha (honeypot)
    if (input.website && input.website.trim().length > 0) {
      throw new BusinessRuleError(
        "SPAM_DETECTADO",
        "Submissão rejeitada pelo filtro anti-spam.",
        422
      );
    }

    // RN-01: Validação de campos obrigatórios e consentimento LGPD
    if (!input.consentimento) {
      throw new BusinessRuleError(
        "VALIDACAO",
        "É obrigatório aceitar o termo de consentimento de privacidade (LGPD).",
        422,
        { campo: "consentimento" }
      );
    }

    const organizacao = (input.organizacao || "").trim();
    const nomeContato = (input.nomeContato || "").trim();
    const email = (input.email || "").trim().toLowerCase();
    const cidade = (input.cidade || "").trim();
    const estado = (input.estado || "").trim().toUpperCase();
    const perfilPublico = (input.perfilPublico || "").trim();

    if (organizacao.length < 2 || organizacao.length > 120) {
      throw new BusinessRuleError(
        "VALIDACAO",
        "Informe o nome da empresa ou instituição (2 a 120 caracteres).",
        422,
        { campo: "organizacao" }
      );
    }
    if (nomeContato.length < 2 || nomeContato.length > 100) {
      throw new BusinessRuleError(
        "VALIDACAO",
        "Informe o nome do responsável pelo contato (2 a 100 caracteres).",
        422,
        { campo: "nomeContato" }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BusinessRuleError(
        "VALIDACAO",
        "Informe um endereço de e-mail corporativo ou pessoal válido.",
        422,
        { campo: "email" }
      );
    }
    if (cidade.length < 2 || estado.length !== 2) {
      throw new BusinessRuleError(
        "VALIDACAO",
        "Informe a cidade e a sigla da UF (2 letras).",
        422,
        { campo: "cidade" }
      );
    }
    if (perfilPublico.length < 2 || perfilPublico.length > 200) {
      throw new BusinessRuleError(
        "VALIDACAO",
        "Descreva o perfil do público participante (até 200 caracteres).",
        422,
        { campo: "perfilPublico" }
      );
    }

    // RN-02: Validação de janela de datas
    validarJanelaData(input.dataDesejada);
    if (input.dataAlternativa && input.dataAlternativa.trim()) {
      validarJanelaData(input.dataAlternativa.trim());
    }

    // RN-16: Detecção de duplicidade em 24h (mesmo e-mail + mesma data desejada)
    const limite24hMs = agora.getTime() - 24 * 60 * 60 * 1000;
    const duplicada = store.solicitacoes.find(
      (s) =>
        s.email === email &&
        s.dataDesejada === input.dataDesejada &&
        new Date(s.criadoEm).getTime() >= limite24hMs
    );
    if (duplicada) {
      return { solicitacao: duplicada, duplicada: true };
    }

    // RN-16 / RNF-08: Limite de 5 envios por hora por IP
    if (!verificarRateLimitIp(ipCliente, agora.getTime())) {
      throw new BusinessRuleError(
        "MUITAS_TENTATIVAS",
        "Muitas tentativas em pouco tempo. Tente novamente mais tarde.",
        429
      );
    }

    // RN-18: Cópia imutável do título do tema
    let temaTitulo = "Tema personalizado sob alinhamento";
    let temaId: number | null = null;
    if (input.temaId) {
      const tema = store.temas.find((t) => t.id === Number(input.temaId));
      if (tema) {
        temaId = tema.id;
        temaTitulo = tema.titulo;
      }
    } else if (input.temaLivre && input.temaLivre.trim()) {
      temaTitulo = input.temaLivre.trim();
    }

    // Gera protocolo único legível
    let protocolo = gerarProtocolo();
    while (store.solicitacoes.some((s) => s.protocolo === protocolo)) {
      protocolo = gerarProtocolo();
    }

    const id = store.seqSolicitacao++;
    const eventoCriacao: EventoSolicitacao = {
      id: store.seqEvento++,
      solicitacaoId: id,
      statusAnterior: null,
      statusNovo: "NOVA",
      acao: "CRIACAO",
      motivo: "Solicitação registrada pelo formulário público com protocolo único.",
      autor: "SOLICITANTE",
      criadoEm: agoraIso,
    };

    const nova: Solicitacao = {
      id,
      protocolo,
      organizacao,
      nomeContato,
      email,
      telefone: input.telefone?.trim() || null,
      dataDesejada: input.dataDesejada,
      dataAlternativa: input.dataAlternativa?.trim() || null,
      cidade,
      estado,
      formato: input.formato || "PRESENCIAL",
      perfilPublico,
      publicoEstimado: input.publicoEstimado ? Number(input.publicoEstimado) : null,
      temaId,
      temaTitulo,
      mensagem: input.mensagem?.trim() || null,
      status: "NOVA",
      versao: 1,
      proposta: null,
      consentimento: true,
      consentimentoEm: agoraIso,
      avisoEmailEnviado: process.env.SMTP_FAIL_SIMULATION !== "true",
      ipOrigem: ipCliente,
      criadoEm: agoraIso,
      atualizadoEm: agoraIso,
      historico: [eventoCriacao],
    };

    store.solicitacoes.unshift(nova);
    persistStore();
    return { solicitacao: nova, duplicada: false };
  });
}

export function listarSolicitacoes(filtros?: {
  status?: string;
  busca?: string;
  ordem?: string;
  dataInicio?: string;
  dataFim?: string;
  pagina?: number;
  porPagina?: number;
}): {
  solicitacoes: Solicitacao[];
  totais: Record<string, number>;
  paginacao: {
    pagina: number;
    porPagina: number;
    totalFiltrado: number;
    totalPaginas: number;
  };
} {
  // Atualiza pré-reservas vencidas antes de listar
  expirarPreReservasVencidas();

  const store = getStore();
  const abertasSet = new Set<StatusSolicitacao>([
    "NOVA",
    "EM_ANALISE",
    "PROPOSTA_ENVIADA",
    "CONFIRMADA",
  ]);

  const totais: Record<string, number> = {
    TODAS: store.solicitacoes.length,
    ABERTAS: 0,
    NOVA: 0,
    EM_ANALISE: 0,
    PROPOSTA_ENVIADA: 0,
    CONFIRMADA: 0,
    REALIZADA: 0,
    RECUSADA: 0,
    CANCELADA: 0,
  };

  for (const s of store.solicitacoes) {
    totais[s.status] = (totais[s.status] || 0) + 1;
    if (abertasSet.has(s.status)) {
      totais.ABERTAS += 1;
    }
  }

  let lista = [...store.solicitacoes];

  const statusFiltro = filtros?.status || "ABERTAS";
  if (statusFiltro === "ABERTAS") {
    lista = lista.filter((s) => abertasSet.has(s.status));
  } else if (statusFiltro !== "TODAS") {
    lista = lista.filter((s) => s.status === statusFiltro);
  }

  const dataInicio = filtros?.dataInicio?.trim() || "";
  const dataFim = filtros?.dataFim?.trim() || "";
  if (dataInicio) {
    lista = lista.filter(
      (s) => (s.proposta?.dataEvento || s.dataDesejada) >= dataInicio
    );
  }
  if (dataFim) {
    lista = lista.filter(
      (s) => (s.proposta?.dataEvento || s.dataDesejada) <= dataFim
    );
  }

  if (filtros?.busca && filtros.busca.trim()) {
    const q = filtros.busca.trim().toLowerCase();
    lista = lista.filter(
      (s) =>
        s.protocolo.toLowerCase().includes(q) ||
        s.organizacao.toLowerCase().includes(q) ||
        s.nomeContato.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.cidade.toLowerCase().includes(q) ||
        s.temaTitulo.toLowerCase().includes(q)
    );
  }

  const ordem = filtros?.ordem || "criado_desc";
  if (ordem === "data_asc") {
    lista.sort((a, b) =>
      (a.proposta?.dataEvento || a.dataDesejada).localeCompare(
        b.proposta?.dataEvento || b.dataDesejada
      )
    );
  } else if (ordem === "data_desc") {
    lista.sort((a, b) =>
      (b.proposta?.dataEvento || b.dataDesejada).localeCompare(
        a.proposta?.dataEvento || a.dataDesejada
      )
    );
  } else {
    // Novas e mais recentes no topo
    lista.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  const totalFiltrado = lista.length;
  const porPagina = Math.max(
    1,
    Math.min(100, Number(filtros?.porPagina) || totalFiltrado || 20)
  );
  const totalPaginas = Math.max(1, Math.ceil(totalFiltrado / porPagina));
  const pagina = Math.max(1, Math.min(totalPaginas, Number(filtros?.pagina) || 1));

  if (filtros?.pagina || filtros?.porPagina) {
    const inicio = (pagina - 1) * porPagina;
    lista = lista.slice(inicio, inicio + porPagina);
  }

  return {
    solicitacoes: lista,
    totais,
    paginacao: {
      pagina,
      porPagina,
      totalFiltrado,
      totalPaginas,
    },
  };
}

export function obterSolicitacaoPorId(id: number): Solicitacao | null {
  expirarPreReservasVencidas();
  const store = getStore();
  return store.solicitacoes.find((s) => s.id === id) ?? null;
}

export function obterSolicitacaoPorProtocolo(protocolo: string): Solicitacao | null {
  const store = getStore();
  const limpo = protocolo.trim().toUpperCase();
  return store.solicitacoes.find((s) => s.protocolo === limpo) ?? null;
}

/**
 * Executa ações de transição da máquina de estados (assumir, recusar, retirar, realizar, cancelar).
 */
export async function executarAcaoSolicitacao(params: {
  id: number;
  versao: number;
  acao: AcaoSolicitacao;
  motivo?: string | null;
  autor?: "DANIEL" | "SISTEMA";
}): Promise<Solicitacao> {
  return withTransactionLock(() => {
    const store = getStore();
    const sol = store.solicitacoes.find((s) => s.id === params.id);
    if (!sol) {
      throw new BusinessRuleError(
        "NAO_ENCONTRADO",
        "Solicitação não encontrada.",
        404
      );
    }

    // RN-13: Lock otimista de versão
    if (sol.versao !== params.versao) {
      throw new BusinessRuleError(
        "VERSAO_DESATUALIZADA",
        "A solicitação foi alterada em outra tela. Atualizamos os dados; confira antes de continuar.",
        409,
        { versaoAtual: sol.versao }
      );
    }

    const dataEventoRef = sol.proposta?.dataEvento || sol.dataDesejada;
    const hojeIso = getTodayIso();

    const novoStatus = validarTransicao({
      statusAtual: sol.status,
      acao: params.acao,
      motivo: params.motivo,
      dataEventoIso: dataEventoRef,
      hojeIso,
    });

    // Se a ação for retirar, recusar ou cancelar, libera a data reservada (RN-09 / Seção 6.4)
    if (
      params.acao === "retirar" ||
      params.acao === "recusar" ||
      params.acao === "cancelar"
    ) {
      store.reservas = store.reservas.filter((r) => r.solicitacaoId !== sol.id);
      if (params.acao === "retirar") {
        sol.proposta = null;
      }
    }

    const agoraIso = getNow().toISOString();
    const statusAnterior = sol.status;
    sol.status = novoStatus;
    sol.versao += 1;
    sol.atualizadoEm = agoraIso;

    const evento: EventoSolicitacao = {
      id: store.seqEvento++,
      solicitacaoId: sol.id,
      statusAnterior,
      statusNovo: novoStatus,
      acao: params.acao.toUpperCase(),
      motivo: params.motivo?.trim() || null,
      autor: params.autor || "DANIEL",
      criadoEm: agoraIso,
    };
    sol.historico.unshift(evento);

    persistStore();
    return sol;
  });
}

/**
 * UC07 / RN-05: Registra proposta (ou altera a data da proposta) e cria pré-reserva de 7 dias.
 */
export async function registrarProposta(params: {
  id: number;
  versao: number;
  dataEvento: string;
  horario?: string;
  valorCentavos?: number | null;
  observacao?: string | null;
}): Promise<Solicitacao> {
  return withTransactionLock(() => {
    const store = getStore();
    const sol = store.solicitacoes.find((s) => s.id === params.id);
    if (!sol) {
      throw new BusinessRuleError("NAO_ENCONTRADO", "Solicitação não encontrada.", 404);
    }

    if (sol.versao !== params.versao) {
      throw new BusinessRuleError(
        "VERSAO_DESATUALIZADA",
        "A solicitação foi alterada em outra tela. Atualizamos os dados; confira antes de continuar.",
        409,
        { versaoAtual: sol.versao }
      );
    }

    if (sol.status !== "EM_ANALISE" && sol.status !== "PROPOSTA_ENVIADA") {
      throw new BusinessRuleError(
        "TRANSICAO_INVALIDA",
        `Não é possível registrar proposta quando o status é '${sol.status}'.`,
        409
      );
    }

    validarJanelaData(params.dataEvento);

    const agora = getNow();
    const agoraIso = agora.toISOString();
    const expiraEm = new Date(
      agora.getTime() + store.configuracao.diasPreReserva * 24 * 60 * 60 * 1000
    ).toISOString();

    // Verifica conflito e aloca vaga sob trava (RN-04, RN-05)
    alocarReservaNoDia({
      solicitacao: sol,
      dataIso: params.dataEvento,
      tipo: "PRE_RESERVA",
      expiraEm,
    });

    const statusAnterior = sol.status;
    sol.status = "PROPOSTA_ENVIADA";
    sol.versao += 1;
    sol.atualizadoEm = agoraIso;
    sol.proposta = {
      dataEvento: params.dataEvento,
      horario: params.horario?.trim() || "19:00",
      valorCentavos:
        params.valorCentavos !== undefined ? params.valorCentavos : null,
      observacao: params.observacao?.trim() || null,
      enviadaEm: agoraIso,
      preReservaAte: expiraEm,
    };

    const evento: EventoSolicitacao = {
      id: store.seqEvento++,
      solicitacaoId: sol.id,
      statusAnterior,
      statusNovo: "PROPOSTA_ENVIADA",
      acao: "PROPOR",
      motivo: `Proposta registrada para ${params.dataEvento} às ${sol.proposta.horario}. Pré-reserva válida por ${store.configuracao.diasPreReserva} dias.`,
      autor: "DANIEL",
      criadoEm: agoraIso,
    };
    sol.historico.unshift(evento);

    persistStore();
    return sol;
  });
}

/**
 * UC07-A1 / RN-05: Renova pré-reserva de proposta vigente.
 */
export async function renovarPreReserva(params: {
  id: number;
  versao: number;
}): Promise<Solicitacao> {
  return withTransactionLock(() => {
    const store = getStore();
    const sol = store.solicitacoes.find((s) => s.id === params.id);
    if (!sol) {
      throw new BusinessRuleError("NAO_ENCONTRADO", "Solicitação não encontrada.", 404);
    }
    if (sol.versao !== params.versao) {
      throw new BusinessRuleError(
        "VERSAO_DESATUALIZADA",
        "A solicitação foi alterada em outra tela. Atualizamos os dados; confira antes de continuar.",
        409
      );
    }
    if (sol.status !== "PROPOSTA_ENVIADA" || !sol.proposta) {
      throw new BusinessRuleError(
        "TRANSICAO_INVALIDA",
        "Só é possível renovar pré-reserva de uma solicitação com proposta enviada.",
        409
      );
    }

    const agora = getNow();
    const agoraIso = agora.toISOString();
    const novaExpiracao = new Date(
      agora.getTime() + store.configuracao.diasPreReserva * 24 * 60 * 60 * 1000
    ).toISOString();

    alocarReservaNoDia({
      solicitacao: sol,
      dataIso: sol.proposta.dataEvento,
      tipo: "PRE_RESERVA",
      expiraEm: novaExpiracao,
    });

    sol.proposta.preReservaAte = novaExpiracao;
    sol.versao += 1;
    sol.atualizadoEm = agoraIso;

    sol.historico.unshift({
      id: store.seqEvento++,
      solicitacaoId: sol.id,
      statusAnterior: "PROPOSTA_ENVIADA",
      statusNovo: "PROPOSTA_ENVIADA",
      acao: "RENOVAR",
      motivo: `Pré-reserva da data ${sol.proposta.dataEvento} renovada por mais ${store.configuracao.diasPreReserva} dias.`,
      autor: "DANIEL",
      criadoEm: agoraIso,
    });

    persistStore();
    return sol;
  });
}

/**
 * UC08 / RN-06 / D-04: Confirma palestra sob trava transacional única (testado por CT-08).
 */
export async function confirmarPalestra(params: {
  id: number;
  versao: number;
  motivo?: string | null;
}): Promise<Solicitacao> {
  return withTransactionLock(() => {
    const store = getStore();
    const sol = store.solicitacoes.find((s) => s.id === params.id);
    if (!sol) {
      throw new BusinessRuleError("NAO_ENCONTRADO", "Solicitação não encontrada.", 404);
    }
    if (sol.versao !== params.versao) {
      throw new BusinessRuleError(
        "VERSAO_DESATUALIZADA",
        "A solicitação foi alterada em outra tela. Atualizamos os dados; confira antes de continuar.",
        409
      );
    }
    if (sol.status !== "PROPOSTA_ENVIADA") {
      throw new BusinessRuleError(
        "TRANSICAO_INVALIDA",
        `Não é possível confirmar uma solicitação com status '${sol.status}'.`,
        409
      );
    }

    const dataEvento = sol.proposta?.dataEvento || sol.dataDesejada;

    // Aloca ou converte para CONFIRMADA sob trava do dia e restrição UNIQUE(data, slot)
    alocarReservaNoDia({
      solicitacao: sol,
      dataIso: dataEvento,
      tipo: "CONFIRMADA",
      expiraEm: null,
    });

    const agoraIso = getNow().toISOString();
    const statusAnterior = sol.status;
    sol.status = "CONFIRMADA";
    sol.versao += 1;
    sol.atualizadoEm = agoraIso;

    sol.historico.unshift({
      id: store.seqEvento++,
      solicitacaoId: sol.id,
      statusAnterior,
      statusNovo: "CONFIRMADA",
      acao: "CONFIRMAR",
      motivo:
        params.motivo?.trim() ||
        `Palestra confirmada em definitivo na agenda para ${dataEvento}.`,
      autor: "DANIEL",
      criadoEm: agoraIso,
    });

    persistStore();
    return sol;
  });
}

// ============================================================================
// SERVIÇOS DE DOMÍNIO — AGENDA MENSAL E BLOQUEIOS (MÓDULO D)
// ============================================================================

export function obterAgendaMensal(anoMes?: string): {
  mes: string;
  reservas: ReservaData[];
  bloqueios: BloqueioData[];
  configuracao: ConfiguracaoSistema;
} {
  expirarPreReservasVencidas();
  const store = getStore();
  const mesRef = anoMes || getTodayIso().slice(0, 7);
  const agoraIso = getNow().toISOString();

  const reservas = store.reservas.filter(
    (r) =>
      r.data.startsWith(mesRef) &&
      (r.tipo === "CONFIRMADA" || (r.expiraEm !== null && r.expiraEm > agoraIso))
  );
  const bloqueios = store.bloqueios.filter((b) => b.data.startsWith(mesRef));

  return {
    mes: mesRef,
    reservas,
    bloqueios,
    configuracao: store.configuracao,
  };
}

export async function criarBloqueioAgenda(params: {
  data: string;
  motivo: string;
}): Promise<BloqueioData> {
  return withTransactionLock(() => {
    const store = getStore();
    const motivo = (params.motivo || "").trim();
    if (motivo.length < 3 || motivo.length > 120) {
      throw new BusinessRuleError(
        "VALIDACAO",
        "O motivo do bloqueio deve ter entre 3 e 120 caracteres.",
        422
      );
    }

    // RN-08: Não permite bloquear dia com confirmação ou pré-reserva vigente
    const ocupadas = obterReservasVigentesNoDia(params.data);
    if (ocupadas.length > 0) {
      const lista = ocupadas.map((o) => o.protocolo);
      throw new BusinessRuleError(
        "BLOQUEIO_COM_CONFLITO",
        `Não é possível bloquear: há palestra(s) ocupando este dia (${lista.join(", ")}).`,
        409,
        { conflitos: lista }
      );
    }

    const existente = store.bloqueios.find((b) => b.data === params.data);
    if (existente) {
      existente.motivo = motivo;
      persistStore();
      return existente;
    }

    const novo: BloqueioData = {
      id: store.seqBloqueio++,
      data: params.data,
      motivo,
      criadoEm: getNow().toISOString(),
    };
    store.bloqueios.push(novo);
    persistStore();
    return novo;
  });
}

export async function removerBloqueioAgenda(dataIso: string): Promise<void> {
  return withTransactionLock(() => {
    const store = getStore();
    store.bloqueios = store.bloqueios.filter((b) => b.data !== dataIso);
    persistStore();
  });
}

// ============================================================================
// SERVIÇOS DE DOMÍNIO — CONTATO, CONFIGURAÇÕES E LGPD (US-05, US-12)
// ============================================================================

export function registrarMensagemContato(
  input: {
    nome: string;
    email: string;
    assunto?: string;
    mensagem: string;
    website?: string;
  },
  ipCliente: string = "127.0.0.1"
): MensagemContato {
  const store = getStore();
  if (input.website && input.website.trim()) {
    throw new BusinessRuleError("SPAM_DETECTADO", "Envio rejeitado.", 422);
  }
  if (!verificarRateLimitIp(ipCliente, getNow().getTime())) {
    throw new BusinessRuleError(
      "MUITAS_TENTATIVAS",
      "Muitas tentativas em pouco tempo. Tente novamente mais tarde.",
      429
    );
  }

  const nome = (input.nome || "").trim();
  const email = (input.email || "").trim().toLowerCase();
  const mensagem = (input.mensagem || "").trim();

  if (nome.length < 2) {
    throw new BusinessRuleError(
      "VALIDACAO",
      "Informe seu nome completo (mínimo 2 caracteres).",
      422,
      { campo: "nome" }
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BusinessRuleError(
      "VALIDACAO",
      "Informe um endereço de e-mail válido para resposta.",
      422,
      { campo: "email" }
    );
  }
  if (mensagem.length < 5) {
    throw new BusinessRuleError(
      "VALIDACAO",
      "Escreva uma mensagem com pelo menos 5 caracteres.",
      422,
      { campo: "mensagem" }
    );
  }

  const nova: MensagemContato = {
    id: store.seqMensagem++,
    nome,
    email,
    assunto: (input.assunto || "Dúvida geral").trim(),
    mensagem,
    lida: false,
    criadoEm: getNow().toISOString(),
  };

  store.mensagens.unshift(nova);
  persistStore();
  return nova;
}

export function listarMensagensContato(): MensagemContato[] {
  return getStore().mensagens;
}

export function marcarMensagemLida(id: number): MensagemContato | null {
  const store = getStore();
  const msg = store.mensagens.find((m) => m.id === id);
  if (!msg) return null;
  msg.lida = true;
  persistStore();
  return msg;
}

export function atualizarConfiguracao(
  parcial: Partial<ConfiguracaoSistema>
): ConfiguracaoSistema {
  const store = getStore();
  const novoLimite =
    parcial.palestrasPorDia !== undefined
      ? Number(parcial.palestrasPorDia)
      : store.configuracao.palestrasPorDia;

  if (novoLimite < 1 || novoLimite > 10) {
    throw new BusinessRuleError(
      "VALIDACAO",
      "O limite de palestras por dia deve estar entre 1 e 10.",
      422
    );
  }

  // US-12 / CT-27: Verifica se algum dia já tem mais ocupações vigentes que o novo limite
  const agoraIso = getNow().toISOString();
  const contagemPorDia = new Map<string, number>();
  for (const r of store.reservas) {
    if (r.tipo === "CONFIRMADA" || (r.expiraEm && r.expiraEm > agoraIso)) {
      contagemPorDia.set(r.data, (contagemPorDia.get(r.data) || 0) + 1);
    }
  }

  const diasAcima: string[] = [];
  for (const [data, qtd] of contagemPorDia.entries()) {
    if (qtd > novoLimite) {
      diasAcima.push(data);
    }
  }

  if (diasAcima.length > 0) {
    throw new BusinessRuleError(
      "DIAS_ACIMA_DO_LIMITE",
      `Não é possível reduzir o limite para ${novoLimite}: os dias ${diasAcima.join(", ")} já possuem mais ocupações ativas.`,
      409,
      { diasAfetados: diasAcima }
    );
  }

  let emailAvisos = store.configuracao.emailAvisos;
  if (parcial.emailAvisos !== undefined) {
    const limpo = String(parcial.emailAvisos).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpo)) {
      throw new BusinessRuleError(
        "VALIDACAO",
        "Informe um e-mail de avisos válido (ex.: dtakeo@gmail.com).",
        422,
        { campo: "emailAvisos" }
      );
    }
    emailAvisos = limpo;
  }

  store.configuracao = {
    palestrasPorDia: novoLimite,
    diasPreReserva:
      parcial.diasPreReserva !== undefined
        ? Number(parcial.diasPreReserva)
        : store.configuracao.diasPreReserva,
    antecedenciaMinimaDias:
      parcial.antecedenciaMinimaDias !== undefined
        ? Number(parcial.antecedenciaMinimaDias)
        : store.configuracao.antecedenciaMinimaDias,
    horizonteMeses:
      parcial.horizonteMeses !== undefined
        ? Number(parcial.horizonteMeses)
        : store.configuracao.horizonteMeses,
    emailAvisos,
    whatsappNumero:
      parcial.whatsappNumero !== undefined
        ? String(parcial.whatsappNumero).trim()
        : store.configuracao.whatsappNumero,
  };
  persistStore();
  return store.configuracao;
}

/**
 * RN-17 / RF-30 / CT-28: Anonimiza dados pessoais de um contratante mantendo organização, datas, tema e status.
 */
export function anonimizarPorEmail(emailAlvo: string): number {
  const store = getStore();
  const limpo = emailAlvo.trim().toLowerCase();
  if (!limpo) {
    throw new BusinessRuleError("VALIDACAO", "Informe o e-mail para anonimização.", 422);
  }

  let afetadas = 0;
  const agoraIso = getNow().toISOString();

  for (const sol of store.solicitacoes) {
    if (sol.email.toLowerCase() === limpo) {
      sol.nomeContato = "[ANONIMIZADO LGPD]";
      sol.email = `anonimizado-${sol.id}@lgpd.local`;
      sol.telefone = null;
      sol.mensagem = null;
      sol.anonimizadoEm = agoraIso;
      afetadas++;
    }
  }

  if (afetadas > 0) {
    persistStore();
  }
  return afetadas;
}

/**
 * RN-17 / RF-30: Rotina automática de retenção LGPD (anonimiza solicitações em
 * estados finais REALIZADA, RECUSADA ou CANCELADA encerradas há mais de 24 meses).
 */
export function aplicarRetencaoLgpd24Meses(): number {
  const store = getStore();
  const agora = getNow();
  const limite24MesesMs = agora.getTime() - 24 * 30 * 24 * 60 * 60 * 1000;
  const estadosFinais = new Set<StatusSolicitacao>([
    "REALIZADA",
    "RECUSADA",
    "CANCELADA",
  ]);

  let anonimizadas = 0;
  const agoraIso = agora.toISOString();

  for (const sol of store.solicitacoes) {
    if (
      !sol.anonimizadoEm &&
      estadosFinais.has(sol.status) &&
      new Date(sol.atualizadoEm).getTime() <= limite24MesesMs
    ) {
      sol.nomeContato = "[ANONIMIZADO LGPD 24M]";
      sol.email = `retencao-${sol.id}@lgpd.local`;
      sol.telefone = null;
      sol.mensagem = null;
      sol.anonimizadoEm = agoraIso;
      anonimizadas++;
    }
  }

  if (anonimizadas > 0) {
    persistStore();
  }
  return anonimizadas;
}
