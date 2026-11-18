import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { executarAcaoSolicitacao, getTodayIso } from "@/lib/store";
import { obterAcoesDisponiveis } from "@/lib/state-machine";
import { AcaoSolicitacao } from "@/lib/types";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string; acao: string }> }
) {
  try {
    await exigirSessaoApi(req);
    const { id, acao } = await context.params;
    const body = await req.json().catch(() => ({}));

    const atualizada = await executarAcaoSolicitacao({
      id: Number(id),
      versao: Number(body.versao ?? 1),
      acao: acao as AcaoSolicitacao,
      motivo: body.motivo,
      autor: "DANIEL",
    });

    const hojeIso = getTodayIso();
    const dataEventoRef =
      atualizada.proposta?.dataEvento || atualizada.dataDesejada;

    return NextResponse.json({
      ...atualizada,
      acoesDisponiveis: obterAcoesDisponiveis(
        atualizada.status,
        dataEventoRef,
        hojeIso
      ),
    });
  } catch (err) {
    return responderErroApi(err);
  }
}
