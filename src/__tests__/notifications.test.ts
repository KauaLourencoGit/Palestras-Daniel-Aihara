import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MensagemContato, Solicitacao } from "../lib/types";
import { atualizarConfiguracao, resetStoreForTests } from "../lib/store";
import { BusinessRuleError } from "../lib/state-machine";

vi.mock("server-only", () => ({}));

import {
  enviarAvisoContatoEmail,
  enviarAvisoNovaSolicitacaoEmail,
  enviarConfirmacaoSolicitanteEmail,
  enviarEmailTeste,
  montarEmailAvisoContato,
  montarEmailAvisoSolicitacao,
  montarEmailConfirmacaoSolicitante,
  obterStatusConfiguracaoEmail,
} from "../lib/notifications";

const solicitacaoExemplo: Solicitacao = {
  id: 99,
  protocolo: "PAL-9X2K",
  organizacao: 'Empresa <script>alert("xss")</script> Ltda',
  nomeContato: "Carla Souza",
  email: "carla@empresa.com.br",
  telefone: "(34) 99123-4567",
  dataDesejada: "2026-12-20",
  dataAlternativa: "2026-12-22",
  cidade: "Uberlândia",
  estado: "MG",
  formato: "PRESENCIAL",
  perfilPublico: "Colaboradores SIPAT",
  publicoEstimado: 150,
  temaId: 1,
  temaTitulo: "Arquitetura do Orçamento Pessoal e Planejamento Mensal",
  mensagem: "Gostaríamos de adaptar os exemplos para equipe industrial.",
  status: "NOVA",
  versao: 1,
  proposta: {
    dataEvento: "2026-12-20",
    horario: "14:00",
    valorCentavos: 450000,
    observacao: "Valor interno sigiloso",
    enviadaEm: "2026-12-02T15:00:00.000Z",
    preReservaAte: "2026-12-09T15:00:00.000Z",
  },
  consentimento: true,
  consentimentoEm: "2026-12-02T15:00:00.000Z",
  avisoEmailEnviado: true,
  criadoEm: "2026-12-02T15:00:00.000Z",
  atualizadoEm: "2026-12-02T15:00:00.000Z",
  historico: [],
};

const mensagemContatoExemplo: MensagemContato = {
  id: 7,
  nome: "João Pedro",
  email: "joao@parceiro.com.br",
  assunto: "Convite para podcast",
  mensagem: "Olá Daniel, gostaríamos de convidá-lo para gravar um episódio.",
  lida: false,
  criadoEm: "2026-12-02T15:00:00.000Z",
};

