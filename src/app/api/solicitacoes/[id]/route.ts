import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { getTodayIso, obterSolicitacaoPorId } from "@/lib/store";
import { obterAcoesDisponiveis } from "@/lib/state-machine";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await exigirSessaoApi();
    const { id } = await context.params;
    const sol = obterSolicitacaoPorId(Number(id));
    if (!sol) {
      return NextResponse.json(
        { codigo: "NAO_ENCONTRADO", mensagem: "Solicitação não encontrada." },
        { status: 404 }
      );
    }

    const hojeIso = getTodayIso();
    const dataEventoRef = sol.proposta?.dataEvento || sol.dataDesejada;

    return NextResponse.json({
      ...sol,
      pendenteRealizacao: sol.status === "CONFIRMADA" && dataEventoRef <= hojeIso,
      acoesDisponiveis: obterAcoesDisponiveis(sol.status, dataEventoRef, hojeIso),
    });
  } catch (err) {
    return responderErroApi(err);
  }
}
