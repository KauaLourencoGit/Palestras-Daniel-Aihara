-- ============================================================================
-- SEED INICIAL DE HOMOLOGAÇÃO / PRODUÇÃO — DANIEL TAKEO AIHARA
-- Execute este script no SQL Editor do Supabase APÓS rodar 0001_initial_schema_and_rls.sql
-- ============================================================================

INSERT INTO public.configuracao_sistema (
  id,
  palestras_por_dia,
  dias_pre_reserva,
  antecedencia_minima_dias,
  horizonte_meses,
  email_avisos,
  whatsapp_numero
) VALUES (
  1, 1, 7, 7, 18, 'contato@danielaihara.com.br', '5534999990000'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.temas_palestra (
  slug,
  codigo,
  titulo,
  subtitulo,
  descricao_curta,
  descricao_completa,
  publico_alvo,
  duracao_minutos,
  formatos,
  topicos_programaticos,
  entregaveis,
  ordem,
  ativo
) VALUES
(
  'financas-pessoais-e-metodo-kakeibo',
  'PAUTA 01',
  'Arquitetura do Orçamento Pessoal e Planejamento Mensal',
  'Diagnóstico de vazamentos financeiros, renegociação estruturada e formação de reserva patrimonial',
  'Abordagem prática de controle mensal em 4 pilares e regra 50-30-20 adaptada à realidade salarial brasileira.',
  'Nesta palestra de aplicação imediata, Daniel Takeo Aihara conduz os participantes por um diagnóstico claro do fluxo mensal de renda. Sem jargões econométricos e sem fórmulas irreais, o encontro demonstra como mapear despesas invisíveis, estancar juros compostos de crédito rotativo e criar um sistema de alocação mensal que protege a tranquilidade familiar.',
  'Colaboradores em SIPAT, programas de bem-estar corporativo (RH), servidores públicos e convenções internas',
  90,
  'Presencial e Online',
  '["Auditoria de 30 dias: separando custo de sobrevivência, estilo de vida e ralos invisíveis", "Estrutura 50-30-20 calibrada para faixas salariais reais no Brasil", "Protocolo de estancamento de dívidas bancárias (rotativo, consignado e financiamentos)", "Construção do colchão de liquidez diária sem cair em armadilhas comerciais"]'::jsonb,
  '["Folha de balanço mensal dos 4 pilares orçamentários (PDF imprimível)", "Sessão de perguntas e respostas ao vivo de 20 minutos"]'::jsonb,
  1,
  TRUE
),
(
  'investimentos-sem-especulacao-renda-fixa-e-variavel',
  'PAUTA 02',
  'Decisões de Investimento: Renda Fixa, Inflação e Patrimônio',
  'Como proteger o poder de compra e construir carteira sólida longe de promessas especulativas',
  'Leitura crítica de taxas (Selic, IPCA, CDI), títulos públicos, proteção do FGC e introdução responsável à renda variável.',
  'Projetada para equipes e profissionais que já poupam ou desejam sair da caderneta de poupança com critério técnico. Daniel explica o mecanismo real da taxa básica de juros, a diferença entre rentabilidade nominal e ganho real acima da inflação, e como avaliar liquidez, risco de crédito e horizonte temporal antes de assinar qualquer aplicação.',
  'Equipes corporativas, lideranças, associações profissionais e pós-graduações',
  75,
  'Presencial e Online',
  '["Anatomia dos indexadores brasileiros: Taxa Selic, CDI e IPCA no poder de compra", "Tesouro Direto (Selic, IPCA+ e Prefixado) vs. emissões bancárias (CDB, LCI, LCA)", "Limites e regras reais do FGC (Fundo Garantidor de Créditos)", "Critérios objetivos para ingressar em Fundos Imobiliários e Ações de valor"]'::jsonb,
  '["Guia comparativo de indexadores e tributação regressiva de IR", "Alinhamento prévio com o RH ou coordenação do evento"]'::jsonb,
  2,
  TRUE
),
(
  'inicio-de-carreira-e-primeiros-salarios',
  'PAUTA 03',
  'Primeiros Salários, Crédito e Autonomia para Universitários',
  'Prevenção ao endividamento precoce e uso estratégico do fator tempo no início da vida profissional',
  'Linguagem direta para estagiários, trainees e universitários sobre limite de cartão, compras parceladas e reserva inicial.',
  'O ingresso no mercado de trabalho costuma vir acompanhado de oferta agressiva de crédito bancário e pressão de consumo. Nesta palestra voltada a universidades, programas de trainee e jovens aprendizes, Daniel desmonta as ilusões de limite disponível e demonstra matematicamente o impacto de começar a acumular patrimônio aos 20 anos.',
  'Universidades, semanas acadêmicas, programas de estágio/trainee e ensino médio técnico',
  60,
  'Presencial e Online',
  '["Por que o limite do cartão de crédito não faz parte da sua renda líquida", "O custo oculto do parcelamento sucessivo de itens de consumo rápido", "Matemática dos juros compostos: tempo de aporte vs. tamanho do aporte", "Planejamento financeiro para transição de estágio para efetivação"]'::jsonb,
  '["Roteiro prático de organização do primeiro contracheque", "Estudo de casos reais do cotidiano universitário"]'::jsonb,
  3,
  TRUE
),
(
  'planejamento-orcamentario-e-caixa-empresarial',
  'PAUTA 04',
  'Disciplina de Caixa e Separação Patrimonial para Negócios',
  'Previsibilidade operacional, capital de giro e fronteira clara entre conta dos sócios e caixa da empresa',
  'Diretrizes práticas para pequenos e médios empresários organizarem pró-labore, margem de contribuição e fôlego de caixa.',
  'A confusão patrimonial entre pessoa física e pessoa jurídica é a principal causa de asfixia financeira em empresas brasileiras. Daniel apresenta um protocolo enxuto de governança de caixa para gestores, definindo pró-labore fixo, ciclo operacional, ponto de equilíbrio e formação de fundo de reserva corporativo.',
  'Associações comerciais (ACI/CDL), encontros de empreendedores, gestores e diretores',
  90,
  'Presencial e Online',
  '["O princípio da entidade: definindo pró-labore e distribuição de lucros sem sangrar o caixa", "Diferença entre faturamento contábil, lucro econômico e geração livre de caixa", "Cálculo de capital de giro e descasamento entre prazos de recebimento e pagamento", "Reserva de contingência operacional para períodos de retração"]'::jsonb,
  '["Matriz de diagnóstico de separação PF/PJ", "Debate executivo com estudos de caso do setor"]'::jsonb,
  4,
  TRUE
)
ON CONFLICT (slug) DO NOTHING;
