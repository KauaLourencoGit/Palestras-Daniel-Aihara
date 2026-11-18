import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { anonimizarPorEmail } from "@/lib/store";

export async function POST(req: NextRequest) {
  try {
    await exigirSessaoApi(req);
    const body = await req.json();
    const afetadas = anonimizarPorEmail(body.email || "");
    return NextResponse.json({
      email: body.email,
      solicitacoesAnonimizadas: afetadas,
      mensagem:
        afetadas > 0
          ? `${afetadas} solicitação(ões) tiveram os dados pessoais anonimizados conforme a LGPD (RN-17).`
          : "Nenhuma solicitação encontrada para o e-mail informado.",
    });
  } catch (err) {
    return responderErroApi(err);
  }
}
