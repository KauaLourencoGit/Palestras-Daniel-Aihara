import React from "react";
import Link from "next/link";
import Image from "next/image";
import { listarArtigos, listarTemas } from "@/lib/store";
import { IMG, imagemDoArtigo, imagemDoTema } from "@/lib/images";
import Figura from "@/components/Figura";
import Ticker from "@/components/Ticker";

export const dynamic = "force-dynamic";

const PILARES_ORCAMENTO = [
  {
    num: "01",
    pt: "Qual é a renda líquida real?",
    nota: "Mapeamento exato do salário líquido, benefícios e entradas reais, sem contar limites bancários.",
  },
  {
    num: "02",
    pt: "Quanto será protegido primeiro?",
    nota: "A reserva patrimonial é separada no início do mês como prioridade, nunca do que sobra.",
  },
  {
    num: "03",
    pt: "Para onde o fluxo está indo?",
    nota: "Distinção objetiva entre custo essencial de vida, compromissos futuros e ralos invisíveis.",
  },
  {
    num: "04",
    pt: "Qual o ajuste para o próximo ciclo?",
    nota: "Fechamento mensal de 15 minutos com tomada de decisão prática e sem planilhas complexas.",
  },
];

const PUBLICOS = [
  {
    codigo: "SEGMENTO 01 · CORPORATIVO & RH",
    titulo: "Empresas, Indústrias e Semanas Internas (SIPAT)",
    texto:
      "Redução do estresse financeiro na equipe, prevenção ao superendividamento com consignado e organização do orçamento familiar para elevar foco, segurança e retenção.",
    img: IMG.danielPalcoCorporativo,
    alt: "Daniel Takeo Aihara ministrando palestra corporativa para executivos e equipes",
    destaque: true,
    isFotoReal: true,
  },
  {
    codigo: "SEGMENTO 02 · ACADÊMICO & JOVENS PROFISSIONAIS",
    titulo: "Universidades, Escolas Técnicas e Programas de Trainee",
    texto:
      "Gestão inteligente da primeira bolsa ou salário, armadilhas do crédito rotativo e o poder exponencial dos juros compostos no início da carreira.",
    img: IMG.danielPalestraAuditorio,
    alt: "Daniel Takeo Aihara em apresentação presencial em auditório",
    isFotoReal: true,
  },
  {
    codigo: "SEGMENTO 03 · ASSOCIATIVO & NEGÓCIOS",
    titulo: "Cooperativas de Crédito, CDLs e Associações Comerciais",
    texto:
      "Governança contábil de caixa, definição de pró-labore, capital de giro e separação rigorosa entre contas pessoais dos sócios e o caixa da empresa.",
    img: IMG.danielRetratoEditorial,
    alt: "Daniel Takeo Aihara — Bacharel em Ciências Contábeis e Educador Financeiro",
    isFotoReal: true,
  },
];

const DEPOIMENTOS_IMPACTO = [
  {
    organizacao: "Diretoria de Gente & Gestão — Setor de Tecnologia e Serviços",
    contexto: "Palestra na SIPAT Corporativa (180 colaboradores)",
    relato:
      "A abordagem do Daniel foge completamente de promessas irreais. Os colaboradores saíram do auditório entendendo exatamente como estancar juros de cartão e organizar o salário líquido.",
    metrica: "98% de aprovação prática",
  },
  {
    organizacao: "Câmara de Dirigentes Lojistas & Associações Empresariais",
    contexto: "Encontro Mensal de Gestores e Varejistas (110 empresários)",
    relato:
      "Clareza cirúrgica sobre separação entre conta pessoal do sócio e caixa operacional da empresa. Linguagem madura, respeitosa e respaldada pela base contábil e financeira.",
    metrica: "Aplicação imediata em caixa",
  },
  {
    organizacao: "Coordenação de Extensão Universitária — TI & Negócios",
    contexto: "Aula Magna em Semana Acadêmica (240 estudantes)",
    relato:
      "Conseguiu traduzir Selic, IPCA, FGC e planejamento do primeiro salário sem jargão econométrico. Foi a palestra com maior participação em perguntas da nossa semana acadêmica.",
    metrica: "+40 min de perguntas ao vivo",
  },
];

