# Planejamento de Desenvolvimento (Kanban) — Grupo 4
**Projeto:** Plataforma Institucional e Gestão de Palestras — Daniel Takeo Aihara  
**Metodologia:** Kanban iterativo dividido em 2 Sprints (Priorização MoSCoW)

---

## 1. Visão Geral do Quadro Kanban

| Backlog (Should-Have) | To Do — Sprint 1 (MVP Core) | To Do — Sprint 2 (Agenda e RNFs) | Em Andamento (Doing) | Em Revisão / QA | Concluído (Done) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| — *(todos os itens Should-Have entregues na Sprint 2)* | — *(Sprint 1 concluída)* | — *(Sprint 2 concluída)* | — | — | **[DOC-01]** Escopo, Personas, US, UML e RNFs validados com o cliente |
| | | | | | **[INFRA-01]** Setup do repositório, banco de dados (Supabase/RLS) e autenticação (`RNF-04`, `RNF-05`) |
| | | | | | **[US03]** Catálogo de Palestras e Temas com CTA para solicitação |
| | | | | | **[US04 / UC04]** Formulário estruturado de Solicitação de Palestra com protocolo (`RNF-07`) |
| | | | | | **[US06 / UC06]** Painel do Daniel: Listagem com filtros/paginação e máquina de estados (`RNF-02`) |
| | | | | | **[US07 / UC07]** Módulo de Agenda, bloqueio de conflitos e bloqueio manual |
| | | | | | **[US08 / UC08]** Log imutável e visualização de Histórico de Status (`RNF-06`) |
| | | | | | **[US01 / US02 / US05 / RF06 / RF07]** Módulo Institucional, Artigos, Contato Geral, Depoimentos e Redes Sociais |
| | | | | | **[QA / RNF]** Verificação de responsividade (`RNF-03`), desempenho (`RNF-01`, `RNF-02`), testes automatizados e `README.md` (`RNF-08`) |

---

## 2. Detalhamento dos Cards por Sprint

### Sprint 1 — Fluxo Básico de Solicitação e Gestão (Must-Have) — `CONCLUÍDA`
**Meta da Sprint:** Permitir que contratantes avaliem os temas e enviem solicitações de palestra, e que Daniel acesse o painel restrito para gerenciar o status de cada pedido.

#### Card 1: `[INFRA-01]` Arquitetura Base, Banco de Dados e Autenticação
* **Prioridade:** Must-Have
* **Requisitos Associados:** `RNF-04`, `RNF-05`
* **Tarefas Técnicas:**
  - [x] Inicializar repositório e definir estrutura de pastas do projeto.
  - [x] Modelar tabelas principais: `usuarios_admin` (admin Daniel), `temas_palestra`, `solicitacoes`, `evento_solicitacao`, `reserva_data` e `bloqueio_data` (com migração SQL + RLS em `supabase/migrations/0001_initial_schema_and_rls.sql`).
  - [x] Implementar tela de login (`/admin/login`) e proteção de rotas no servidor (`/admin` e `exigirSessaoApi`) para o painel administrativo de Daniel (`RNF-04`).
  - [x] Garantir armazenamento de senha no banco utilizando hash seguro (`scrypt` + salt aleatório e comparação em tempo constante — `RNF-05`).
* **Critério de Pronto (DoD):** Acesso anônimo bloqueado nas rotas administrativas (`307` em `/admin`, `401` nas APIs); senha persistida com hash seguro.

#### Card 2: `[US03]` Catálogo de Palestras e Temas (Front-end / Back-end)
* **Prioridade:** Must-Have
* **Personas:** Mariana Oliveira (RH) / Ricardo Martins (Eventos)
* **Tarefas Técnicas:**
  - [x] Criar endpoint/consulta para listar os temas de palestras disponíveis (`/api/publico/temas` e `/api/publico/temas/[slug]`).
  - [x] Construir página/seção exibindo os cards de temas de palestras (`/` e `/temas`).
  - [x] Criar visualização de detalhes da palestra (`/temas/[slug]` — público-alvo, objetivos, formato, entregáveis e impressão PDF) com botão de chamada para ação (**"Solicitar esta palestra"**).
* **Critério de Pronto (DoD):** Usuário visualiza temas, abre os detalhes e navega diretamente para `/solicitar?temaId=...` pré-selecionando o tema desejado.

