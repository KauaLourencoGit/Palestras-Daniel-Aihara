import { NextResponse } from "next/server";
import { listarArtigos } from "@/lib/store";

export async function GET() {
  const artigos = listarArtigos(true);
  return NextResponse.json(artigos);
}
