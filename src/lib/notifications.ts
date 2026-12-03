import "server-only";
import {
  MensagemContato,
  Solicitacao,
  StatusConfiguracaoEmail,
} from "./types";
import { formatarDataBr } from "./state-machine";

/**
 * Integração enxuta (Zero SDK / Fetch Nativo) para:
 * 1. Verificação opcional de Cloudflare Turnstile Anti-Bot (RN-16 / P-07)
 * 2. Notificações de E-mail Transacional via Resend HTTP API Free Tier (RF-12 / RF-13 / RNF-10 / RN-14)
 */

const RESEND_API_URL = "https://api.resend.com/emails";
const DEFAULT_FROM_EMAIL = "Palestras Daniel Aihara <onboarding@resend.dev>";
const DEFAULT_SITE_URL = "https://danielaihara.com.br";
const MAX_TENTATIVAS_ENVIO = 3;

export interface ResultadoEnvioEmail {
  ok: boolean;
  simulado?: boolean;
  id?: string;
  status?: number;
  erro?: string;
  tentativas: number;
}

interface ResendRuntimeConfig {
  apiKey: string | null;
  fromAddress: string;
  siteUrl: string;
  usandoDominioVerificado: boolean;
  modoSimulacaoFalha: boolean;
}

function isPlaceholderEnv(value: string): boolean {
  const upper = value.toUpperCase();
  return (
    !value ||
    upper.startsWith("OPCIONAL_") ||
    upper.startsWith("PREENCHER_") ||
    upper.startsWith("GERAR_") ||
    upper.includes("SEU-DOMINIO-OFICIAL") ||
    upper.includes("SUA_CHAVE")
  );
}

export function getResendConfig(): ResendRuntimeConfig {
  const rawApiKey = (process.env.RESEND_API_KEY || "").trim();
  const apiKey = isPlaceholderEnv(rawApiKey) ? null : rawApiKey;

  const rawFrom = (process.env.RESEND_FROM_EMAIL || "").trim();
  const fromAddress =
    !rawFrom || isPlaceholderEnv(rawFrom) ? DEFAULT_FROM_EMAIL : rawFrom;

  const rawSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  const siteUrl =
    !rawSiteUrl || isPlaceholderEnv(rawSiteUrl)
      ? DEFAULT_SITE_URL
      : rawSiteUrl.replace(/\/$/, "");

  const usandoDominioVerificado = !fromAddress
    .toLowerCase()
    .includes("resend.dev");

  return {
    apiKey,
    fromAddress,
    siteUrl,
    usandoDominioVerificado,
    modoSimulacaoFalha: process.env.SMTP_FAIL_SIMULATION === "true",
  };
}

export function obterStatusConfiguracaoEmail(): StatusConfiguracaoEmail {
  const cfg = getResendConfig();
  return {
    provedor: "resend",
    configurado: Boolean(cfg.apiKey),
    remetente: cfg.fromAddress,
    usandoDominioVerificado: cfg.usandoDominioVerificado,
    modoSimulacaoFalha: cfg.modoSimulacaoFalha,
  };
}

export function escapeHtml(texto: string | null | undefined): string {
  if (!texto) return "";
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatarFormatoPalestra(formato: Solicitacao["formato"]): string {
  if (formato === "PRESENCIAL") return "Presencial";
  if (formato === "ONLINE") return "Online";
  return "Híbrido";
}

function esperar(ms: number): Promise<void> {
  if (ms <= 0 || process.env.NODE_ENV === "test") {
    return Promise.resolve();
  }
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function validarCloudflareTurnstile(
  token: string | undefined | null,
  ip: string
): Promise<boolean> {
  const secretKey = (process.env.TURNSTILE_SECRET_KEY || "").trim();
  // Se a chave não estiver configurada no ambiente, opera apenas com Honeypot + RateLimit
  if (!secretKey || isPlaceholderEnv(secretKey)) {
    return true;
  }
  if (!token) {
    return false;
  }

  try {
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          secret: secretKey,
          response: token,
          remoteip: ip,
        }),
      }
    );
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    // Fail-open defensivo caso a API da Cloudflare oscile, evitando perder pedido real (OBJ-01)
    return true;
  }
}

