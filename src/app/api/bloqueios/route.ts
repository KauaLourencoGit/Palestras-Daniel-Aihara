import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { criarBloqueioAgenda } from "@/lib/store";

export async function POST(req: NextRequest) {
  try {
    await exigirSessaoApi(req);
    const body = await req.json();
    const bloqueio = await criarBloqueioAgenda({
      data: body.data,
      motivo: body.motivo,
    });
    return NextResponse.json(bloqueio, { status: 201 });
  } catch (err) {
    return responderErroApi(err);
  }
}
