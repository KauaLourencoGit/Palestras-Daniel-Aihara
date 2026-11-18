import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { confirmarPalestra, getTodayIso } from "@/lib/store";
import { obterAcoesDisponiveis } from "@/lib/state-machine";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await exigirSessaoApi(req);
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));

    const atualizada = await confirmarPalestra({
      id: Number(id),
      versao: Number(body.versao ?? 1),
      motivo: body.motivo,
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
