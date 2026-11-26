# Plataforma Institucional & Gestão de Palestras — Daniel Takeo Aihara

> **Projeto de Extensão & Engenharia de Software — UNITRI**  
> **Cliente:** Daniel Takeo Aihara (Educação Financeira & Palestras)  
> **Equipe de Produto:** Grupo 4 (Arthur Rodrigues Monteiro, Dyego Adriano Moura Alcântara, Guilherme Aoyagui Ide, Guilherme Ferreira de Freitas, Maria Fernanda Micheline Pereira e Platão Leonel de Souza Júnior)  
> **Orientação e Revisão:** Prof. Milton Miranda Neto  

---

## 📌 Visão Geral do Sistema

Esta aplicação web unifica a presença institucional de **Daniel Takeo Aihara** e o **Módulo de Gestão de Solicitações, Propostas com Pré-Reserva e Agenda Sem Conflito**, desenvolvida em **Next.js 15 (App Router + TypeScript)** para deploy na **Vercel** e persistência relacional no **Supabase (PostgreSQL)**.

### Principais Módulos
1. **Presença Executiva e Catálogo Público (`RF-01` a `RF-08`):**
   - Apresentação institucional com fotografias reais de palco e metodologia de balanço consciente (*Kakeibo* + indicadores brasileiros).
   - Catálogo de ementas ativas (`RF-03`, `RF-04`) com carga horária, público indicado, **exportação de Mídia Kit / Ementa em PDF de 1 página (`@media print`)** e vínculo direto com a ficha de solicitação.
   - Caderno de artigos educativos em Markdown (`RF-05`, `RN-19`).
   - Ficha estruturada de solicitação (`RF-09` a `RF-11`) com validação no cliente e no servidor, anti-spam (*honeypot* + *rate limit* por IP + suporte a *Cloudflare Turnstile*), detecção de duplicidade em 24h e emissão do **Canhoto Oficial de Protocolo (`PAL-XXXX`)** imprimível em PDF.

2. **Mesa Operacional Restrita (`RF-14` a `RF-32`):**
   - **Funil de Solicitações (`RF-15` a `RF-19`):** Contadores por etapa, busca textual, controle de concorrência otimista por versão (`RN-13`) e máquina de estados canônica em tabela única (`NOVA` ➔ `EM_ANALISE` ➔ `PROPOSTA_ENVIADA` ➔ `CONFIRMADA` ➔ `REALIZADA`, além de `RECUSADA` e `CANCELADA` com justificativa obrigatória `RN-09`).
   - **Proposta Comercial & Pré-Reserva Automática (`RF-18`, `RN-05`, `RN-07`):** Ao registrar proposta, o sistema pré-reserva a data por 7 dias e devolve propostas vencidas para `EM_ANALISE`.
   - **Agenda Mensal Sem Conflito (`RF-22` a `RF-25`, `RN-04`, `RN-06`, `RN-08`, `D-04`):** Trava transacional por dia (`SELECT ... FOR UPDATE`) e restrição única `UNIQUE (data, slot)`, impedindo confirmações simultâneas conflitantes e permitindo bloqueios de dias inteiros.
   - **Razão de Auditoria Imutável (`RN-12`, `RNF-02`):** Linha do tempo cronológica preservando autor (`SOLICITANTE`, `DANIEL`, `SISTEMA`), datas, transições e motivos, protegida por trigger de imutabilidade no banco.
   - **Catálogo, Editor Markdown & LGPD (`RF-27` a `RF-30`):** Ativação/desativação de temas, publicação de artigos/rascunhos, configuração de limites diários e anonimização LGPD por e-mail e por rotina de 24 meses (`RN-17`).

---

## 🔒 Arquitetura de Segurança em Produção (Vercel + Supabase)

