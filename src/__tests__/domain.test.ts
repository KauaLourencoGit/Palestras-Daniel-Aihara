import { beforeEach, describe, expect, it } from "vitest";
import {
  addDaysIso,
  anonimizarPorEmail,
  aplicarRetencaoLgpd24Meses,
  atualizarConfiguracao,
  confirmarPalestra,
  criarBloqueioAgenda,
  criarSolicitacao,
  executarAcaoSolicitacao,
  expirarPreReservasVencidas,
  getStore,
  getTodayIso,
  listarArtigos,
  listarSolicitacoes,
  listarTemas,
  obterArtigoPorSlug,
  obterReservasVigentesNoDia,
  obterSolicitacaoPorId,
  registrarMensagemContato,
  registrarProposta,
  resetStoreForTests,
  salvarArtigo,
  salvarTema,
  setClockForTests,
} from "../lib/store";
import {
  criarTokenSessao,
  hashPassword,
  registrarFalhaLogin,
  resetarRateLimiters,
  verificarBloqueioLogin,
  verificarTokenSessao,
  verifyPassword,
} from "../lib/security";
import { BusinessRuleError } from "../lib/state-machine";

describe("Suíte Completa de Regras de Negócio e Casos de Teste (CT-01 a CT-28)", () => {
  beforeEach(() => {
    setClockForTests(null);
    resetarRateLimiters();
    resetStoreForTests();
  });

  it("CT-01: Enviar solicitação completa com consentimento cria status NOVA, protocolo e evento CRIACAO (RN-01)", async () => {
    const dataDesejada = addDaysIso(getTodayIso(), 15);
    const { solicitacao, duplicada } = await criarSolicitacao({
      organizacao: "Hospital Santa Clara",
      nomeContato: "Dr. Carlos Mendes",
      email: "carlos@santaclara.com.br",
      telefone: "(34) 99988-7766",
      dataDesejada,
      cidade: "Uberlândia",
      estado: "MG",
      formato: "PRESENCIAL",
      perfilPublico: "Corpo clínico e administrativo",
      publicoEstimado: 90,
      temaId: 1,
      consentimento: true,
    });

    expect(duplicada).toBe(false);
    expect(solicitacao.status).toBe("NOVA");
    expect(solicitacao.protocolo).toMatch(/^PAL-[A-Z0-9]{4}$/);
    expect(solicitacao.historico).toHaveLength(1);
    expect(solicitacao.historico[0].acao).toBe("CRIACAO");
    expect(solicitacao.historico[0].autor).toBe("SOLICITANTE");
  });

  it("CT-02 & CT-03: Rejeita envio sem consentimento ou com data fora da janela mínima de 7 dias (RN-01, RN-02)", async () => {
    const dataCurta = addDaysIso(getTodayIso(), 3);

    await expect(
      criarSolicitacao({
        organizacao: "Empresa X",
        nomeContato: "Ana",
        email: "ana@empresa.com",
        dataDesejada: dataCurta,
        cidade: "Uberlândia",
        estado: "MG",
        formato: "ONLINE",
        perfilPublico: "Equipe comercial",
        consentimento: true,
      })
    ).rejects.toMatchObject({ codigo: "DATA_FORA_DA_JANELA" });

    await expect(
      criarSolicitacao({
        organizacao: "Empresa X",
        nomeContato: "Ana",
        email: "ana@empresa.com",
        dataDesejada: addDaysIso(getTodayIso(), 12),
        cidade: "Uberlândia",
        estado: "MG",
        formato: "ONLINE",
        perfilPublico: "Equipe comercial",
        consentimento: false,
      })
    ).rejects.toMatchObject({ codigo: "VALIDACAO" });
  });

  it("CT-04 & CT-05: Detecta duplicidade em 24h (mesmo protocolo), bloqueia honeypot e limita 5 envios/h por IP (RN-16)", async () => {
    const dataDesejada = addDaysIso(getTodayIso(), 16);
    const payload = {
      organizacao: "Faculdade Triângulo",
      nomeContato: "Prof. Marcos",
      email: "marcos@faculdade.edu.br",
      dataDesejada,
      cidade: "Uberlândia",
      estado: "MG",
      formato: "PRESENCIAL" as const,
      perfilPublico: "Alunos de graduação",
      consentimento: true,
    };

    const p1 = await criarSolicitacao(payload, "10.0.0.5");
    const p2 = await criarSolicitacao(payload, "10.0.0.5");

    expect(p1.duplicada).toBe(false);
    expect(p2.duplicada).toBe(true);
    expect(p2.solicitacao.protocolo).toBe(p1.solicitacao.protocolo);

    // Honeypot preenchido
    await expect(
      criarSolicitacao({ ...payload, website: "http://spam.bot" }, "10.0.0.9")
    ).rejects.toMatchObject({ codigo: "SPAM_DETECTADO" });

    // Rate limit 6º envio por IP
    for (let i = 1; i <= 5; i++) {
      await criarSolicitacao(
        {
          ...payload,
          email: `unico${i}@teste.com`,
          dataDesejada: addDaysIso(getTodayIso(), 10 + i),
        },
        "192.168.1.99"
      );
    }
    await expect(
      criarSolicitacao(
        {
          ...payload,
          email: "sexto@teste.com",
          dataDesejada: addDaysIso(getTodayIso(), 30),
        },
        "192.168.1.99"
      )
    ).rejects.toMatchObject({ codigo: "MUITAS_TENTATIVAS", statusHttp: 429 });
  });

  it("CT-06 & CT-07: Registra proposta criando pré-reserva de 7 dias e impede conflito na mesma data (RN-04, RN-05)", async () => {
    const dataAlvo = addDaysIso(getTodayIso(), 40);

    const { solicitacao: s1 } = await criarSolicitacao(
      {
        organizacao: "Org 1",
        nomeContato: "Contato 1",
        email: "c1@org.com",
        dataDesejada: dataAlvo,
        cidade: "Uberlândia",
        estado: "MG",
        formato: "PRESENCIAL",
        perfilPublico: "RH",
        consentimento: true,
      },
      "10.1.1.1"
    );

    const { solicitacao: s2 } = await criarSolicitacao(
      {
        organizacao: "Org 2",
        nomeContato: "Contato 2",
        email: "c2@org.com",
        dataDesejada: dataAlvo,
        cidade: "Uberlândia",
        estado: "MG",
        formato: "ONLINE",
        perfilPublico: "Diretoria",
        consentimento: true,
      },
      "10.1.1.2"
    );

    const s1Analise = await executarAcaoSolicitacao({
      id: s1.id,
      versao: s1.versao,
      acao: "assumir",
    });
    const s2Analise = await executarAcaoSolicitacao({
      id: s2.id,
      versao: s2.versao,
      acao: "assumir",
    });

    const s1Proposta = await registrarProposta({
      id: s1Analise.id,
      versao: s1Analise.versao,
      dataEvento: dataAlvo,
      horario: "19:00",
      valorCentavos: 300000,
    });

    expect(s1Proposta.status).toBe("PROPOSTA_ENVIADA");
    expect(s1Proposta.proposta?.dataEvento).toBe(dataAlvo);

    // Tentativa da segunda solicitação para o mesmo dia pré-reservado deve falhar com 409 CONFLITO_DE_DATA
    await expect(
      registrarProposta({
        id: s2Analise.id,
        versao: s2Analise.versao,
        dataEvento: dataAlvo,
        horario: "20:00",
      })
    ).rejects.toMatchObject({
      codigo: "CONFLITO_DE_DATA",
      statusHttp: 409,
    });
  });

  it("CT-08 (Obrigatório RNF-01): 10 confirmações simultâneas no mesmo dia livre — exatamente 1 vence e 9 recebem 409", async () => {
    const baseTime = new Date("2026-11-11T12:00:00Z");
    setClockForTests(() => baseTime);
    resetStoreForTests();

    const dataDisputada = addDaysIso(getTodayIso(), 50);

    // Temporariamente permite preparar 10 propostas e depois vence a pré-reserva para que todas tentem confirmar simultaneamente o dia livre
    atualizarConfiguracao({ palestrasPorDia: 10 });

    const ids: { id: number; versao: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const { solicitacao } = await criarSolicitacao(
        {
          organizacao: `Concorrente ${i}`,
          nomeContato: `Gestor ${i}`,
          email: `gestor${i}@concorrente.com`,
          dataDesejada: dataDisputada,
          cidade: "Uberlândia",
          estado: "MG",
          formato: "PRESENCIAL",
          perfilPublico: "Colaboradores",
          consentimento: true,
        },
        `10.20.0.${i}`
      );
      const emAnalise = await executarAcaoSolicitacao({
        id: solicitacao.id,
        versao: solicitacao.versao,
        acao: "assumir",
      });
      const comProposta = await registrarProposta({
        id: emAnalise.id,
        versao: emAnalise.versao,
        dataEvento: dataDisputada,
      });
      ids.push({ id: comProposta.id, versao: comProposta.versao });
    }

    // Avança o relógio 8 dias (as pré-reservas expiram no banco, deixando o dia livre, mas as solicitações ainda tentarão confirmar ao mesmo tempo com palestrasPorDia = 1)
    setClockForTests(() => new Date(baseTime.getTime() + 8 * 24 * 60 * 60 * 1000));
    atualizarConfiguracao({ palestrasPorDia: 1 });

    // Dispara as 10 confirmações simultaneamente via Promise.allSettled
    const resultados = await Promise.allSettled(
      ids.map((item) =>
        confirmarPalestra({ id: item.id, versao: item.versao })
      )
    );

    const sucessos = resultados.filter((r) => r.status === "fulfilled");
    const falhas = resultados.filter(
      (r): r is PromiseRejectedResult => r.status === "rejected"
    );

    expect(sucessos).toHaveLength(1);
    expect(falhas).toHaveLength(9);
    for (const f of falhas) {
      expect((f.reason as BusinessRuleError).codigo).toBe("CONFLITO_DE_DATA");
    }
  });

  it("CT-09: Expiração idempotente de pré-reserva vencida devolve para EM_ANALISE e gera evento único (RN-07)", async () => {
    const t0 = new Date("2026-11-11T10:00:00Z");
    setClockForTests(() => t0);
    resetStoreForTests();
    const dataEvento = addDaysIso(getTodayIso(), 25);

    const { solicitacao } = await criarSolicitacao(
      {
        organizacao: "Cooperativa Alfa",
        nomeContato: "João",
        email: "joao@alfa.coop.br",
        dataDesejada: dataEvento,
        cidade: "Patos de Minas",
        estado: "MG",
        formato: "PRESENCIAL",
        perfilPublico: "Cooperados",
        consentimento: true,
      },
      "10.0.5.1"
    );

    const sAnalise = await executarAcaoSolicitacao({
      id: solicitacao.id,
      versao: solicitacao.versao,
      acao: "assumir",
    });

    await registrarProposta({
      id: sAnalise.id,
      versao: sAnalise.versao,
      dataEvento,
    });

    // Avança 8 dias (após o prazo de 7 dias da pré-reserva)
    setClockForTests(() => new Date(t0.getTime() + 8 * 24 * 60 * 60 * 1000));

    const exp1 = expirarPreReservasVencidas();
    const exp2 = expirarPreReservasVencidas(); // 2ª execução idempotente

    expect(exp1).toBeGreaterThanOrEqual(1);
    expect(exp2).toBe(0);

    const atualizada = obterSolicitacaoPorId(solicitacao.id)!;
    expect(atualizada.status).toBe("EM_ANALISE");
    const eventosExpiracao = atualizada.historico.filter(
      (e) => e.acao === "PRE_RESERVA_EXPIRADA"
    );
    expect(eventosExpiracao).toHaveLength(1);
  });

  it("CT-13 & CT-14: Bloqueios de agenda impedem propostas e recusam bloqueio sobre dia confirmado (RN-08)", async () => {
    const diaLivre = addDaysIso(getTodayIso(), 45);
    await criarBloqueioAgenda({ data: diaLivre, motivo: "Viagem internacional" });

    // Solicitação nº 2 do seed está EM_ANALISE
    const s2 = obterSolicitacaoPorId(2)!;
    await expect(
      registrarProposta({
        id: s2.id,
        versao: s2.versao,
        dataEvento: diaLivre,
      })
    ).rejects.toMatchObject({ codigo: "DATA_BLOQUEADA", statusHttp: 409 });

    // Solicitação nº 4 do seed está CONFIRMADA
    const s4 = obterSolicitacaoPorId(4)!;
    const dataConfirmada = s4.proposta!.dataEvento;

    await expect(
      criarBloqueioAgenda({ data: dataConfirmada, motivo: "Férias" })
    ).rejects.toMatchObject({ codigo: "BLOQUEIO_COM_CONFLITO", statusHttp: 409 });
  });

  it("CT-15, CT-16, CT-17 & CT-18: Máquina de estados, motivo obrigatório, data de realização e lock otimista (RN-03, RN-09, RN-10, RN-13)", async () => {
    const s4 = obterSolicitacaoPorId(4)!; // CONFIRMADA no futuro

    // CT-16: Não pode marcar realizada com data futura
    await expect(
      executarAcaoSolicitacao({
        id: s4.id,
        versao: s4.versao,
        acao: "realizar",
      })
    ).rejects.toMatchObject({ codigo: "DATA_FUTURA", statusHttp: 409 });

    // CT-15: Cancelar sem motivo falha com 422; com motivo cancela e libera a data
    await expect(
      executarAcaoSolicitacao({
        id: s4.id,
        versao: s4.versao,
        acao: "cancelar",
        motivo: "",
      })
    ).rejects.toMatchObject({ codigo: "MOTIVO_OBRIGATORIO", statusHttp: 422 });

    // CT-18: Versão desatualizada falha com 409
    await expect(
      executarAcaoSolicitacao({
        id: s4.id,
        versao: 999,
        acao: "cancelar",
        motivo: "Evento adiado pela reitoria",
      })
    ).rejects.toMatchObject({ codigo: "VERSAO_DESATUALIZADA", statusHttp: 409 });

    const cancelada = await executarAcaoSolicitacao({
      id: s4.id,
      versao: s4.versao,
      acao: "cancelar",
      motivo: "Evento adiado pela reitoria para o próximo semestre.",
    });
    expect(cancelada.status).toBe("CANCELADA");

    // CT-17: Estado final não aceita nova transição
    await expect(
      executarAcaoSolicitacao({
        id: cancelada.id,
        versao: cancelada.versao,
        acao: "assumir",
      })
    ).rejects.toMatchObject({ codigo: "TRANSICAO_INVALIDA", statusHttp: 409 });
  });

  it("CT-20 & CT-21: Autenticação com hash scrypt, expiração de sessão e bloqueio após 5 falhas (RNF-06, RNF-07)", () => {
    const hash = hashPassword("senhaSegura123");
    expect(verifyPassword("senhaSegura123", hash)).toBe(true);
    expect(verifyPassword("errada", hash)).toBe(false);

    const t0 = 1700000000000;
    const token = criarTokenSessao("daniel.aihara@exemplo.com", "Daniel", t0);
    expect(verificarTokenSessao(token, t0 + 60_000)?.email).toBe(
      "daniel.aihara@exemplo.com"
    );
    // Expirado após 2h + 1min
    expect(verificarTokenSessao(token, t0 + 2 * 60 * 60 * 1000 + 60_000)).toBeNull();

    // 5 falhas em 15 min bloqueiam o login
    const chave = "127.0.0.1:daniel.aihara@exemplo.com";
    for (let i = 0; i < 5; i++) {
      registrarFalhaLogin(chave, t0 + i * 1000);
    }
    expect(verificarBloqueioLogin(chave, t0 + 10_000)).toBe(true);
  });

  it("CT-23, CT-24 & CT-28: Desativação de tema preserva histórico, rascunho fica oculto e anonimização LGPD (RN-17, RN-18, RN-19)", () => {
    // CT-23: Desativar tema 1
    const temasAntes = listarTemas(true);
    const tema1 = temasAntes.find((t) => t.id === 1)!;
    salvarTema({ ...tema1, ativo: false });

    expect(listarTemas(true).some((t) => t.id === 1)).toBe(false);
    const solAntiga = obterSolicitacaoPorId(1)!;
    expect(solAntiga.temaTitulo).toBe(tema1.titulo);

    // CT-24: Artigo em rascunho não aparece na consulta pública
    const rascunho = salvarArtigo({
      titulo: "Rascunho Secreto de Planejamento",
      resumo: "Ainda em revisão",
      conteudoMarkdown: "## Teste",
      publicado: false,
    });
    expect(obterArtigoPorSlug(rascunho.slug, false)).toBeNull();
    expect(listarArtigos(true).some((a) => a.slug === rascunho.slug)).toBe(false);

    // CT-28: Anonimização LGPD por e-mail
    const qtd = anonimizarPorEmail(solAntiga.email);
    expect(qtd).toBe(1);
    const solAnonimizada = obterSolicitacaoPorId(1)!;
    expect(solAnonimizada.nomeContato).toBe("[ANONIMIZADO LGPD]");
    expect(solAnonimizada.organizacao).toBe("Algar Tech — Diretoria de Gente & Gestão");
    expect(solAnonimizada.status).toBe("NOVA");
  });

  it("RN-17 / RF-30: Rotina automática de retenção LGPD de 24 meses anonimiza apenas solicitações encerradas há mais de 24 meses", async () => {
    const t0 = new Date("2026-11-18T12:00:00Z");
    setClockForTests(() => t0);
    resetStoreForTests();

    // Recusa a solicitação #2 em t0
    await executarAcaoSolicitacao({
      id: 2,
      versao: 2,
      acao: "recusar",
      motivo: "Sem disponibilidade na agenda desta semana.",
    });

    // Avança 25 meses no tempo
    const t25Meses = new Date(t0.getTime() + 25 * 30 * 24 * 60 * 60 * 1000);
    setClockForTests(() => t25Meses);

    const anonimizadas = aplicarRetencaoLgpd24Meses();
    expect(anonimizadas).toBe(1);

    const sol2 = obterSolicitacaoPorId(2)!;
    expect(sol2.nomeContato).toBe("[ANONIMIZADO LGPD 24M]");
    expect(sol2.telefone).toBeNull();
    expect(sol2.organizacao).toBe("CDL Uberaba — Câmara de Dirigentes Lojistas");
  });

  it("QA / RNF-02: Listagem, filtragem por status/data/busca e paginação com 1.000 registros respondem em menos de 2s", () => {
    const store = getStore();
    const baseDate = getTodayIso();
    const agoraIso = new Date().toISOString();

    for (let i = 0; i < 1000; i++) {
      const id = store.seqSolicitacao++;
      const status = i % 3 === 0 ? "NOVA" : i % 3 === 1 ? "EM_ANALISE" : "CONFIRMADA";
      const dataDesejada = addDaysIso(baseDate, 10 + (i % 90));
      store.solicitacoes.push({
        id,
        protocolo: `PAL-${String(i).padStart(4, "0")}`,
        organizacao: `Organização Carga ${i}`,
        nomeContato: `Responsável ${i}`,
        email: `carga${i}@empresa.exemplo.com`,
        telefone: null,
        dataDesejada,
        dataAlternativa: null,
        cidade: i % 2 === 0 ? "Uberlândia" : "Uberaba",
        estado: "MG",
        formato: i % 2 === 0 ? "PRESENCIAL" : "ONLINE",
        perfilPublico: "Colaboradores",
        publicoEstimado: 100,
        temaId: 1,
        temaTitulo: store.temas[0].titulo,
        mensagem: null,
        status,
        versao: 1,
        proposta: null,
        consentimento: true,
        consentimentoEm: agoraIso,
        avisoEmailEnviado: true,
        criadoEm: agoraIso,
        atualizadoEm: agoraIso,
        historico: [],
      });
    }

    const dataInicio = addDaysIso(baseDate, 20);
    const dataFim = addDaysIso(baseDate, 50);

    const tInicio = performance.now();
    const resultado = listarSolicitacoes({
      status: "NOVA",
      busca: "Uberlândia",
      dataInicio,
      dataFim,
      ordem: "data_asc",
      pagina: 2,
      porPagina: 20,
    });
    const duracaoMs = performance.now() - tInicio;

    expect(duracaoMs).toBeLessThan(2000);
    expect(resultado.totais.TODAS).toBeGreaterThanOrEqual(1004);
    expect(resultado.paginacao.pagina).toBe(2);
    expect(resultado.paginacao.porPagina).toBe(20);
    expect(resultado.solicitacoes.length).toBeLessThanOrEqual(20);
    for (const s of resultado.solicitacoes) {
      expect(s.status).toBe("NOVA");
      expect(s.dataDesejada >= dataInicio && s.dataDesejada <= dataFim).toBe(true);
    }
  });

  it("QA / RNF-04 & RNF-05: Senha administrativa persistida exclusivamente com hash seguro e tokens adulterados rejeitados", () => {
    const store = getStore();
    const admin = store.usuarios[0];
    expect(admin.senhaHash).toMatch(/^scrypt\$[a-f0-9]+\$[a-f0-9]+$/);
    expect(admin.senhaHash).not.toContain("admin123456");

    const tokenValido = criarTokenSessao(admin.email, admin.nome, Date.now());
    const tokenAdulterado = `${tokenValido.slice(0, -4)}XXXX`;
    expect(verificarTokenSessao(tokenAdulterado)).toBeNull();
    expect(verificarTokenSessao(undefined)).toBeNull();
  });

  it("QA / RNF-06 & US07: Histórico imutável preserva todo o ciclo até REALIZADA e cancelamento libera a agenda", async () => {
    const t0 = new Date("2026-11-11T10:00:00Z");
    setClockForTests(() => t0);
    resetStoreForTests();

    const dataPalestra = addDaysIso(getTodayIso(), 20);
    const { solicitacao: criada } = await criarSolicitacao(
      {
        organizacao: "Indústria Triângulo",
        nomeContato: "Beatriz Costa",
        email: "beatriz@industria.com.br",
        dataDesejada: dataPalestra,
        cidade: "Uberlândia",
        estado: "MG",
        formato: "PRESENCIAL",
        perfilPublico: "Colaboradores SIPAT",
        consentimento: true,
      },
      "10.30.0.1"
    );

    const emAnalise = await executarAcaoSolicitacao({
      id: criada.id,
      versao: criada.versao,
      acao: "assumir",
    });
    const comProposta = await registrarProposta({
      id: emAnalise.id,
      versao: emAnalise.versao,
      dataEvento: dataPalestra,
      horario: "14:00",
    });
    const confirmada = await confirmarPalestra({
      id: comProposta.id,
      versao: comProposta.versao,
    });

    expect(obterReservasVigentesNoDia(dataPalestra)).toHaveLength(1);

    // Avança o relógio para após o evento e conclui como REALIZADA
    setClockForTests(() => new Date(t0.getTime() + 25 * 24 * 60 * 60 * 1000));
    const realizada = await executarAcaoSolicitacao({
      id: confirmada.id,
      versao: confirmada.versao,
      acao: "realizar",
    });

    expect(realizada.status).toBe("REALIZADA");
    expect(realizada.historico).toHaveLength(5);
    expect(realizada.historico.map((h) => h.statusNovo)).toEqual([
      "REALIZADA",
      "CONFIRMADA",
      "PROPOSTA_ENVIADA",
      "EM_ANALISE",
      "NOVA",
    ]);

    // Cancelamento de uma palestra confirmada (id 4 do seed) deve liberar a vaga na agenda
    const s4 = obterSolicitacaoPorId(4)!;
    const dataS4 = s4.proposta!.dataEvento;
    expect(obterReservasVigentesNoDia(dataS4)).toHaveLength(1);
    await executarAcaoSolicitacao({
      id: s4.id,
      versao: s4.versao,
      acao: "cancelar",
      motivo: "Evento adiado pelo contratante.",
    });
    expect(obterReservasVigentesNoDia(dataS4)).toHaveLength(0);
  });

  it("QA / RNF-07: Validação de campos obrigatórios identifica o campo específico em contato e solicitação", () => {
    expect(() =>
      registrarMensagemContato(
        {
          nome: "A",
          email: "valido@teste.com",
          mensagem: "Mensagem suficientemente longa",
        },
        "10.40.0.1"
      )
    ).toThrowError(BusinessRuleError);

    try {
      registrarMensagemContato(
        {
          nome: "Lucas Ferreira",
          email: "email-invalido",
          mensagem: "Mensagem suficientemente longa",
        },
        "10.40.0.2"
      );
    } catch (err) {
      expect(err).toBeInstanceOf(BusinessRuleError);
      expect((err as BusinessRuleError).detalhes).toMatchObject({ campo: "email" });
    }
  });
});
