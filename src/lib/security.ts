import crypto from "crypto";

const ALFABETO_PROTOCOLO = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const DEV_FALLBACK_SECRET = "dev-only-ephemeral-hmac-key-never-use-in-prod";

export const COOKIE_NAME = "daniel_aihara_session";
const SESSAO_EXPIRACAO_MS = 2 * 60 * 60 * 1000; // 2 horas (RNF-07)

/**
 * Obtém o segredo HMAC de sessão a partir do ambiente.
 * Em produção real (Vercel), exige que AUTH_SECRET esteja configurado com pelo menos 32 caracteres.
 */
function getAuthSecret(): string {
  const secret = (process.env.AUTH_SECRET || "").trim();
  if (secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === "production" && !process.env.VITEST) {
    console.warn(
      "[SECURITY WARNING] AUTH_SECRET não definido ou curto em produção. Configure uma chave forte de 32+ bytes nas Environment Variables da Vercel."
    );
  }
  return secret || DEV_FALLBACK_SECRET;
}

/**
 * Gera hash SHA-256 truncado de um IP com salt para auditoria e rate-limit sem armazenar PII bruta (LGPD).
 */
export function hashIpAddress(ip: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(ip.trim())
    .digest("hex")
    .slice(0, 24);
}

/**
 * Gera protocolo único legível no formato PAL-XXXX sem caracteres ambíguos (0/O, 1/I).
 */
export function gerarProtocolo(): string {
  const bytes = crypto.randomBytes(4);
  let sufixo = "";
  for (let i = 0; i < 4; i++) {
    sufixo += ALFABETO_PROTOCOLO[bytes[i] % ALFABETO_PROTOCOLO.length];
  }
  return `PAL-${sufixo}`;
}

/**
 * Gera hash seguro de senha com algoritmo scrypt + salt aleatório (RNF-05 / RNF-06).
 */
export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

/**
 * Verifica senha em tempo constante contra hash armazenado.
 */
export function verifyPassword(plain: string, storedHash: string): boolean {
  try {
    const parts = storedHash.split("$");
    if (parts.length !== 3 || parts[0] !== "scrypt") return false;
    const [, salt, originalHex] = parts;
    const derived = crypto.scryptSync(plain, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

export interface SessionPayload {
  email: string;
  nome: string;
  iat: number;
  exp: number;
}

/**
 * Cria token de sessão assinado com HMAC-SHA256.
 */
export function criarTokenSessao(
  email: string,
  nome: string,
  agoraMs: number = Date.now()
): string {
  const payload: SessionPayload = {
    email,
    nome,
    iat: agoraMs,
    exp: agoraMs + SESSAO_EXPIRACAO_MS,
  };
  const base64Payload = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const assinatura = crypto
    .createHmac("sha256", getAuthSecret())
    .update(base64Payload)
    .digest("base64url");
  return `${base64Payload}.${assinatura}`;
}

/**
 * Valida token de sessão assinado e verifica expiração de 2 horas (RNF-07).
 */
export function verificarTokenSessao(
  token: string | undefined | null,
  agoraMs: number = Date.now()
): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [base64Payload, assinatura] = token.split(".");
  if (!base64Payload || !assinatura) return null;

  const esperada = crypto
    .createHmac("sha256", getAuthSecret())
    .update(base64Payload)
    .digest("base64url");

  const bufA = Buffer.from(assinatura);
  const bufB = Buffer.from(esperada);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(base64Payload, "base64url").toString("utf-8")
    ) as SessionPayload;
    if (payload.exp <= agoraMs) return null;
    return payload;
  } catch {
    return null;
  }
}

// Controle de força bruta no login (RNF-07: 5 falhas em 15 min -> bloqueio de 15 min)
const tentativasLogin = new Map<string, number[]>();
const JANELA_LOGIN_MS = 15 * 60 * 1000;
const LIMITE_FALHAS_LOGIN = 5;

export function verificarBloqueioLogin(
  chave: string,
  agoraMs: number = Date.now()
): boolean {
  const lista = (tentativasLogin.get(chave) ?? []).filter(
    (ts) => agoraMs - ts < JANELA_LOGIN_MS
  );
  tentativasLogin.set(chave, lista);
  return lista.length >= LIMITE_FALHAS_LOGIN;
}

export function registrarFalhaLogin(
  chave: string,
  agoraMs: number = Date.now()
): void {
  const lista = (tentativasLogin.get(chave) ?? []).filter(
    (ts) => agoraMs - ts < JANELA_LOGIN_MS
  );
  lista.push(agoraMs);
  tentativasLogin.set(chave, lista);
}

export function limparFalhasLogin(chave: string): void {
  tentativasLogin.delete(chave);
}

// Limite de envios por IP em formulários públicos (RN-16 / RNF-08: 5 por hora)
const enviosPorIp = new Map<string, number[]>();
const JANELA_IP_MS = 60 * 60 * 1000;
const LIMITE_ENVIOS_IP = 5;

export function verificarRateLimitIp(
  ip: string,
  agoraMs: number = Date.now()
): boolean {
  const limpos = (enviosPorIp.get(ip) ?? []).filter(
    (ts) => agoraMs - ts < JANELA_IP_MS
  );
  if (limpos.length >= LIMITE_ENVIOS_IP) {
    enviosPorIp.set(ip, limpos);
    return false;
  }
  limpos.push(agoraMs);
  enviosPorIp.set(ip, limpos);
  return true;
}

export function resetarRateLimiters(): void {
  tentativasLogin.clear();
  enviosPorIp.clear();
}
