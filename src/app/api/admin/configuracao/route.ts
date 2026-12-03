import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { atualizarConfiguracao, getStore } from "@/lib/store";
import { obterStatusConfiguracaoEmail } from "@/lib/notifications";

export async function GET() {
  try {
    await exigirSessaoApi();
    return NextResponse.json({
      ...getStore().configuracao,
      statusEmail: obterStatusConfiguracaoEmail(),
    });
  } catch (err) {
    return responderErroApi(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await exigirSessaoApi(req);
    const body = await req.json();
    const cfg = atualizarConfiguracao(body);
    return NextResponse.json({
      ...cfg,
      statusEmail: obterStatusConfiguracaoEmail(),
    });
  } catch (err) {
    return responderErroApi(err);
  }
}
