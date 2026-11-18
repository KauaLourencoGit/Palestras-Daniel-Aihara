import "server-only";

/**
 * Cliente Administrativo e Repositório REST para Supabase (PostgREST).
 *
 * SEGURANÇA EM PRODUÇÃO (Regras 1 e 2):
 * 1. Protegido por `import "server-only"` — o build do Next.js falha imediatamente
 *    se qualquer componente Client ("use client") tentar importar este módulo.
 * 2. A chave `SUPABASE_SERVICE_ROLE_KEY` JAMAIS utiliza o prefixo `NEXT_PUBLIC_`,
 *    permanecendo 100% restrita ao runtime Node.js na Vercel.
 * 3. Implementado via fetch nativo sob demanda (Zero bloat de bundle, zero conexões
 *    WebSocket ociosas de Realtime que consumiriam a cota gratuita do Supabase).
 */

export interface SupabaseEnvConfig {
  url: string;
  serviceRoleKey: string;
  anonKey?: string;
}

export function getSupabaseServerConfig(): SupabaseEnvConfig | null {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();

  if (!url || !serviceRoleKey) {
    return null;
  }

  // Validação defensiva: impede que alguém configure acidentalmente a service_role na variável pública
  if (anonKey && anonKey === serviceRoleKey) {
    console.error(
      "[SECURITY CRITICAL] NEXT_PUBLIC_SUPABASE_ANON_KEY não pode ser idêntica à SUPABASE_SERVICE_ROLE_KEY!"
    );
  }

  return {
    url: url.replace(/\/$/, ""),
    serviceRoleKey,
    anonKey: anonKey || undefined,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseServerConfig() !== null;
}

/**
 * Executa chamada autenticada (Service Role) à API REST / RPC do Supabase
 * exclusivamente a partir do servidor Next.js.
 */
export async function supabaseAdminFetch<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) {
    throw new Error(
      "Supabase não configurado nas variáveis de ambiente do servidor."
    );
  }

  const targetUrl = `${cfg.url}/rest/v1/${endpoint.replace(/^\//, "")}`;
  const res = await fetch(targetUrl, {
    ...options,
    headers: {
      apikey: cfg.serviceRoleKey,
      Authorization: `Bearer ${cfg.serviceRoleKey}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(options.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(
      `[Supabase REST ${res.status}] Falha em ${endpoint}: ${errBody}`
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

/**
 * Invoca a Stored Procedure transacional `alocar_vaga_agenda_atomica` no PostgreSQL (Supabase)
 * garantindo `SELECT ... FOR UPDATE` na linha do dia + constraint `UNIQUE(data, slot)` (D-04).
 */
export async function supabaseAlocarVagaAtomicaRpc(params: {
  solicitacaoId: number;
  protocolo: string;
  organizacao: string;
  dataIso: string;
  tipo: "PRE_RESERVA" | "CONFIRMADA";
  expiraEm: string | null;
  limiteDiario: number;
}): Promise<number> {
  return supabaseAdminFetch<number>("rpc/alocar_vaga_agenda_atomica", {
    method: "POST",
    body: JSON.stringify({
      p_solicitacao_id: params.solicitacaoId,
      p_protocolo: params.protocolo,
      p_organizacao: params.organizacao,
      p_data: params.dataIso,
      p_tipo: params.tipo,
      p_expira_em: params.expiraEm,
      p_limite_diario: params.limiteDiario,
    }),
  });
}
