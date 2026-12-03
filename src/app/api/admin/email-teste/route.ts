import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { getStore } from "@/lib/store";
import {
  enviarEmailTeste,
  obterStatusConfiguracaoEmail,
} from "@/lib/notifications";
import { BusinessRuleError } from "@/lib/state-machine";

export async function POST(req: NextRequest) {
  try {
    await exigirSessaoApi(req);
    const body = (await req.json().catch(() => ({}))) as {
      emailDestino?: string;
    };

    const destino = (
      body.emailDestino ||
      getStore().configuracao.emailAvisos ||
      ""
    )
      .trim()
      .toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destino)) {
      throw new BusinessRuleError(
        "VALIDACAO",
        "Informe um endereço de e-mail válido para o envio de teste.",
        422,
        { campo: "emailAvisos" }
      );
    }

    const resultado = await enviarEmailTeste(destino);
    const statusEmail = obterStatusConfiguracaoEmail();

    if (!resultado.ok) {
      return NextResponse.json(
        {
          ok: false,
          mensagem:
            resultado.erro ||
            "Não foi possível enviar o e-mail de teste pelo Resend.",
          statusEmail,
        },
        { status: statusEmail.configurado ? 502 : 422 }
      );
    }

    return NextResponse.json({
      ok: true,
      id: resultado.id,
      destino,
      mensagem: `E-mail de teste enviado com sucesso para ${destino}! Verifique sua caixa de entrada (e spam).`,
      statusEmail,
    });
  } catch (err) {
    return responderErroApi(err);
  }
}
