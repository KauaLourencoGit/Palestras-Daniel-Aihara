import { NextResponse } from "next/server";
import { obterArtigoPorSlug } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const artigo = obterArtigoPorSlug(slug, false);
  if (!artigo || !artigo.publicado) {
    return NextResponse.json(
      { codigo: "NAO_ENCONTRADO", mensagem: "Conteúdo não encontrado." },
      { status: 404 }
    );
  }
  return NextResponse.json(artigo);
}
