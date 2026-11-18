import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_NAME,
  SessionPayload,
  verificarTokenSessao,
} from "./security";
import { BusinessRuleError } from "./state-machine";

export async function obterSessaoServidor(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verificarTokenSessao(token);
}

/**
 * Valida sessão administrativa e verifica cabeçalhos Origin/Host contra CSRF (RNF-06).
 */
export async function exigirSessaoApi(req?: NextRequest): Promise<SessionPayload> {
  if (req && req.method !== "GET" && req.method !== "HEAD") {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          throw new BusinessRuleError(
            "CSRF_BLOQUEADO",
            "Origem da requisição inválida (proteção CSRF ativa).",
            403
          );
        }
      } catch (e) {
        if (e instanceof BusinessRuleError) throw e;
      }
    }
  }

  const sessao = await obterSessaoServidor();
  if (!sessao) {
    throw new BusinessRuleError(
      "NAO_AUTENTICADO",
      "Sessão inválida ou expirada. Faça login novamente no painel.",
      401
    );
  }
  return sessao;
}

export function responderErroApi(err: unknown): NextResponse {
  if (err instanceof BusinessRuleError) {
    return NextResponse.json(
      {
        codigo: err.codigo,
        mensagem: err.mensagem,
        detalhes: err.detalhes,
      },
      { status: err.statusHttp }
    );
  }
  console.error("[API Error]", err);
  return NextResponse.json(
    {
      codigo: "ERRO_INTERNO",
      mensagem: "Não foi possível concluir a operação no servidor.",
      detalhes: {},
    },
    { status: 500 }
  );
}