async function enviarEmailResend(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  contextoLog: string;
}): Promise<ResultadoEnvioEmail> {
  const cfg = getResendConfig();

  if (cfg.modoSimulacaoFalha) {
    return {
      ok: false,
      erro: "Envio desativado por SMTP_FAIL_SIMULATION=true.",
      tentativas: 0,
    };
  }

  const destinatario = (params.to || "").trim();
  if (!destinatario || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destinatario)) {
    return {
      ok: false,
      erro: "Endereço de e-mail de destino inválido.",
      tentativas: 0,
    };
  }

  if (!cfg.apiKey) {
    // Sem RESEND_API_KEY configurada (ex.: dev/homologação), não bloqueia o fluxo
    return {
      ok: true,
      simulado: true,
      tentativas: 0,
    };
  }

  const payload: Record<string, unknown> = {
    from: cfg.fromAddress,
    to: [destinatario],
    subject: params.subject,
    html: params.html,
    text: params.text,
  };
  if (params.replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(params.replyTo.trim())) {
    payload.reply_to = params.replyTo.trim();
  }

  let ultimoErro = "Falha desconhecida ao enviar e-mail via Resend.";
  let ultimoStatus: number | undefined;

  // RNF-10: até 3 tentativas em caso de erro de rede ou instabilidade 5xx/429
  for (let tentativa = 1; tentativa <= MAX_TENTATIVAS_ENVIO; tentativa++) {
    try {
      const res = await fetch(RESEND_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      ultimoStatus = res.status;

      if (res.ok) {
        const data = (await res.json().catch(() => ({}))) as { id?: string };
        return {
          ok: true,
          id: data.id,
          status: res.status,
          tentativas: tentativa,
        };
      }

      const rawBody = await res.text().catch(() => "");
      let mensagemResend = rawBody;
      try {
        const parsed = JSON.parse(rawBody) as { message?: string; name?: string };
        if (parsed.message) mensagemResend = parsed.message;
      } catch {
        // mantém texto bruto
      }

      ultimoErro = `Resend HTTP ${res.status}: ${mensagemResend || res.statusText}`;

      // Erros 4xx (exceto 429 rate-limit) são definitivos (chave inválida, domínio não verificado, sandbox)
      const deveTentarNovamente = res.status === 429 || res.status >= 500;
      if (!deveTentarNovamente) {
        console.warn(`[EMAIL:${params.contextoLog}] ${ultimoErro}`);
        return {
          ok: false,
          status: res.status,
          erro: ultimoErro,
          tentativas: tentativa,
        };
      }
    } catch (err) {
      ultimoErro =
        err instanceof Error ? err.message : "Erro de rede ao conectar ao Resend.";
    }

    if (tentativa < MAX_TENTATIVAS_ENVIO) {
      await esperar(tentativa * 250);
    }
  }

  console.error(
    `[EMAIL:${params.contextoLog}] Falha após ${MAX_TENTATIVAS_ENVIO} tentativas: ${ultimoErro}`
  );
  return {
    ok: false,
    status: ultimoStatus,
    erro: ultimoErro,
    tentativas: MAX_TENTATIVAS_ENVIO,
  };
}

/**
 * Monta o conteúdo do e-mail de aviso ao Daniel (RF-12 / RN-14).
 * Jamais inclui campos internos de valor da proposta.
 */