const RITO = [
  {
    etapa: "1. Requisição com Protocolo",
    status: "NOVA",
    texto:
      "Você preenche a ficha com data pretendida, cidade, formato e perfil do público. O sistema emite na hora o canhoto com protocolo único PAL-XXXX.",
  },
  {
    etapa: "2. Análise Técnica e Alinhamento",
    status: "EM ANÁLISE",
    texto:
      "Daniel avalia a logística de deslocamento e a adequação da ementa aos objetivos do seu RH, escola ou instituição.",
  },
  {
    etapa: "3. Proposta + Pré-Reserva de 7 Dias",
    status: "PRÉ-RESERVA",
    texto:
      "Ao enviar a proposta comercial, o sistema bloqueia provisoriamente a data na agenda por 7 dias para que sua organização delibere com segurança.",
  },
  {
    etapa: "4. Confirmação Sem Conflito",
    status: "CONFIRMADA",
    texto:
      "Com o aceite, a vaga daquele dia é travada em definitivo no banco de dados, garantindo exclusividade e preparação do material de apoio.",
  },
];

const FAQ = [
  {
    q: "Com quanta antecedência devemos solicitar uma data?",
    a: "O sistema aceita solicitações com antecedência mínima de 7 dias e horizonte de até 18 meses. Para meses de alta demanda corporativa (como campanhas de SIPAT e encerramento de ano), recomenda-se reservar entre 30 e 60 dias antes.",
  },
  {
    q: "Por que os valores não são tabelados no site?",
    a: "Cada projeto envolve variáveis distintas: formato (presencial ou transmissão online), necessidade de deslocamento, carga horária e dimensão do público. A proposta é elaborada sob medida e enviada diretamente ao solicitante.",
  },
  {
    q: "Como funciona a garantia de que não haverá conflito de agenda?",
    a: "Assim que o Daniel registra a proposta para o seu evento, o sistema cria automaticamente uma pré-reserva de 7 dias naquela data. Durante esse prazo, nenhum outro contratante pode ocupar a mesma vaga.",
  },
  {
    q: "O conteúdo pode ser adaptado à realidade salarial da nossa equipe?",
    a: "Sim. Antes de cada palestra confirmada, é realizado um alinhamento com o RH ou coordenação do evento para calibrar os exemplos práticos, faixas de renda e principais dores do público.",
  },
  {
    q: "Existe venda de produtos financeiros ou cursos durante a palestra?",
    a: "Jamais. Um dos compromissos inegociáveis de Daniel Takeo Aihara é a isenção comercial absoluta: o encontro é 100% educativo e institucional, sem indicação de corretoras, bancos ou venda de produtos.",
  },
];

