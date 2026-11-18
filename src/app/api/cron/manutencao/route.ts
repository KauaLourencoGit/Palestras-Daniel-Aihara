import { NextRequest, NextResponse } from "next/server";
import {
  aplicarRetencaoLgpd24Meses,
  expirarPreReservasVencidas,
  getNow,
} from "@/lib/store";
import {
  isSupabaseConfigured,
  supabaseAdminFetch,
} from "@/lib/supabase-server";

/**
 * Rota de Manutenção Automatizada (Vercel Cron Job — Plano Hobby Gratuito):
 * 1. Expira pré-reservas vencidas (RN-07 / RF-25).
 * 2. Aplica retenção e anonimização LGPD de 24 meses (RN-17 / RF-30).
 * 3. Executa heartbeat leve no Supabase para impedir que o projeto Free Tier pause por inatividade de 7 dias.
 */
export async function GET(req: NextRequest) {
  const cronSecret = (process.env.CRON_SECRET || "").trim();
  const authHeader = req.headers.get("authorization");

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      {
        codigo: "NAO_AUTORIZADO",
        mensagem: "Token CRON_SECRET inválido ou ausente.",
      },
      { status: 401 }
    );
  }

  const preReservasExpiradas = expirarPreReservasVencidas();
  const solicitacoesAnonimizadas = aplicarRetencaoLgpd24Meses();

  let supabaseKeepAlive: "ativo" | "nao_configurado" | "erro" =
    "nao_configurado";

  if (isSupabaseConfigured()) {
    try {
      await supabaseAdminFetch("configuracao_sistema?select=id&limit=1", {
        method: "GET",
      });
      supabaseKeepAlive = "ativo";
    } catch {
      supabaseKeepAlive = "erro";
    }
  }

  return NextResponse.json({
    ok: true,
    executadoEm: getNow().toISOString(),
    preReservasExpiradas,
    solicitacoesAnonimizadasLgpd: solicitacoesAnonimizadas,
    supabaseKeepAlive,
  });
}
