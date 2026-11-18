import { NextResponse } from "next/server";
import { obterSessaoServidor } from "@/lib/auth-server";

export async function GET() {
  const sessao = await obterSessaoServidor();
  if (!sessao) {
    return NextResponse.json({ autenticado: false }, { status: 401 });
  }
  return NextResponse.json({
    autenticado: true,
    usuario: {
      nome: sessao.nome,
      email: sessao.email,
    },
  });
}
