-- ============================================================================
-- MIGRAÇÃO OFICIAL SUPABASE (PostgreSQL 15+) — DANIEL TAKEO AIHARA
-- Site Institucional e Módulo de Gestão de Solicitações de Palestras
-- Especificação v1.0 (RN-01 a RN-20, D-04, RNF-01 a RNF-09)
-- ============================================================================

-- 1. TABELAS DE DOMÍNIO E PERSISTÊNCIA
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.configuracao_sistema (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  palestras_por_dia SMALLINT NOT NULL DEFAULT 1 CHECK (palestras_por_dia BETWEEN 1 AND 10),
  dias_pre_reserva SMALLINT NOT NULL DEFAULT 7 CHECK (dias_pre_reserva BETWEEN 1 AND 30),
  antecedencia_minima_dias SMALLINT NOT NULL DEFAULT 7 CHECK (antecedencia_minima_dias BETWEEN 1 AND 90),
  horizonte_meses SMALLINT NOT NULL DEFAULT 18 CHECK (horizonte_meses BETWEEN 1 AND 36),
  email_avisos TEXT NOT NULL DEFAULT 'contato@danielaihara.com.br',
  whatsapp_numero TEXT NOT NULL DEFAULT '5534999990000',
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.usuarios_admin (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.temas_palestra (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  codigo TEXT NOT NULL,
  titulo TEXT NOT NULL CHECK (char_length(titulo) BETWEEN 3 AND 100),
  subtitulo TEXT NOT NULL DEFAULT '',
  descricao_curta TEXT NOT NULL,
  descricao_completa TEXT NOT NULL,
  publico_alvo TEXT NOT NULL,
  duracao_minutos SMALLINT NOT NULL CHECK (duracao_minutos BETWEEN 15 AND 480),
  formatos TEXT NOT NULL DEFAULT 'Presencial e Online',
  topicos_programaticos JSONB NOT NULL DEFAULT '[]'::jsonb,
  entregaveis JSONB NOT NULL DEFAULT '[]'::jsonb,
  ordem SMALLINT NOT NULL DEFAULT 1,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.artigos_conteudo (
  slug TEXT PRIMARY KEY,
  titulo TEXT NOT NULL CHECK (char_length(titulo) >= 5),
  resumo TEXT NOT NULL,
  data_br TEXT NOT NULL,
  data_iso DATE NOT NULL DEFAULT CURRENT_DATE,
  autor TEXT NOT NULL DEFAULT 'Daniel Takeo Aihara',
  tempo_leitura TEXT NOT NULL DEFAULT '5 min',
  tags JSONB NOT NULL DEFAULT '["Educação Financeira"]'::jsonb,
  publicado BOOLEAN NOT NULL DEFAULT FALSE,
  conteudo_markdown TEXT NOT NULL,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.solicitacoes (
  id BIGSERIAL PRIMARY KEY,
  protocolo VARCHAR(12) NOT NULL UNIQUE,
  organizacao VARCHAR(120) NOT NULL CHECK (char_length(organizacao) BETWEEN 2 AND 120),
  nome_contato VARCHAR(100) NOT NULL CHECK (char_length(nome_contato) BETWEEN 2 AND 100),
  email TEXT NOT NULL,
  telefone TEXT,
  data_desejada DATE NOT NULL,
  data_alternativa DATE,
  cidade TEXT NOT NULL,
  estado CHAR(2) NOT NULL,
  formato TEXT NOT NULL CHECK (formato IN ('PRESENCIAL', 'ONLINE', 'HIBRIDO')),
  perfil_publico VARCHAR(200) NOT NULL,
  publico_estimado INTEGER CHECK (publico_estimado IS NULL OR (publico_estimado BETWEEN 1 AND 100000)),
  tema_id BIGINT REFERENCES public.temas_palestra(id) ON DELETE SET NULL,
  tema_titulo TEXT NOT NULL, -- Cópia imutável no momento do pedido (RN-18)
  mensagem VARCHAR(2000),
  status TEXT NOT NULL DEFAULT 'NOVA' CHECK (
    status IN ('NOVA', 'EM_ANALISE', 'PROPOSTA_ENVIADA', 'CONFIRMADA', 'REALIZADA', 'RECUSADA', 'CANCELADA')
  ),
  versao INTEGER NOT NULL DEFAULT 1, -- Controle de concorrência otimista (RN-13)
  proposta JSONB, -- { dataEvento, horario, valorCentavos (RN-14), observacao, enviadaEm, preReservaAte }
  consentimento BOOLEAN NOT NULL DEFAULT TRUE CHECK (consentimento = TRUE),
  consentimento_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  anonimizado_em TIMESTAMPTZ,
  aviso_email_enviado BOOLEAN NOT NULL DEFAULT TRUE,
  ip_hash TEXT, -- Hash SHA-256 truncado do IP para anti-abuso sem reter PII bruta (LGPD)
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabela de trava explícita por dia para serializar propostas/confirmações simultâneas (Seção 10.2)
CREATE TABLE IF NOT EXISTS public.agenda_dia (
  data DATE PRIMARY KEY,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabela de ocupação da agenda com restrição única (data, slot) no banco (D-04 / RNF-01)
CREATE TABLE IF NOT EXISTS public.reserva_data (
  solicitacao_id BIGINT PRIMARY KEY REFERENCES public.solicitacoes(id) ON DELETE CASCADE,
  protocolo VARCHAR(12) NOT NULL,
  organizacao VARCHAR(120) NOT NULL,
  data DATE NOT NULL,
  slot SMALLINT NOT NULL CHECK (slot >= 1),
  tipo TEXT NOT NULL CHECK (tipo IN ('PRE_RESERVA', 'CONFIRMADA')),
  expira_em TIMESTAMPTZ,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (data, slot)
);

CREATE TABLE IF NOT EXISTS public.bloqueio_data (
  id BIGSERIAL PRIMARY KEY,
  data DATE NOT NULL UNIQUE,
  motivo VARCHAR(120) NOT NULL CHECK (char_length(motivo) BETWEEN 3 AND 120),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Razão de auditoria imutável (RN-12 / RNF-02)
CREATE TABLE IF NOT EXISTS public.evento_solicitacao (
  id BIGSERIAL PRIMARY KEY,
  solicitacao_id BIGINT NOT NULL REFERENCES public.solicitacoes(id) ON DELETE CASCADE,
  status_anterior TEXT,
  status_novo TEXT NOT NULL,
  acao TEXT NOT NULL,
  motivo VARCHAR(300),
  autor TEXT NOT NULL CHECK (autor IN ('SOLICITANTE', 'DANIEL', 'SISTEMA')),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mensagens_contato (
  id BIGSERIAL PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email TEXT NOT NULL,
  assunto VARCHAR(160) NOT NULL DEFAULT 'Dúvida geral',
  mensagem VARCHAR(2000) NOT NULL,
  lida BOOLEAN NOT NULL DEFAULT FALSE,
  ip_hash TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabela leve de rate-limiting e proteção contra força bruta compartilhada entre instâncias Serverless
CREATE TABLE IF NOT EXISTS public.seguranca_rate_limit (
  id BIGSERIAL PRIMARY KEY,
  chave TEXT NOT NULL,
  escopo TEXT NOT NULL CHECK (escopo IN ('IP_PUBLICO', 'LOGIN_FALHA')),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. ÍNDICES DE DESEMPENHO (RNF-04: listagem <= 1s com 1.000+ registros)
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_solicitacoes_status_criado ON public.solicitacoes(status, criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_email_data ON public.solicitacoes(lower(email), data_desejada);
CREATE INDEX IF NOT EXISTS idx_reserva_data_dia ON public.reserva_data(data);
CREATE INDEX IF NOT EXISTS idx_evento_solicitacao_id ON public.evento_solicitacao(solicitacao_id, criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_rate_limit_chave_escopo ON public.seguranca_rate_limit(chave, escopo, criado_em DESC);

-- 3. PROTEÇÃO DE IMUTABILIDADE DO HISTÓRICO (RN-12: Eventos não são editados nem apagados)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.impedir_mutacao_historico()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'RN-12: Registros de auditoria em evento_solicitacao são estritamente imutáveis.';
END;
$$;

DROP TRIGGER IF EXISTS trg_evento_solicitacao_imutavel ON public.evento_solicitacao;
CREATE TRIGGER trg_evento_solicitacao_imutavel
BEFORE UPDATE OR DELETE ON public.evento_solicitacao
FOR EACH ROW EXECUTE FUNCTION public.impedir_mutacao_historico();

-- 4. TRANSAÇÃO ATÔMICA DE RESERVA E CONFIRMAÇÃO DE DATA (Seção 10.1 e 10.2 / D-04)
-- ============================================================================
-- Garante sob SELECT ... FOR UPDATE na linha de agenda_dia que duas confirmações
-- simultâneas para a mesma data nunca ultrapassem palestras_por_dia (CT-08).
CREATE OR REPLACE FUNCTION public.alocar_vaga_agenda_atomica(
  p_solicitacao_id BIGINT,
  p_protocolo VARCHAR,
  p_organizacao VARCHAR,
  p_data DATE,
  p_tipo TEXT,
  p_expira_em TIMESTAMPTZ,
  p_limite_diario SMALLINT
)
RETURNS SMALLINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bloqueio_motivo TEXT;
  v_ocupadas_count SMALLINT;
  v_slot SMALLINT := 1;
BEGIN
  -- 1. Garante a existência da linha do dia e adquire lock exclusivo transacional
  INSERT INTO public.agenda_dia (data, atualizado_em)
  VALUES (p_data, NOW())
  ON CONFLICT (data) DO UPDATE SET atualizado_em = NOW();

  PERFORM 1 FROM public.agenda_dia WHERE data = p_data FOR UPDATE;

  -- 2. Verifica se o dia está bloqueado manualmente (RN-08)
  SELECT motivo INTO v_bloqueio_motivo
  FROM public.bloqueio_data
  WHERE data = p_data;

  IF v_bloqueio_motivo IS NOT NULL THEN
    RAISE EXCEPTION 'DATA_BLOQUEADA:%', v_bloqueio_motivo USING ERRCODE = 'P0001';
  END IF;

  -- 3. Remove pré-reservas vencidas naquela data antes de calcular ocupação (Seção 10.1)
  DELETE FROM public.reserva_data
  WHERE data = p_data
    AND tipo = 'PRE_RESERVA'
    AND expira_em IS NOT NULL
    AND expira_em <= NOW()
    AND solicitacao_id <> p_solicitacao_id;

  -- 4. Conta ocupações vigentes de outras solicitações (RN-04)
  SELECT COUNT(*)::SMALLINT INTO v_ocupadas_count
  FROM public.reserva_data
  WHERE data = p_data
    AND solicitacao_id <> p_solicitacao_id
    AND (tipo = 'CONFIRMADA' OR (expira_em IS NOT NULL AND expira_em > NOW()));

  IF v_ocupadas_count >= p_limite_diario THEN
    RAISE EXCEPTION 'CONFLITO_DE_DATA' USING ERRCODE = 'P0002';
  END IF;

  -- 5. Encontra o menor slot livre entre 1..p_limite_diario
  WHILE v_slot <= p_limite_diario LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.reserva_data
      WHERE data = p_data
        AND slot = v_slot
        AND solicitacao_id <> p_solicitacao_id
    ) THEN
      EXIT;
    END IF;
    v_slot := v_slot + 1;
  END LOOP;

  IF v_slot > p_limite_diario THEN
    RAISE EXCEPTION 'CONFLITO_DE_DATA' USING ERRCODE = 'P0002';
  END IF;

  -- 6. Remove eventual reserva anterior desta mesma solicitação e grava a nova vaga
  DELETE FROM public.reserva_data WHERE solicitacao_id = p_solicitacao_id;

  INSERT INTO public.reserva_data (
    solicitacao_id, protocolo, organizacao, data, slot, tipo, expira_em
  ) VALUES (
    p_solicitacao_id, p_protocolo, p_organizacao, p_data, v_slot, p_tipo, p_expira_em
  );

  RETURN v_slot;
END;
$$;

-- 5. SEGURANÇA EM PRODUÇÃO: ROW LEVEL SECURITY (RLS) ESTRITO
-- ============================================================================
-- Regra de Ouro (Seção 4.3 / RN-15):
-- Nenhuma tabela de solicitações, agenda, usuários ou configurações pode ser lida
-- diretamente pela chave pública (anon). Todo acesso ocorre via Server-Side Route
-- Handlers do Next.js usando credencial de servidor isolada (server-only).

ALTER TABLE public.configuracao_sistema ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usuarios_admin ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.temas_palestra ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artigos_conteudo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solicitacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agenda_dia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reserva_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bloqueio_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evento_solicitacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mensagens_contato ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seguranca_rate_limit ENABLE ROW LEVEL SECURITY;

-- Políticas de leitura pública restritas APENAS ao catálogo ativo e artigos publicados
DROP POLICY IF EXISTS "temas_ativos_leitura_publica" ON public.temas_palestra;
CREATE POLICY "temas_ativos_leitura_publica"
  ON public.temas_palestra
  FOR SELECT
  TO anon, authenticated
  USING (ativo = TRUE);

DROP POLICY IF EXISTS "artigos_publicados_leitura_publica" ON public.artigos_conteudo;
CREATE POLICY "artigos_publicados_leitura_publica"
  ON public.artigos_conteudo
  FOR SELECT
  TO anon, authenticated
  USING (publicado = TRUE);

-- Revoga qualquer privilégio de escrita ou leitura anônima nas tabelas sensíveis
REVOKE ALL ON public.usuarios_admin FROM anon, authenticated;
REVOKE ALL ON public.solicitacoes FROM anon, authenticated;
REVOKE ALL ON public.reserva_data FROM anon, authenticated;
REVOKE ALL ON public.bloqueio_data FROM anon, authenticated;
REVOKE ALL ON public.evento_solicitacao FROM anon, authenticated;
REVOKE ALL ON public.mensagens_contato FROM anon, authenticated;
REVOKE ALL ON public.configuracao_sistema FROM anon, authenticated;
REVOKE ALL ON public.seguranca_rate_limit FROM anon, authenticated;
