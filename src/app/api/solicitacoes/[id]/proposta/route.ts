import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { getTodayIso, registrarProposta } from "@/lib/store";
import { obterAcoesDisponiveis } from "@/lib/state-machine";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await exigirSessaoApi(req);
    const { id } = await context.params;
    const body = await req.json();

    const atualizada = await registrarProposta({
      id: Number(id),
      versao: Number(body.versao ?? 1),
      dataEvento: body.dataEvento,
      horario: body.horario,
      valorCentavos:
        body.valorCentavos !== undefined && body.valorCentavos !== ""
          ? Number(body.valorCentavos)
          : null,
      observacao: body.observacao,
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
