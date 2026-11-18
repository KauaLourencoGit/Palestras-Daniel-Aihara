/**
 * Mapa central de fotografias reais do cliente Daniel Takeo Aihara e ilustrações editoriais (em /public/images).
 */
export const IMG = {
  // Fotografias reais do cliente Daniel Takeo Aihara
  danielPalestraAuditorio: "/images/daniel-palestra-auditorio.webp",
  danielPalcoCorporativo: "/images/daniel-palco-corporativo.webp",
  danielRetratoBlazer: "/images/daniel-retrato-blazer.webp",
  danielRetratoEditorial: "/images/daniel-retrato-editorial.webp",
  danielRetratoExecutivo: "/images/daniel-retrato-executivo.webp",

  // Ilustrações e gravuras editoriais temáticas
  heroAuditorio: "/images/daniel-palestra-auditorio.webp",
  retratoPalco: "/images/daniel-palco-corporativo.webp",
  kakeiboCaderno: "/images/kakeibo-caderno.svg",
  temaOrcamento: "/images/tema-orcamento.svg",
  temaInvestimentos: "/images/tema-investimentos.svg",
  temaUniversitarios: "/images/tema-universitarios.svg",
  temaEmpresas: "/images/tema-empresas.svg",
  formatoPresencial: "/images/daniel-palco-corporativo.webp",
  formatoOnline: "/images/formato-online.svg",
  artigoOrganizar: "/images/artigo-organizar.svg",
  artigoCartao: "/images/artigo-cartao.svg",
  artigoReserva: "/images/artigo-reserva.svg",
} as const;

const IMAGEM_POR_TEMA: Record<string, { src: string; alt: string }> = {
  "financas-pessoais-e-metodo-kakeibo": {
    src: IMG.temaOrcamento,
    alt: "Ilustração editorial de mesa de planejamento orçamentário familiar com caderno de balanço mensal, calculadora e divisão 50-30-20",
  },
  "investimentos-sem-especulacao-renda-fixa-e-variavel": {
    src: IMG.temaInvestimentos,
    alt: "Ilustração editorial de colunas crescentes de patrimônio, curva de juros reais e proteção do FGC",
  },
  "inicio-de-carreira-e-primeiros-salarios": {
    src: IMG.temaUniversitarios,
    alt: "Ilustração editorial de auditório universitário e curva exponencial do fator tempo nos investimentos",
  },
  "planejamento-orcamentario-e-caixa-empresarial": {
    src: IMG.temaEmpresas,
    alt: "Ilustração editorial de governança de caixa empresarial e separação entre conta dos sócios e caixa da empresa",
  },
};

export function imagemDoTema(slug: string, indice = 0): { src: string; alt: string } {
  if (IMAGEM_POR_TEMA[slug]) return IMAGEM_POR_TEMA[slug];
  const reserva = [
    IMG.temaOrcamento,
    IMG.temaInvestimentos,
    IMG.temaUniversitarios,
    IMG.temaEmpresas,
  ];
  return { src: reserva[indice % reserva.length], alt: "Ilustração do tema da palestra" };
}

const IMAGEM_POR_ARTIGO: Record<string, { src: string; alt: string }> = {
  "como-organizar-suas-financas-pessoais-do-zero": {
    src: IMG.artigoOrganizar,
    alt: "Ilustração de caderno de diagnóstico financeiro de 30 dias com divisão 50-30-20",
  },
  "principais-erros-ao-usar-o-cartao-de-credito": {
    src: IMG.artigoCartao,
    alt: "Ilustração sobre uso consciente do cartão de crédito e prevenção aos juros rotativos",
  },
  "reserva-de-emergencia-onde-investir": {
    src: IMG.artigoReserva,
    alt: "Ilustração de guarda-chuva patrimonial protegendo a reserva de emergência com liquidez diária",
  },
};

export function imagemDoArtigo(slug: string, indice = 0): { src: string; alt: string } {
  if (IMAGEM_POR_ARTIGO[slug]) return IMAGEM_POR_ARTIGO[slug];
  const reserva = [
    IMG.artigoOrganizar,
    IMG.artigoReserva,
    IMG.artigoCartao,
    IMG.kakeiboCaderno,
  ];
  return { src: reserva[indice % reserva.length], alt: "Ilustração do artigo" };
}
