import "server-only";
import { Solicitacao } from "./types";
import { formatarDataBr } from "./state-machine";

/**
 * Integração enxuta (Zero SDK / Fetch Nativo) para:
 * 1. Verificação opcional de Cloudflare Turnstile Anti-Bot (RN-16 / P-07)
 * 2. Notificação de E-mail Transacional via Resend HTTP API Free Tier (RF-12 / RNF-10 / RN-14)
 */

export async function validarCloudflareTurnstile(
  token: string | undefined | null,
  ip: string
): Promise<boolean> {
  const secretKey = (process.env.TURNSTILE_SECRET_KEY || "").trim();
  // Se a chave não estiver configurada no ambiente, opera apenas com Honeypot + RateLimit
  if (!secretKey) {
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
  if (process.env.SMTP_FAIL_SIMULATION === "true") {
    return false;
  }

  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!resendApiKey) {
    // Sem chave configurada em dev/homologação, simula sucesso sem erro externo
    return true;
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://danielaihara.com.br";
  const fromAddress =
    process.env.RESEND_FROM_EMAIL ||
    "Palestras Daniel Aihara <onboarding@resend.dev>";

  const html = `
    <div style="font-family: Georgia, serif; color: #151816; max-width: 600px; border: 1px solid #d4cdbc; padding: 24px; background: #fcfbf8;">
      <p style="font-family: monospace; font-size: 12px; color: #0d3829; text-transform: uppercase; margin: 0 0 8px;">
        Nova Solicitação de Palestra · Protocolo ${solicitacao.protocolo}
      </p>
      <h1 style="font-size: 22px; margin: 0 0 16px;">${solicitacao.organizacao}</h1>
      <table style="width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 14px;">
        <tr>
          <td style="padding: 6px 0; color: #4b524d;"><strong>Protocolo:</strong></td>
          <td style="padding: 6px 0;">${solicitacao.protocolo}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #4b524d;"><strong>Responsável:</strong></td>
          <td style="padding: 6px 0;">${solicitacao.nomeContato} (${solicitacao.email})</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #4b524d;"><strong>Data Desejada:</strong></td>
          <td style="padding: 6px 0;">${formatarDataBr(solicitacao.dataDesejada)} · ${solicitacao.formato}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #4b524d;"><strong>Localidade:</strong></td>
          <td style="padding: 6px 0;">${solicitacao.cidade}/${solicitacao.estado}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #4b524d;"><strong>Tema:</strong></td>
          <td style="padding: 6px 0;">${solicitacao.temaTitulo}</td>
        </tr>
      </table>
      <p style="margin-top: 20px;">
        <a href="${siteUrl}/admin" style="display: inline-block; background: #0d3829; color: #ffffff; text-decoration: none; padding: 10px 18px; font-family: sans-serif; font-size: 13px; font-weight: bold;">
          Abrir Mesa Operacional
        </a>
      </p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [emailDestino],
        subject: `[${solicitacao.protocolo}] Nova solicitação — ${solicitacao.organizacao}`,
        html,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
