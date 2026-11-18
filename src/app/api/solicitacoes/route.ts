import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { getTodayIso, listarSolicitacoes } from "@/lib/store";
import { obterAcoesDisponiveis } from "@/lib/state-machine";

export async function GET(req: NextRequest) {
  try {
    await exigirSessaoApi();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "ABERTAS";
    const busca = searchParams.get("busca") || "";
    const ordem = searchParams.get("ordem") || "criado_desc";

    const { solicitacoes, totais } = listarSolicitacoes({ status, busca, ordem });
    const hojeIso = getTodayIso();

    const enriquecidas = solicitacoes.map((s) => ({
      ...s,
      pendenteRealizacao:
        s.status === "CONFIRMADA" &&
        (s.proposta?.dataEvento || s.dataDesejada) <= hojeIso,
      acoesDisponiveis: obterAcoesDisponiveis(
        s.status,
        s.proposta?.dataEvento || s.dataDesejada,
        hojeIso
      ),
    }));

    return NextResponse.json({
      solicitacoes: enriquecidas,
      totais,
      hoje: hojeIso,
    });
  } catch (err) {
    return responderErroApi(err);
  }
}
