import { NextRequest, NextResponse } from "next/server";
import { getNow, getStore } from "@/lib/store";
import {
  COOKIE_NAME,
  criarTokenSessao,
  limparFalhasLogin,
  registrarFalhaLogin,
  verificarBloqueioLogin,
  verifyPassword,
} from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = (body.email || "").trim().toLowerCase();
    const senha = body.senha || body.password || "";
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const chaveRate = `${ip}:${email}`;
    const agoraMs = getNow().getTime();

    // RNF-07 / CT-21: 5 falhas em 15 min -> bloqueio temporário de 15 min
    if (verificarBloqueioLogin(chaveRate, agoraMs)) {
      return NextResponse.json(
        {
          codigo: "MUITAS_TENTATIVAS_LOGIN",
          mensagem:
            "Acesso temporariamente bloqueado após múltiplas tentativas inválidas. Aguarde 15 minutos.",
        },
        { status: 429 }
      );
    }

    const store = getStore();
    const usuario = store.usuarios.find((u) => u.email.toLowerCase() === email);

    if (!usuario || !verifyPassword(senha, usuario.senhaHash)) {
      registrarFalhaLogin(chaveRate, agoraMs);
      return NextResponse.json(
        {
          codigo: "CREDENCIAIS_INVALIDAS",
          mensagem: "Credenciais inválidas. Verifique o e-mail e a senha informados.",
        },
        { status: 401 }
      );
    }

    limparFalhasLogin(chaveRate);
    const token = criarTokenSessao(usuario.email, usuario.nome, agoraMs);

    const response = NextResponse.json({
      autenticado: true,
      usuario: {
        nome: usuario.nome,
        email: usuario.email,
      },
    });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 2 * 60 * 60, // 2h (RNF-07)
    });

    return response;
  } catch {
    return NextResponse.json(
      { codigo: "ERRO_LOGIN", mensagem: "Erro ao processar autenticação." },
      { status: 500 }
    );
  }
}
