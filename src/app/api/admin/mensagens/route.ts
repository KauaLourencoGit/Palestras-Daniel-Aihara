import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { listarMensagensContato, marcarMensagemLida } from "@/lib/store";

export async function GET() {
  try {
    await exigirSessaoApi();
    return NextResponse.json(listarMensagensContato());
  } catch (err) {
    return responderErroApi(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await exigirSessaoApi(req);
    const body = await req.json();
    const msg = marcarMensagemLida(Number(body.id));
    return NextResponse.json(msg);
  } catch (err) {
    return responderErroApi(err);
  }
}
