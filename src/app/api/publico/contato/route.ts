import { NextRequest, NextResponse } from "next/server";
import { getStore, registrarMensagemContato } from "@/lib/store";
import { responderErroApi } from "@/lib/auth-server";
import { enviarAvisoContatoEmail } from "@/lib/notifications";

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

    // Envia notificação por e-mail ao Daniel fora do registro (falha nunca impede salvar a mensagem)
    const emailAvisos = getStore().configuracao.emailAvisos;
    await enviarAvisoContatoEmail(msg, emailAvisos).catch(() => null);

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