export function montarEmailAvisoSolicitacao(
  solicitacao: Solicitacao,
  siteUrl: string
): { subject: string; html: string; text: string } {
  const formatoLabel = formatarFormatoPalestra(solicitacao.formato);
  const dataDesejadaBr = formatarDataBr(solicitacao.dataDesejada);
  const dataAltBr = solicitacao.dataAlternativa
    ? formatarDataBr(solicitacao.dataAlternativa)
    : null;
  const adminUrl = `${siteUrl.replace(/\/$/, "")}/admin`;

  const subject = `[${solicitacao.protocolo}] Nova solicitação de palestra — ${solicitacao.organizacao}`;

  const linhasTabela: Array<[string, string]> = [
    ["Protocolo", solicitacao.protocolo],
    ["Organização", solicitacao.organizacao],
    ["Responsável", `${solicitacao.nomeContato} (${solicitacao.email})`],
  ];
  if (solicitacao.telefone) {
    linhasTabela.push(["Telefone / WhatsApp", solicitacao.telefone]);
  }
  linhasTabela.push([
    "Data Desejada",
    `${dataDesejadaBr} · ${formatoLabel}`,
  ]);
  if (dataAltBr) {
    linhasTabela.push(["Data Alternativa", dataAltBr]);
  }
  linhasTabela.push([
    "Localidade",
    `${solicitacao.cidade}/${solicitacao.estado}`,
  ]);
  linhasTabela.push(["Tema", solicitacao.temaTitulo]);
  linhasTabela.push(["Perfil do Público", solicitacao.perfilPublico]);
  if (solicitacao.publicoEstimado) {
    linhasTabela.push([
      "Público Estimado",
      `${solicitacao.publicoEstimado} participantes`,
    ]);
  }

  const rowsHtml = linhasTabela
    .map(
      ([label, valor]) => `
        <tr>
          <td style="padding: 7px 12px 7px 0; color: #4b524d; vertical-align: top; white-space: nowrap;"><strong>${escapeHtml(label)}:</strong></td>
          <td style="padding: 7px 0; color: #151816;">${escapeHtml(valor)}</td>
        </tr>`
    )
    .join("");

  const mensagemHtml = solicitacao.mensagem
    ? `
      <div style="margin-top: 16px; padding: 14px; background: #f4f1ea; border-left: 3px solid #0d3829; font-family: sans-serif; font-size: 14px; color: #151816; white-space: pre-wrap;">
        <strong style="display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #0d3829; margin-bottom: 6px;">Observações do Contratante</strong>
        ${escapeHtml(solicitacao.mensagem)}
      </div>`
    : "";

  const html = `
    <div style="font-family: Georgia, serif; color: #151816; max-width: 620px; border: 1px solid #d4cdbc; padding: 26px; background: #fcfbf8;">
      <p style="font-family: monospace; font-size: 12px; color: #0d3829; text-transform: uppercase; letter-spacing: 0.06em; margin: 0 0 8px;">
        Nova Solicitação de Palestra · Protocolo ${escapeHtml(solicitacao.protocolo)}
      </p>
      <h1 style="font-size: 22px; margin: 0 0 18px; color: #151816;">${escapeHtml(solicitacao.organizacao)}</h1>
      <table style="width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 14px;">
        ${rowsHtml}
      </table>
      ${mensagemHtml}
      <p style="margin-top: 22px; margin-bottom: 10px;">
        <a href="${escapeHtml(adminUrl)}" style="display: inline-block; background: #0d3829; color: #ffffff; text-decoration: none; padding: 11px 20px; font-family: sans-serif; font-size: 13px; font-weight: bold;">
          Abrir Mesa Operacional
        </a>
      </p>
      <p style="font-family: sans-serif; font-size: 12px; color: #5b635e; margin-top: 16px; border-top: 1px solid #e5dfd2; padding-top: 12px;">
        Dica: você pode clicar diretamente em <strong>Responder</strong> neste e-mail para falar com ${escapeHtml(solicitacao.nomeContato)}.
      </p>
    </div>
  `;

  const textLines = [
    `NOVA SOLICITAÇÃO DE PALESTRA — PROTOCOLO ${solicitacao.protocolo}`,
    "",
    ...linhasTabela.map(([label, valor]) => `${label}: ${valor}`),
    ...(solicitacao.mensagem
      ? ["", "Observações do Contratante:", solicitacao.mensagem]
      : []),
    "",
    `Abrir Mesa Operacional: ${adminUrl}`,
  ];

  return { subject, html, text: textLines.join("\n") };
}

