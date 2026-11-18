import { NextRequest, NextResponse } from "next/server";
import { registrarMensagemContato } from "@/lib/store";
import { responderErroApi } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

    const msg = registrarMensagemContato(
      {
        nome: body.nome,
        email: body.email,
        assunto: body.assunto,
        mensagem: body.mensagem,
        website: body.website,
      },
      ip
    );

    return NextResponse.json(
      {
        id: msg.id,
        mensagem: "Mensagem recebida com sucesso. Retornaremos pelo e-mail informado.",
      },
      { status: 201 }
    );
  } catch (err) {
    return responderErroApi(err);
  }
}