#### Card 3: `[US04 / UC04]` Formulário de Solicitação de Palestra
* **Prioridade:** Must-Have
* **Personas:** Ricardo Martins / Mariana Oliveira
* **Requisitos Associados:** `UC04`, `RNF-07`
* **Tarefas Técnicas:**
  - [x] Construir formulário (`/solicitar`) com os campos validados: **Empresa/Organização, Nome/Contato, E-mail/Telefone, Data Desejada, Cidade/UF, Formato (Presencial/Online), Perfil/Público Estimado e Tema**.
  - [x] Implementar validação no front-end e no back-end destacando campos obrigatórios pendentes com mensagens claras próximas ao campo inválido (`RNF-07`).
  - [x] Persistir nova solicitação no banco com status inicial padrão `NOVA` e protocolo único `PAL-XXXX`.
  - [x] Exibir tela/canhoto oficial de confirmação imprimível após o envio bem-sucedido.
* **Critério de Pronto (DoD):** Solicitação válida é gravada com status `NOVA`; submissão incompleta é impedida e sinaliza visualmente os campos faltantes.

#### Card 4: `[US06 / UC06]` Painel de Gerenciamento de Solicitações e Funil de Status
* **Prioridade:** Must-Have
* **Ator:** Daniel Takeo Aihara
* **Requisitos Associados:** `UC06`, `RNF-02`
* **Tarefas Técnicas:**
  - [x] Criar dashboard administrativo (`/admin`) listando todas as solicitações recebidas com filtros por status, busca textual e período de datas (`dataInicio`/`dataFim`).
  - [x] Garantir indexação SQL e paginação (`20` registros/página) para que consultas e filtros respondam em até 2 segundos com até 1.000 registros (`RNF-02`).
  - [x] Implementar regra de negócio (máquina de estados em `src/lib/state-machine.ts`) para alteração de status:
    * **Fluxo principal:** `NOVA` para `EM_ANALISE` para `PROPOSTA_ENVIADA` para `CONFIRMADA` para `REALIZADA`.
    * **Estados alternativos:** `RECUSADA` e `CANCELADA`.
  - [x] Bloquear transições inválidas (exemplo: alterar de `RECUSADA` ou `CANCELADA` para outro estado).
* **Critério de Pronto (DoD):** Daniel visualiza os pedidos no painel com filtros e paginação e atualiza o status respeitando todas as regras de transição do fluxo.

---

### Sprint 2 — Agenda, Rastreabilidade, Conteúdo Institucional e Acabamento — `CONCLUÍDA`
**Meta da Sprint:** Garantir o controle de disponibilidade sem conflito de datas, preservar a rastreabilidade completa de negociações e entregar a camada institucional e educativa do site.

#### Card 5: `[US07 / UC07]` Controle de Agenda e Bloqueio de Conflitos
* **Prioridade:** Must-Have
* **Ator:** Daniel Takeo Aihara
* **Requisitos Associados:** `UC07`
* **Tarefas Técnicas:**
  - [x] Implementar verificação automática sob trava transacional ao pré-reservar/confirmar: verificar se já existe outra palestra ocupando o limite diário ou bloqueio ativo na mesma data, exibindo alerta (`409`) e impedindo o conflito (`CT-08` validado com 10 confirmações simultâneas).
  - [x] Criar interface de calendário mensal e formulário para Daniel registrar/remover bloqueios manuais de datas indisponíveis (viagens, compromissos externos).
  - [x] Implementar liberação automática da data na agenda caso uma solicitação anteriormente `CONFIRMADA` mude para `CANCELADA` (ou proposta retirada/recusada/expirada).
* **Critério de Pronto (DoD):** Sistema impede conflitos na mesma data, permite bloqueio manual e libera a data automaticamente após cancelamento.

#### Card 6: `[US08 / UC08]` Histórico e Rastreabilidade de Solicitações
* **Prioridade:** Must-Have
* **Ator:** Daniel Takeo Aihara
* **Requisitos Associados:** `UC08`, `RNF-06`
* **Tarefas Técnicas:**
  - [x] Criar serviço e trigger SQL (`trg_evento_solicitacao_imutavel`) que, a cada alteração de status em `UC06`, insira um novo registro em `evento_solicitacao` (status anterior, novo status, ação, autor, data/hora e observação) sem sobrescrever registros anteriores (`RNF-06`).
  - [x] Criar linha do tempo cronológica (Razão de Auditoria Imutável) nos detalhes da solicitação para consulta do histórico completo, inclusive de solicitações já encerradas (`REALIZADA`, `RECUSADA`, `CANCELADA`).
* **Critério de Pronto (DoD):** Todas as mudanças de status aparecem em ordem cronológica na solicitação e permanecem intactas após a conclusão do ciclo.