/**
 * Monta o e-mail de confirmação automática para o solicitante (RF-13 / RN-14 / CT-22).
 * Estritamente sem valores de proposta ou informações de outras solicitações.
 */
export function montarEmailConfirmacaoSolicitante(
  solicitacao: Solicitacao,
  siteUrl: string
): { subject: string; html: string; text: string } {
  const formatoLabel = formatarFormatoPalestra(solicitacao.formato);
  const dataDesejadaBr = formatarDataBr(solicitacao.dataDesejada);
  const cleanSiteUrl = siteUrl.replace(/\/$/, "");

  const subject = `[${solicitacao.protocolo}] Recebemos sua solicitação de palestra — Daniel Takeo Aihara`;

  const html = `
    <div style="font-family: Georgia, serif; color: #151816; max-width: 620px; border: 1px solid #d4cdbc; padding: 26px; background: #fcfbf8;">
      <p style="font-family: monospace; font-size: 12px; color: #0d3829; text-transform: uppercase; letter-spacing: 0.06em; margin: 0 0 8px;">
        Comprovante de Solicitação · Protocolo ${escapeHtml(solicitacao.protocolo)}
      </p>
      <h1 style="font-size: 22px; margin: 0 0 14px; color: #151816;">Olá, ${escapeHtml(solicitacao.nomeContato)}!</h1>
      <p style="font-family: sans-serif; font-size: 14px; line-height: 1.6; color: #2b312d; margin: 0 0 18px;">
        Recebemos sua solicitação de palestra para <strong>${escapeHtml(solicitacao.organizacao)}</strong>.
        Daniel Takeo Aihara vai analisar a disponibilidade de agenda e responder por este e-mail com a proposta sob medida.
      </p>
      <table style="width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 14px; background: #f4f1ea; border: 1px solid #e5dfd2;">
        <tr>
          <td style="padding: 8px 12px; color: #4b524d;"><strong>Protocolo:</strong></td>
          <td style="padding: 8px 12px; font-family: monospace; font-weight: bold;">${escapeHtml(solicitacao.protocolo)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; color: #4b524d;"><strong>Tema:</strong></td>
          <td style="padding: 8px 12px;">${escapeHtml(solicitacao.temaTitulo)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; color: #4b524d;"><strong>Data Desejada:</strong></td>
          <td style="padding: 8px 12px;">${escapeHtml(dataDesejadaBr)} · ${escapeHtml(formatoLabel)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; color: #4b524d;"><strong>Localidade:</strong></td>
          <td style="padding: 8px 12px;">${escapeHtml(solicitacao.cidade)}/${escapeHtml(solicitacao.estado)}</td>
        </tr>
      </table>
      <p style="font-family: sans-serif; font-size: 13px; line-height: 1.5; color: #4b524d; margin: 18px 0 0;">
        <strong>Importante:</strong> o envio desta solicitação gera o protocolo de atendimento, mas a data só fica garantida após a confirmação formal da proposta.
      </p>
      <p style="font-family: sans-serif; font-size: 12px; color: #5b635e; margin-top: 20px; border-top: 1px solid #e5dfd2; padding-top: 12px;">
        Daniel Takeo Aihara · Educação Financeira &amp; Palestras<br />
        <a href="${escapeHtml(cleanSiteUrl)}" style="color: #0d3829;">${escapeHtml(cleanSiteUrl)}</a>
      </p>
    </div>
  `;

  const text = [
    `Olá, ${solicitacao.nomeContato}!`,
    "",
    `Recebemos sua solicitação de palestra para ${solicitacao.organizacao}.`,
    "Daniel Takeo Aihara vai analisar a disponibilidade de agenda e responder por este e-mail.",
    "",
    `Protocolo: ${solicitacao.protocolo}`,
    `Tema: ${solicitacao.temaTitulo}`,
    `Data Desejada: ${dataDesejadaBr} (${formatoLabel})`,
    `Localidade: ${solicitacao.cidade}/${solicitacao.estado}`,
    "",
    "Importante: a data só fica garantida após a confirmação formal da proposta.",
    "",
    `Daniel Takeo Aihara — ${cleanSiteUrl}`,
  ].join("\n");

  return { subject, html, text };
}

