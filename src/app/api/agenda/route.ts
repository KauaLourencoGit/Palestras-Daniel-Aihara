import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { obterAgendaMensal } from "@/lib/store";

export async function GET(req: NextRequest) {
  try {
    await exigirSessaoApi();
    const { searchParams } = new URL(req.url);
    const mes = searchParams.get("mes") || undefined;
    const agenda = obterAgendaMensal(mes);
    return NextResponse.json(agenda);
  } catch (err) {
    return responderErroApi(err);
  }
}