- **Isolamento Estrito de Segredos (`server-only`):** Os módulos `src/lib/supabase-server.ts` e `src/lib/notifications.ts` utilizam a diretiva `import "server-only"`. As chaves `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `CRON_SECRET` e `AUTH_SECRET` jamais recebem o prefixo `NEXT_PUBLIC_`, garantindo que nunca sejam incluídas no bundle JavaScript do navegador.
- **Row Level Security (RLS) no Supabase:** Todas as tabelas possuem RLS habilitado na migração `supabase/migrations/0001_initial_schema_and_rls.sql`. A role pública `anon` tem acesso revogado (`REVOKE ALL`) em solicitações, agenda, bloqueios, histórico, usuários e configurações.
- **Autenticação & Proteção CSRF (`RNF-05` a `RNF-07`):** Senhas derivadas com `scrypt` + salt aleatório e comparadas com `crypto.timingSafeEqual`. Sessão via cookie `HttpOnly`, `Secure`, `SameSite=Lax` assinado com `HMAC-SHA256` (expiração de 2h), bloqueio após 5 tentativas inválidas em 15 minutos e verificação de cabeçalho `Origin`/`Host` contra ataques CSRF.
- **Cabeçalhos HTTP de Segurança:** Configurados nativamente em `next.config.mjs` (`Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` e `Cache-Control: no-store` nas rotas restritas).

---

## ⚡ Otimização para o Plano Gratuito (Vercel Hobby & Supabase Free)

- **Zero Dependências Pesadas ou Conexões Ociosas:** Integração enxuta via HTTP/REST nativo sem conexões WebSocket ociosas de Realtime.
- **Vercel Cron Job Diário (`vercel.json` ➔ `/api/cron/manutencao`):** Compatível com o limite gratuito do plano Hobby (1 execução diária às `06:00 UTC`), executa três tarefas em uma única chamada autenticada por `CRON_SECRET`:
  1. Expira pré-reservas vencidas (`RN-07` / `RF-25`);
  2. Anonimiza solicitações finalizadas há mais de 24 meses (`RN-17` / `RF-30`);
  3. Faz *keep-alive* no Supabase para impedir a pausa automática de projetos gratuitos por inatividade de 7 dias.
- **Notificações de E-mail via Resend HTTP API (`RF-12` / `RNF-10`):** Envio assíncrono fora da transação do banco (até 3.000 e-mails/mês grátis), garantindo que eventual falha de rede externa nunca impeça o registro de uma solicitação.

---

## 🏁 Como Executar Localmente

### Pré-requisitos
- **Node.js 18.18+** (recomendado Node.js 20 LTS) e **npm 9+**

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
Copie o template seguro `.env.example` para `.env.local` e preencha os valores do seu ambiente local:
```bash
cp .env.example .env.local
```
> Em ambiente local sem credenciais do Supabase configuradas, o sistema opera automaticamente com persistência em arquivo JSON local (`data/palestras-store.json`) e seed inicial pronto para testes.

### 3. Iniciar o servidor de desenvolvimento
```bash
npm run dev
```
Acesse: **[http://localhost:3000](http://localhost:3000)**  
Painel administrativo (acesso restrito): **[http://localhost:3000/admin/login](http://localhost:3000/admin/login)**

### 4. Build de produção local
```bash
npm run build
npm run start
```

---

## 🧪 Testes Automatizados & Verificação de RNFs

Para rodar a suíte completa de testes automatizados (regras de negócio `CT-01` a `CT-28`, concorrência `CT-08`, retenção LGPD de 24 meses e validação de QA dos requisitos `RNF-02`, `RNF-04`, `RNF-05`, `RNF-06` e `RNF-07`):

```bash
npm test
```

### Matriz de Conformidade dos Requisitos Não Funcionais
- **RNF-01 (Desempenho):** Páginas principais e painel otimizados (Next.js App Router, CSS leve, `content-visibility: auto`, zero bibliotecas pesadas) com tempo de resposta abaixo de 3 segundos.
- **RNF-02 (Consultas/Filtros):** Índices SQL (`idx_solicitacoes_status_criado`, `idx_solicitacoes_email_data`), filtros por status/período/busca textual e paginação (20 registros/página), validados com teste de carga de 1.000 registros em menos de 2 segundos.
- **RNF-03 (Responsividade):** Layout adaptável verificado para `360px` (mobile), `768px` (tablet) e `1366px` (desktop), com `overflow-x: clip`, alvos de toque mínimos de `44px` e menu mobile dedicado.
- **RNF-04 (Segurança de Rotas):** Verificação de sessão no servidor em `/admin` (redirecionamento para `/admin/login`) e `exigirSessaoApi` nas rotas administrativas da API (retorno `401` para acesso anônimo).
- **RNF-05 (Hash Seguro):** Senhas derivadas com `scrypt` + salt aleatório e comparação em tempo constante (`crypto.timingSafeEqual`).
- **RNF-06 (Confiabilidade do Histórico):** Eventos cronológicos imutáveis (`evento_solicitacao` com trigger SQL bloqueando `UPDATE`/`DELETE`), preservados inclusive em estados finais (`REALIZADA`, `RECUSADA`, `CANCELADA`).
- **RNF-07 (Usabilidade / Validação):** Validação no cliente e no servidor em `/solicitar` e `/contato` com mensagens inline junto a cada campo inválido e atributo `aria-invalid`.
- **RNF-08 (Manutenibilidade):** Documentação completa no `README.md`, template `.env.example` e migrações SQL versionadas em `supabase/`.

---

## ☁️ Passo a Passo para Deploy em Produção (Supabase + Vercel)

### Etapa 1 — Preparar o Banco no Supabase (Free Tier)
1. Crie um novo projeto no [Supabase](https://supabase.com).
2. No menu lateral, abra o **SQL Editor** e execute na ordem:
   - `supabase/migrations/0001_initial_schema_and_rls.sql` (cria as tabelas, índices, triggers de auditoria imutável, RPC transacional `alocar_vaga_agenda_atomica` e políticas RLS).
   - `supabase/seed.sql` (popula a configuração inicial e as 4 ementas oficiais do catálogo).
3. Em **Project Settings ➔ API**, copie a `Project URL`, a chave pública `anon` e a chave privada `service_role`.

### Etapa 2 — Deploy na Vercel (Hobby / Free Tier)
1. Importe este repositório no painel da [Vercel](https://vercel.com) (Framework Preset: `Next.js`).
2. Em **Settings ➔ Environment Variables**, configure as variáveis listadas em `.env.example`:
   - `NEXT_PUBLIC_SITE_URL`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(Sensível — apenas servidor)*
   - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
   - `AUTH_SECRET` *(32+ caracteres aleatórios)*
   - `CRON_SECRET` *(Token enviado automaticamente pela Vercel para `/api/cron/manutencao`)*
   - *(Opcionais)* `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`.
3. Clique em **Deploy**. O arquivo `vercel.json` ativará automaticamente o Cron Job diário de manutenção e *keep-alive* do Supabase.
