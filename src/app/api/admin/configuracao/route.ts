import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { atualizarConfiguracao, getStore } from "@/lib/store";

export async function GET() {
  try {
    await exigirSessaoApi();
    return NextResponse.json(getStore().configuracao);
  } catch (err) {
    return responderErroApi(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await exigirSessaoApi(req);
    const body = await req.json();
    const cfg = atualizarConfiguracao(body);
    return NextResponse.json(cfg);
  } catch (err) {
    return responderErroApi(err);
  }
}