/**
 * Monta o e-mail de aviso ao Daniel para mensagens enviadas pelo formulário /contato.
 */
export function montarEmailAvisoContato(
  mensagem: MensagemContato,
  siteUrl: string
): { subject: string; html: string; text: string } {
  const adminUrl = `${siteUrl.replace(/\/$/, "")}/admin`;
  const subject = `[Contato] ${mensagem.assunto} — ${mensagem.nome}`;

  const html = `
    <div style="font-family: Georgia, serif; color: #151816; max-width: 620px; border: 1px solid #d4cdbc; padding: 26px; background: #fcfbf8;">
      <p style="font-family: monospace; font-size: 12px; color: #0d3829; text-transform: uppercase; letter-spacing: 0.06em; margin: 0 0 8px;">
        Nova Mensagem de Contato Geral
      </p>
      <h1 style="font-size: 20px; margin: 0 0 16px; color: #151816;">${escapeHtml(mensagem.assunto)}</h1>
      <table style="width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 14px;">
        <tr>
          <td style="padding: 6px 12px 6px 0; color: #4b524d;"><strong>Nome:</strong></td>
          <td style="padding: 6px 0;">${escapeHtml(mensagem.nome)}</td>
        </tr>
        <tr>
          <td style="padding: 6px 12px 6px 0; color: #4b524d;"><strong>E-mail:</strong></td>
          <td style="padding: 6px 0;">${escapeHtml(mensagem.email)}</td>
        </tr>
      </table>
      <div style="margin-top: 16px; padding: 14px; background: #f4f1ea; border-left: 3px solid #0d3829; font-family: sans-serif; font-size: 14px; color: #151816; white-space: pre-wrap;">
        ${escapeHtml(mensagem.mensagem)}
      </div>
      <p style="margin-top: 20px;">
        <a href="${escapeHtml(adminUrl)}" style="display: inline-block; background: #0d3829; color: #ffffff; text-decoration: none; padding: 10px 18px; font-family: sans-serif; font-size: 13px; font-weight: bold;">
          Abrir Mesa Operacional
        </a>
      </p>
      <p style="font-family: sans-serif; font-size: 12px; color: #5b635e; margin-top: 16px; border-top: 1px solid #e5dfd2; padding-top: 12px;">
        Você pode responder diretamente a este e-mail para falar com ${escapeHtml(mensagem.nome)}.
      </p>
    </div>
  `;

  const text = [
    `NOVA MENSAGEM DE CONTATO — ${mensagem.assunto}`,
    "",
    `Nome: ${mensagem.nome}`,
    `E-mail: ${mensagem.email}`,
    "",
    "Mensagem:",
    mensagem.mensagem,
    "",
    `Abrir Mesa Operacional: ${adminUrl}`,
  ].join("\n");

  return { subject, html, text };
}

/**
 * RF-12 / RNF-10 / RN-14:
 * Envia aviso por e-mail ao Daniel a cada nova solicitação via Resend HTTP API (Plano Gratuito).
 * - Nunca inclui campos internos de valor da proposta (RN-14).
 * - Falha no envio não desfaz nem impede o registro da solicitação (RNF-10).
 */
export async function enviarAvisoNovaSolicitacaoEmail(
  solicitacao: Solicitacao,
  emailDestino: string
): Promise<boolean> {
  const cfg = getResendConfig();
  const { subject, html, text } = montarEmailAvisoSolicitacao(
    solicitacao,
    cfg.siteUrl
  );

  const resultado = await enviarEmailResend({
    to: emailDestino,
    replyTo: solicitacao.email,
    subject,
    html,
    text,
    contextoLog: `AVISO_SOLICITACAO_${solicitacao.protocolo}`,
  });

  return resultado.ok;
}

/**
 * RF-13 / RN-14:
 * Envia confirmação automática de protocolo ao solicitante (sem valores).
 * Observação Resend Free Tier: sem domínio próprio verificado (`onboarding@resend.dev`),
 * o Resend só entrega para o próprio e-mail dono da conta. Nesse caso a falha é registrada
 * apenas em log e nunca afeta o registro do pedido.
 */