export default function HomePage() {
  const temas = listarTemas(true);
  const artigos = listarArtigos(true).slice(0, 3);

  return (
    <div>
      {/* ================= HERO LIQUID GLASS (iOS 26) COM FOTOGRAFIA REAL ================= */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14 sm:pt-10 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Coluna Editorial Esquerda */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rise-in inline-flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-[11px] sm:text-xs text-ink-muted liquid-pill px-4 py-1.5">
                <span className="stamp-badge !py-0.5 !px-2.5">AGENDA 2026 · 2027</span>
                <span className="font-semibold text-pine">Daniel Takeo Aihara</span>
                <span aria-hidden="true">·</span>
                <span>Ciências Contábeis &amp; Finanças</span>
              </div>

              <h1 className="rise-in rise-in-delay-1 font-display text-[2.25rem] leading-[1.06] sm:text-5xl lg:text-[3.75rem] font-bold text-ink tracking-tight">
                Educação financeira com rigor contábil, clareza prática e zero jargão de mercado.
              </h1>

              <p className="rise-in rise-in-delay-2 text-base sm:text-lg text-ink-muted max-w-[60ch] leading-relaxed">
                Palestras estruturadas para <strong>empresas, SIPATs, universidades e cooperativas</strong> que
                buscam transformar a relação de suas equipes com orçamento mensal, crédito e construção
                de patrimônio — com isenção comercial absoluta e metodologia aplicável no mesmo dia.
              </p>

              {/* Destaques de Credibilidade em Cápsulas Liquid Glass */}
              <ul className="rise-in rise-in-delay-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs sm:text-sm text-ink font-medium">
                <li className="liquid-glass px-3.5 py-2.5 rounded-2xl flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-pine shrink-0" aria-hidden="true" />
                  100% isento de venda de produtos financeiros
                </li>
                <li className="liquid-glass px-3.5 py-2.5 rounded-2xl flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-pine shrink-0" aria-hidden="true" />
                  Base sólida em Ciências Contábeis &amp; Finanças
                </li>
                <li className="liquid-glass px-3.5 py-2.5 rounded-2xl flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-pine shrink-0" aria-hidden="true" />
                  Material prático de apoio incluso para a plateia
                </li>
                <li className="liquid-glass px-3.5 py-2.5 rounded-2xl flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-pine shrink-0" aria-hidden="true" />
                  Pré-reserva formal de agenda por protocolo
                </li>
              </ul>

              <div className="rise-in rise-in-delay-3 flex flex-col sm:flex-row gap-3.5 pt-2">
                <Link
                  href="/solicitar"
                  className="inline-flex items-center justify-center min-h-[52px] px-8 text-base font-semibold text-white bg-gradient-to-b from-pine to-pine-dark hover:brightness-110 transition-[filter] rounded-full border border-white/25 shadow-[0_12px_28px_-6px_rgba(11,79,58,0.5)]"
                >
                  Solicitar Data e Proposta
                </Link>
                <Link
                  href="/temas"
                  className="inline-flex items-center justify-center min-h-[52px] px-8 text-base font-semibold text-ink liquid-pill hover:bg-white transition-colors"
                >
                  Conhecer as {temas.length} Ementas
                </Link>
              </div>

              <dl className="grid grid-cols-3 gap-3 p-4 liquid-glass rounded-2xl">
                <div>
                  <dt className="font-mono text-[10px] sm:text-[11px] text-ink-muted uppercase">
                    Carga Horária
                  </dt>
                  <dd className="font-display text-lg sm:text-2xl font-bold text-ink tabular-nums">
                    60–90 min
                  </dd>
                </div>
                <div className="border-l border-black/10 pl-3">
                  <dt className="font-mono text-[10px] sm:text-[11px] text-ink-muted uppercase">
                    Pré-Reserva
                  </dt>
                  <dd className="font-display text-lg sm:text-2xl font-bold text-pine tabular-nums">
                    7 dias
                  </dd>
                </div>
                <div className="border-l border-black/10 pl-3">
                  <dt className="font-mono text-[10px] sm:text-[11px] text-ink-muted uppercase">
                    Retorno Médio
                  </dt>
                  <dd className="font-display text-lg sm:text-2xl font-bold text-ink tabular-nums">
                    ≤ 48 horas
                  </dd>
                </div>
              </dl>
            </div>

            {/* Coluna Fotográfica Direita: Fotos Reais do Daniel em Palestra */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                <div className="liquid-glass p-2.5 rounded-[28px] shadow-[var(--shadow-elevated)]">
                  <div
                    className="photo-frame !rounded-[22px]"
                    style={{ aspectRatio: "4/5" }}
                  >
                    <Image
                      src={IMG.danielPalestraAuditorio}
                      alt="Daniel Takeo Aihara palestrando presencialmente para plateia corporativa"
                      fill
                      priority
                      sizes="(min-width: 1024px) 42vw, 100vw"
                      className="object-cover object-[center_12%]"
                      unoptimized
                    />
                    <div className="absolute inset-x-3 bottom-3 p-4 rounded-2xl bg-black/65 sm:bg-black/55 sm:backdrop-blur-sm border border-white/20 text-white">
                      <p className="font-mono text-[10px] uppercase tracking-widest text-[#9ce2c6]">
                        Palestra Presencial &amp; Dinâmica Executiva
                      </p>
                      <p className="font-display text-base sm:text-lg font-bold leading-snug mt-0.5">
                        Daniel Takeo Aihara em apresentação para lideranças e equipes
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Flutuante Liquid Glass com Retrato de Estúdio & Credencial */}
                <div className="hidden sm:flex items-center gap-3.5 absolute -bottom-6 -left-6 liquid-glass p-3.5 rounded-2xl shadow-xl max-w-[285px]">
                  <div className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-white shadow-sm shrink-0">
                    <Image
                      src={IMG.danielRetratoBlazer}
                      alt="Retrato de Daniel Takeo Aihara"
                      fill
                      sizes="56px"
                      className="object-cover object-top"
                      unoptimized
                    />
                  </div>
                  <div>
                    <p className="font-mono text-[10px] font-bold text-pine uppercase">
                      Alinhamento Prévio
                    </p>
                    <p className="text-xs font-semibold text-ink leading-snug">
                      Cada palestra é calibrada com o RH ou coordenação antes do evento.
                    </p>
                  </div>
                </div>

                {/* Selo Hanko Liquid Glass */}
                <div className="absolute -top-4 -right-2 sm:-right-4" aria-hidden="true">
                  <span className="hanko text-[10px]">
                    <span className="text-xs font-bold">ISENÇÃO</span>
                    <span>100%</span>
                    <span>EDUCATIVA</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Ticker
        itens={[
          "Arquitetura do Orçamento 50·30·20",
          "Prevenção ao Superendividamento",
          "Saída do Rotativo e Consignado",
          "Reserva Patrimonial e FGC",
          "Tesouro Selic, IPCA+ e Renda Fixa",
          "Primeiros Salários e Carreira",
          "Governança de Caixa PF × PJ",
          "SIPAT, Convenções e Semanas Acadêmicas",
        ]}
      />

      {/* ================= SEGMENTOS E PÚBLICOS ATENDIDOS (FOTOS REAIS BEM ENQUADRADAS) ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 pb-6 border-b border-black/10">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold text-pine uppercase tracking-wider">
              Adequação por Perfil de Audiência
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink leading-tight">
              Rigor técnico adaptado à realidade de quem está na plateia
            </h2>
          </div>
          <p className="text-sm text-ink-muted max-w-md leading-relaxed">
            Uma palestra para jovens aprendizes exige exemplos e exercícios diferentes de um
            encontro para gestores lojistas ou colaboradores industriais na SIPAT.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
          {PUBLICOS.map((p) => (
            <article
              key={p.titulo}
              className={`group relative overflow-hidden rounded-[24px] border border-white/70 shadow-[var(--shadow-sheet)] bg-ink text-white ${
                p.destaque
                  ? "md:col-span-2 lg:col-span-6 lg:row-span-2 min-h-[25rem] lg:min-h-[34rem]"
                  : "lg:col-span-6 min-h-[16.5rem]"
              }`}
            >
              <div className="absolute inset-0 zoom-on-hover">
                <Image
                  src={p.img}
                  alt={p.alt}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover object-[center_18%]"
                  unoptimized
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#041610] via-[#041610]/70 to-black/15" />
              <div className="relative h-full flex flex-col justify-end p-6 sm:p-8">
                <div className="p-4 sm:p-5 rounded-2xl bg-black/55 sm:bg-black/45 sm:backdrop-blur-sm border border-white/15">
                  <span className="font-mono text-[11px] font-semibold text-[#9ce2c6] uppercase tracking-wider block mb-1">
                    {p.codigo}
                  </span>
                  <h3
                    className={`font-display font-bold leading-tight ${
                      p.destaque ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"
                    }`}
                  >
                    {p.titulo}
                  </h3>
                  <p className="mt-2 text-sm text-[#e3efe9] leading-relaxed">
                    {p.texto}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ================= CATÁLOGO DE EMENTAS — ENQUADRAMENTO 3:2 SEM CORTE ================= */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 lg:sticky lg:top-28 self-start space-y-5">
              <div className="liquid-glass p-6 sm:p-7 space-y-5">
                <div className="space-y-2">
                  <p className="font-mono text-xs font-semibold text-pine uppercase tracking-wider">
                    Catálogo Oficial de Palestras
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink leading-tight">
                    {temas.length} ementas prontas para contratação imediata
                  </h2>
                </div>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Cada tema possui carga horária, público recomendado, tópicos programáticos e
                  material entregável definidos. Clique em <strong>Solicitar Palestra</strong> para
                  abrir a ficha já com o tema vinculado.
                </p>

                <div className="p-4 rounded-2xl bg-white/60 border border-white/80 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-sm shrink-0">
                      <Image
                        src={IMG.danielRetratoEditorial}
                        alt="Daniel Takeo Aihara"
                        fill
                        sizes="48px"
                        className="object-cover object-top"
                        unoptimized
                      />
                    </div>
                    <div>
                      <p className="font-display text-sm font-bold text-ink">
                        Precisa de uma pauta sob medida?
                      </p>
                      <p className="text-xs text-ink-muted">
                        Combinamos módulos conforme a necessidade do seu evento.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/temas"
                    className="w-full inline-flex items-center justify-center min-h-[42px] px-4 text-xs font-mono font-semibold text-pine liquid-pill hover:bg-pine hover:text-white transition-colors"
                  >
                    Ver Catálogo Detalhado →
                  </Link>
                </div>
              </div>
            </div>

            <ol className="lg:col-span-8 space-y-6">
              {temas.map((tema, i) => {
                const img = imagemDoTema(tema.slug, i);
                return (
                  <li key={tema.id}>
                    <article className="group ledger-sheet p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center hover:outline-pine/30 transition-[outline-color]">
                      {/* Moldura 3:2 com diagram-contain: nunca corta o diagrama SVG da pauta nem no mobile nem no desktop */}
                      <div className="md:col-span-5 w-full">
                        <div
                          className="photo-frame diagram-contain zoom-on-hover w-full"
                          style={{ aspectRatio: "3/2" }}
                        >
                          <Image
                            src={img.src}
                            alt={img.alt}
                            fill
                            sizes="(min-width: 768px) 32vw, 100vw"
                            className="object-contain object-center p-2"
                            unoptimized
                          />
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 bg-pine/95 text-white font-mono text-[11px] font-semibold rounded-full shadow-sm">
                            {tema.codigo}
                          </span>
                        </div>
                      </div>

                      <div className="md:col-span-7 flex flex-col justify-between space-y-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-ink-muted">
                            <span className="tabular-nums font-semibold text-pine px-2.5 py-0.5 rounded-full bg-pine/10">
                              {tema.duracaoMinutos} min
                            </span>
                            <span>{tema.formatos}</span>
                          </div>
                          <h3 className="mt-2.5 font-display text-xl sm:text-2xl font-bold text-ink leading-snug">
                            <Link href={`/temas/${tema.slug}`} className="hover:text-pine">
                              {tema.titulo}
                            </Link>
                          </h3>
                          <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                            {tema.descricaoCurta}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-black/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <p className="text-xs text-ink-muted line-clamp-1">
                            <span className="font-mono uppercase font-semibold text-ink">
                              Público:{" "}
                            </span>
                            {tema.publicoAlvo}
                          </p>
                          <div className="flex gap-2 shrink-0 relative z-10">
                            <Link
                              href={`/temas/${tema.slug}`}
                              className="inline-flex items-center justify-center min-h-[40px] px-4 text-xs font-semibold text-ink liquid-pill hover:bg-white"
                            >
                              Ver Ementa
                            </Link>
                            <Link
                              href={`/solicitar?temaId=${tema.id}`}
                              className="inline-flex items-center justify-center min-h-[40px] px-4 text-xs font-semibold text-white bg-gradient-to-b from-pine to-pine-dark hover:brightness-110 rounded-full shadow-sm"
                            >
                              Solicitar Palestra
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* ================= METODOLOGIA & PILARES ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 cv-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="liquid-glass p-3 rounded-[26px]">
              <Figura
                src={IMG.danielRetratoBlazer}
                alt="Daniel Takeo Aihara — Educador Financeiro e Palestrante"
                ratio="4/5"
                numero="PERFIL EXECUTIVO"
                legenda="Daniel Takeo Aihara alia formação em Ciências Contábeis e atuação na área financeira à didática prática para diferentes perfis de público."
                sizes="(min-width: 1024px) 40vw, 100vw"
              />
            </div>
          </div>
          <div className="lg:col-span-7 order-1 lg:order-2 space-y-6">
            <p className="font-mono text-xs font-semibold text-stamp uppercase tracking-wider">
              Metodologia Aplicada em Auditório
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-ink leading-tight">
              Quatro decisões estruturais antes de qualquer planilha
            </h2>
            <p className="text-base text-ink-muted max-w-2xl leading-relaxed">
              Inspirada no método clássico japonês de balanço consciente (<em>Kakeibo</em>) e
              calibrada para os indicadores brasileiros (Selic, IPCA, FGC e regras de crédito), a
              dinâmica conduz cada participante por quatro perguntas fundamentais:
            </p>

            <ol className="ledger-sheet divide-y divide-black/10 overflow-hidden">
              {PILARES_ORCAMENTO.map((p) => (
                <li key={p.num} className="grid grid-cols-[3.25rem_1fr] items-start hover:bg-white/40 transition-colors">
                  <span className="pt-4 text-center font-mono text-xs text-stamp font-bold tabular-nums">
                    {p.num}
                  </span>
                  <div className="py-3.5 pl-3 pr-5">
                    <p className="font-display text-lg sm:text-xl font-bold text-ink">{p.pt}</p>
                    <p className="text-sm text-ink-muted">{p.nota}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/sobre"
                className="inline-flex items-center min-h-[44px] px-6 text-sm font-semibold text-white bg-gradient-to-b from-pine to-pine-dark hover:brightness-110 rounded-full shadow-md"
              >
                Conhecer a Trajetória e Metodologia Completa
              </Link>
              <Link
                href="/solicitar"
                className="inline-flex items-center min-h-[44px] text-sm font-semibold text-pine underline underline-offset-4"
              >
                Levar esta dinâmica para minha organização
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= RESULTADOS E AVALIAÇÕES DE CONTRATANTES (RF-07) ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 cv-auto">
        <div className="liquid-glass-dark p-8 sm:p-12 lg:p-14 space-y-10 text-white">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono text-xs font-semibold text-[#9ce2c6] uppercase tracking-wider">
                Impacto em Organizações &amp; Modalidades
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-white">
                Por que RHs, universidades e cooperativas escolhem este formato
              </h2>
            </div>
            <p className="font-mono text-xs text-[#c9dbd2]">
              Atendimento Presencial e Online Ao Vivo em todo o Brasil
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {DEPOIMENTOS_IMPACTO.map((dep) => (
              <article
                key={dep.organizacao}
                className="bg-white/[0.12] border border-white/20 rounded-2xl p-6 flex flex-col justify-between space-y-5 shadow-lg"
              >
                <div className="space-y-3">
                  <span className="inline-block font-mono text-[11px] font-semibold px-3 py-1 bg-white/15 text-[#9ce2c6] rounded-full">
                    {dep.metrica}
                  </span>
                  <p className="text-sm sm:text-base text-[#eef5f1] leading-relaxed italic">
                    &ldquo;{dep.relato}&rdquo;
                  </p>
                </div>
                <div className="pt-4 border-t border-white/15">
                  <p className="font-display text-sm font-bold text-white">{dep.organizacao}</p>
                  <p className="font-mono text-[11px] text-[#b4d2c4] mt-0.5">{dep.contexto}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ================= RITO DE CONTRATAÇÃO AUDITÁVEL ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 cv-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold text-pine uppercase tracking-wider">
              Governança de Agenda &amp; Contratação
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink leading-tight">
              Do pedido à data reservada, com protocolo e sem conflito de agenda
            </h2>
          </div>
          <Link
            href="/solicitar"
            className="inline-flex items-center justify-center min-h-[48px] px-6 text-sm font-semibold text-white bg-gradient-to-b from-pine to-pine-dark hover:brightness-110 rounded-full shadow-md self-start md:self-auto"
          >
            Iniciar Solicitação Agora
          </Link>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {RITO.map((r, i) => (
            <li
              key={r.etapa}
              className="ledger-sheet p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="w-9 h-9 flex items-center justify-center bg-gradient-to-b from-pine to-pine-dark text-white font-mono text-xs font-bold rounded-full tabular-nums shadow-sm">
                    0{i + 1}
                  </span>
                  <span className="font-mono text-[10px] font-semibold px-2.5 py-1 liquid-pill text-pine">
                    STATUS: {r.status}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-ink">{r.etapa}</h3>
                <p className="text-sm text-ink-muted leading-relaxed">{r.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ================= ARTIGOS E PUBLICAÇÕES ================= */}
      <section className="py-12 sm:py-16 cv-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold text-pine uppercase tracking-wider">
                Caderno de Educação Financeira (Acesso Aberto)
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink">
                Artigos e Guias Práticos por Daniel Aihara
              </h2>
            </div>
            <Link
              href="/conteudos"
              className="inline-flex items-center min-h-[44px] font-mono text-xs font-semibold text-pine underline underline-offset-4"
            >
              Explorar Todos os Artigos →
            </Link>
          </div>

          {artigos.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {artigos.map((artigo, i) => {
                const img = imagemDoArtigo(artigo.slug, i);
                return (
                  <article
                    key={artigo.slug}
                    className="group ledger-sheet p-4 flex flex-col justify-between hover:outline-pine/30 transition-[outline-color]"
                  >
                    <div>
                      <div
                        className="photo-frame diagram-contain zoom-on-hover"
                        style={{ aspectRatio: "3/2" }}
                      >
                        <Image
                          src={img.src}
                          alt={img.alt}
                          fill
                          sizes="(min-width: 1024px) 33vw, 100vw"
                          className="object-contain object-center p-2"
                          unoptimized
                        />
                      </div>
                      <div className="pt-4 px-1 space-y-2.5">
                        <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                          {artigo.data} · Leitura: {artigo.tempoLeitura}
                        </p>
                        <h3 className="font-display text-xl font-bold text-ink leading-snug group-hover:text-pine">
                          <Link href={`/conteudos/${artigo.slug}`}>{artigo.titulo}</Link>
                        </h3>
                        <p className="text-sm text-ink-muted leading-relaxed line-clamp-3">
                          {artigo.resumo}
                        </p>
                      </div>
                    </div>
                    <div className="px-1 pt-4 mt-4 flex items-center justify-between border-t border-black/10">
                      <div className="flex flex-wrap gap-1.5">
                        {artigo.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-pine/10 text-pine"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <Link
                        href={`/conteudos/${artigo.slug}`}
                        className="font-mono text-xs font-semibold text-pine group-hover:underline"
                      >
                        Ler →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ================= DÚVIDAS FREQUENTES (FAQ) ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 cv-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-3">
            <p className="font-mono text-xs font-semibold text-pine uppercase tracking-wider">
              Perguntas Frequentes de Contratantes
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink leading-tight">
              Tudo o que você precisa saber antes de solicitar
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              Caso sua organização possua exigências específicas de compliance ou cadastro de
              fornecedor,{" "}
              <Link
                href="/contato"
                className="text-pine font-semibold underline underline-offset-4"
              >
                entre em contato diretamente
              </Link>
              .
            </p>
          </div>
          <div className="lg:col-span-8 ledger-sheet p-4 sm:p-6 divide-y divide-black/10">
            {FAQ.map((f) => (
              <details key={f.q} className="faq-item group">
                <summary className="flex items-center justify-between gap-4 min-h-[60px] py-4 px-2 font-display text-lg sm:text-xl font-bold text-ink hover:text-pine">
                  {f.q}
                  <span
                    aria-hidden="true"
                    className="faq-sign shrink-0 w-8 h-8 flex items-center justify-center liquid-pill font-mono text-lg text-pine"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-5 px-2 pr-10 text-sm sm:text-base text-ink-muted leading-relaxed">
                  {f.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