#### Card 7: `[US01 / US02 / US05]` Módulo Institucional, Conteúdos e Contato Geral
* **Prioridade:** Should-Have
* **Personas:** Visitante Geral / Lucas Ferreira
* **Requisitos Associados:** `RF06`, `RF07`
* **Tarefas Técnicas:**
  - [x] **[US01]** Implementar seção de apresentação profissional, biografia e trajetória do Daniel (`/` e `/sobre`).
  - [x] **[US02]** Implementar área de conteúdos de educação financeira (`/conteudos` e `/conteudos/[slug]` com artigos em Markdown e gerenciamento no painel).
  - [x] **[US05]** Implementar formulário de contato geral (`/contato`) com validação inline por campo (`RNF-07`) e mensagem de confirmação de envio.
  - [x] **[RF06 / RF07]** Adicionar seção de depoimentos/resultados na Home e links diretos para LinkedIn, E-mail e WhatsApp.
* **Critério de Pronto (DoD):** Jornada institucional completa (*Conhecer, Aprender, Confiar e Contatar*) navegável e integrada ao site.

#### Card 8: `[QA / RNF]` Testes Não Funcionais, Responsividade e Documentação
* **Prioridade:** Must-Have (Entrega Final)
* **Requisitos Associados:** `RNF-01`, `RNF-03`, `RNF-08`
* **Tarefas Técnicas:**
  - [x] Revisar e ajustar layout responsivo para `360px` (mobile), `768px` (tablet) e `1366px` (desktop) sem quebra de layout ou overflow horizontal (`RNF-03`), incluindo menu mobile e controles do painel administrativo.
  - [x] Otimizar build de produção, imagens, CSS (`content-visibility: auto`) e consultas para garantir carregamento das páginas principais e painel bem abaixo de 3 segundos (`RNF-01` medido em `10–39ms` locais).
  - [x] Atualizar o `README.md` na raiz do repositório com instruções passo a passo de instalação, configuração do banco de dados (Supabase), variáveis de ambiente (`.env.example`), execução local, testes e matriz de conformidade de RNFs (`RNF-08`).
* **Critério de Pronto (DoD):** Todos os 8 Requisitos Não Funcionais verificados, 15/15 testes automatizados passando, build de produção limpo e repositório documentado pronto para avaliação.

---

## 3. Matriz de Verificação de Requisitos Não Funcionais (Checklist de QA)

| Código | Categoria | Meta / Parâmetro Verificável | Status |
| :--- | :--- | :--- | :---: |
| **RNF-01** | Desempenho | Carregamento das páginas principais e painel em até 3 segundos (`10–39ms` medido em build de produção local; First Load JS `103–114 kB`). | [x] |
| **RNF-02** | Desempenho | Listagem, filtragem por status/data/busca e paginação em até 2 segundos com 1.000 registros (validado por teste automatizado de carga em `domain.test.ts`). | [x] |
| **RNF-03** | Usabilidade | Layout responsivo sem quebras em `360px`, `768px` e `1366px` (`overflow-x: clip`, grids adaptativos, menu mobile e formulários responsivos). | [x] |
| **RNF-04** | Segurança | Rotas de gerenciamento restritas a usuário autenticado (`/admin` redireciona com `307` e APIs administrativas retornam `401` sem sessão). | [x] |
| **RNF-05** | Segurança | Senhas armazenadas com algoritmo de hash seguro (`scrypt` + salt aleatório + `timingSafeEqual`, validado por testes). | [x] |
| **RNF-06** | Confiabilidade | Preservação integral do histórico de status sem sobrescrever registros anteriores (trigger SQL imutável + teste de ciclo completo). | [x] |
| **RNF-07** | Usabilidade | Validação de campos obrigatórios nos formulários (`/solicitar` e `/contato`) com mensagens inline junto ao campo inválido (`aria-invalid` + testes). | [x] |
| **RNF-08** | Manutenibilidade | `README.md` completo com instruções de instalação, configuração, testes, deploy e `.env.example`. | [x] |

---

## 4. Definição de Pronto (Definition of Done - DoD) Global da Equipe

Para que qualquer card seja movido da coluna **Em Revisão / QA** para **Concluído (Done)**, ele deve obrigatoriamente atender aos seguintes critérios:
1. Todos os cenários **Dado / Quando / Então** da respectiva User Story foram testados e aprovados.
2. O layout da funcionalidade não apresenta quebras nas resoluções `360px`, `768px` e `1366px` (`RNF-03`).
3. As rotas administrativas envolvidas exigem sessão autenticada (`RNF-04`).
4. O código foi revisado por pelo menos um integrante do grupo (Pull Request aprovado) e integrado à branch principal sem conflitos.