describe("Notificações por E-mail — Resend (RF-12, RF-13, RN-14, RNF-10, CT-22, CT-25)", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.RESEND_API_KEY;
    delete process.env.RESEND_FROM_EMAIL;
    delete process.env.SMTP_FAIL_SIMULATION;
    resetStoreForTests();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
  });

  it("CT-22 / RN-14: Templates de e-mail escapam HTML e nunca expõem valor interno da proposta", () => {
    const aviso = montarEmailAvisoSolicitacao(
      solicitacaoExemplo,
      "https://danielaihara.com.br"
    );
    const confirmacao = montarEmailConfirmacaoSolicitante(
      solicitacaoExemplo,
      "https://danielaihara.com.br"
    );
    const contato = montarEmailAvisoContato(
      mensagemContatoExemplo,
      "https://danielaihara.com.br"
    );

    // XSS sanitizado no HTML
    expect(aviso.html).not.toContain("<script>");
    expect(aviso.html).toContain("&lt;script&gt;");
    expect(confirmacao.html).not.toContain("<script>");

    // Campos essenciais presentes
    expect(aviso.subject).toContain("PAL-9X2K");
    expect(aviso.html).toContain("(34) 99123-4567");
    expect(aviso.html).toContain("150 participantes");
    expect(aviso.html).toContain("Gostaríamos de adaptar os exemplos");
    expect(confirmacao.subject).toContain("PAL-9X2K");
    expect(confirmacao.html).toContain("Carla Souza");
    expect(contato.subject).toContain("Convite para podcast");

    // RN-14: nunca vazar valorCentavos / observacao interna de proposta
    for (const conteudo of [
      aviso.html,
      aviso.text,
      confirmacao.html,
      confirmacao.text,
    ]) {
      expect(conteudo).not.toContain("450000");
      expect(conteudo).not.toContain("4.500");
      expect(conteudo).not.toContain("4500");
      expect(conteudo).not.toContain("Valor interno sigiloso");
    }
  });

  it("Ignora placeholders de .env e detecta corretamente status de configuração e domínio", () => {
    process.env.RESEND_API_KEY = "OPCIONAL_PREENCHER_CHAVE_RESEND_NO_SERVIDOR";
    process.env.RESEND_FROM_EMAIL =
      "Palestras Daniel Aihara <notificacoes@seu-dominio-oficial.com.br>";

    const stPlaceholder = obterStatusConfiguracaoEmail();
    expect(stPlaceholder.configurado).toBe(false);
    expect(stPlaceholder.remetente).toContain("onboarding@resend.dev");
    expect(stPlaceholder.usandoDominioVerificado).toBe(false);

    process.env.RESEND_API_KEY = "re_test_123456789";
    process.env.RESEND_FROM_EMAIL =
      "Palestras Daniel Aihara <notificacoes@danielaihara.com.br>";

    const stAtivo = obterStatusConfiguracaoEmail();
    expect(stAtivo.configurado).toBe(true);
    expect(stAtivo.usandoDominioVerificado).toBe(true);
  });

  it("CT-25 / RNF-10: Simulação de falha retorna false sem disparar HTTP; e-mail de teste exige RESEND_API_KEY", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    process.env.SMTP_FAIL_SIMULATION = "true";
    const okFalha = await enviarAvisoNovaSolicitacaoEmail(
      solicitacaoExemplo,
      "dtakeo@gmail.com"
    );
    expect(okFalha).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();

    delete process.env.SMTP_FAIL_SIMULATION;
    const resTesteSemChave = await enviarEmailTeste("dtakeo@gmail.com");
    expect(resTesteSemChave.ok).toBe(false);
    expect(resTesteSemChave.erro).toContain("RESEND_API_KEY");
  });

  it("Envia aviso ao Daniel, confirmação RF-13 ao solicitante e aviso de contato com reply_to via Resend API", async () => {
    process.env.RESEND_API_KEY = "re_live_valid_key";
    process.env.RESEND_FROM_EMAIL =
      "Palestras Daniel Aihara <onboarding@resend.dev>";

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: "email_abc123" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const avisoOk = await enviarAvisoNovaSolicitacaoEmail(
      solicitacaoExemplo,
      "dtakeo@gmail.com"
    );
    const confRes = await enviarConfirmacaoSolicitanteEmail(
      solicitacaoExemplo,
      "dtakeo@gmail.com"
    );
    const contatoRes = await enviarAvisoContatoEmail(
      mensagemContatoExemplo,
      "dtakeo@gmail.com"
    );
    const testeRes = await enviarEmailTeste("dtakeo@gmail.com");

    expect(avisoOk).toBe(true);
    expect(confRes.ok).toBe(true);
    expect(confRes.id).toBe("email_abc123");
    expect(contatoRes.ok).toBe(true);
    expect(testeRes.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(4);

    // Verifica payload do aviso ao Daniel (reply_to = solicitante)
    const bodyAviso = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(bodyAviso.to).toEqual(["dtakeo@gmail.com"]);
    expect(bodyAviso.reply_to).toBe("carla@empresa.com.br");

    // Verifica payload da confirmação ao solicitante (reply_to = Daniel)
    const bodyConf = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(bodyConf.to).toEqual(["carla@empresa.com.br"]);
    expect(bodyConf.reply_to).toBe("dtakeo@gmail.com");

    // Verifica payload do contato (reply_to = remetente do contato)
    const bodyContato = JSON.parse(fetchMock.mock.calls[2][1].body);
    expect(bodyContato.to).toEqual(["dtakeo@gmail.com"]);
    expect(bodyContato.reply_to).toBe("joao@parceiro.com.br");
  });

  it("RNF-10: Tenta até 3 vezes em falhas transitórias 5xx e não repete em erro definitivo 403", async () => {
    process.env.RESEND_API_KEY = "re_live_valid_key";

    const fetchRetry = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: "Internal Server Error",
        text: async () => '{"message":"Temporary error"}',
      })
      .mockRejectedValueOnce(new Error("ECONNRESET"))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ id: "email_after_retry" }),
      });
    vi.stubGlobal("fetch", fetchRetry);

    const resRetry = await enviarEmailTeste("dtakeo@gmail.com");
    expect(resRetry.ok).toBe(true);
    expect(resRetry.tentativas).toBe(3);
    expect(fetchRetry).toHaveBeenCalledTimes(3);

    const fetch403 = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      statusText: "Forbidden",
      text: async () =>
        '{"message":"You can only send testing emails to your own email address."}',
    });
    vi.stubGlobal("fetch", fetch403);

    const res403 = await enviarEmailTeste("externo@outro.com");
    expect(res403.ok).toBe(false);
    expect(res403.tentativas).toBe(1);
    expect(res403.erro).toContain("403");
    expect(fetch403).toHaveBeenCalledTimes(1);
  });

  it("Valida e normaliza emailAvisos ao atualizar configuração do sistema", () => {
    const atualizada = atualizarConfiguracao({
      emailAvisos: "  DTAKEO@GMAIL.COM  ",
    });
    expect(atualizada.emailAvisos).toBe("dtakeo@gmail.com");

    expect(() =>
      atualizarConfiguracao({ emailAvisos: "email-invalido" })
    ).toThrowError(BusinessRuleError);
  });
});
