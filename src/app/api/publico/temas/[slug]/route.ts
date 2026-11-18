import { NextResponse } from "next/server";
import { obterTemaPorSlug } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const tema = obterTemaPorSlug(slug, true);
  if (!tema) {
    return NextResponse.json(
      { codigo: "NAO_ENCONTRADO", mensagem: "Tema não encontrado." },
      { status: 404 }
    );
  }
  return NextResponse.json(tema);
}