export async function enviarConfirmacaoSolicitanteEmail(
  solicitacao: Solicitacao,
  emailRespostaDaniel?: string
): Promise<ResultadoEnvioEmail> {
  const cfg = getResendConfig();
  const { subject, html, text } = montarEmailConfirmacaoSolicitante(
    solicitacao,
    cfg.siteUrl
  );

  return enviarEmailResend({
    to: solicitacao.email,
    replyTo: emailRespostaDaniel,
    subject,
    html,
    text,
    contextoLog: `CONFIRMACAO_SOLICITANTE_${solicitacao.protocolo}`,
  });
}

/**
 * Envia aviso por e-mail ao Daniel quando um visitante envia uma mensagem em /contato.
 */
export async function enviarAvisoContatoEmail(
  mensagem: MensagemContato,
  emailDestino: string
): Promise<ResultadoEnvioEmail> {
  const cfg = getResendConfig();
  const { subject, html, text } = montarEmailAvisoContato(
    mensagem,
    cfg.siteUrl
  );

  return enviarEmailResend({
    to: emailDestino,
    replyTo: mensagem.email,
    subject,
    html,
    text,
    contextoLog: `AVISO_CONTATO_${mensagem.id}`,
  });
}

/**
 * Envia um e-mail de teste disparado pela Mesa Operacional para validar a entrega no Resend.
 */
export async function enviarEmailTeste(
  emailDestino: string
): Promise<ResultadoEnvioEmail> {
  const cfg = getResendConfig();
  if (!cfg.apiKey) {
    return {
      ok: false,
      erro: "A variável RESEND_API_KEY ainda não está configurada no ambiente do servidor (.env / Vercel).",
      tentativas: 0,
    };
  }

  const agoraBr = new Date().toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });
  const adminUrl = `${cfg.siteUrl.replace(/\/$/, "")}/admin`;

  const html = `
    <div style="font-family: Georgia, serif; color: #151816; max-width: 600px; border: 1px solid #d4cdbc; padding: 24px; background: #fcfbf8;">
      <p style="font-family: monospace; font-size: 12px; color: #0d3829; text-transform: uppercase; margin: 0 0 8px;">
        Teste de Notificação · Resend Ativo
      </p>
      <h1 style="font-size: 20px; margin: 0 0 12px;">Configuração de e-mail validada com sucesso</h1>
      <p style="font-family: sans-serif; font-size: 14px; line-height: 1.6; color: #2b312d;">
        Este é um e-mail de teste disparado pela Mesa Operacional da plataforma de palestras de
        <strong>Daniel Takeo Aihara</strong>.
      </p>
      <p style="font-family: monospace; font-size: 12px; color: #4b524d;">
        Destino: ${escapeHtml(emailDestino)}<br />
        Remetente: ${escapeHtml(cfg.fromAddress)}<br />
        Data/Hora (Brasília): ${escapeHtml(agoraBr)}
      </p>
      <p style="margin-top: 18px;">
        <a href="${escapeHtml(adminUrl)}" style="display: inline-block; background: #0d3829; color: #ffffff; text-decoration: none; padding: 10px 18px; font-family: sans-serif; font-size: 13px; font-weight: bold;">
          Voltar à Mesa Operacional
        </a>
      </p>
    </div>
  `;

  const text = [
    "TESTE DE NOTIFICAÇÃO — PLATAFORMA DANIEL TAKEO AIHARA",
    "",
    "Configuração de e-mail validada com sucesso.",
    `Destino: ${emailDestino}`,
    `Remetente: ${cfg.fromAddress}`,
    `Data/Hora (Brasília): ${agoraBr}`,
    `Mesa Operacional: ${adminUrl}`,
  ].join("\n");

  return enviarEmailResend({
    to: emailDestino,
    subject: "[Teste] Notificações de Palestras — Daniel Takeo Aihara",
    html,
    text,
    contextoLog: "TESTE_ADMIN",
  });
}
