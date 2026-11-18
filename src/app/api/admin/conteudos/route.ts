import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { listarArtigos, salvarArtigo } from "@/lib/store";

export async function GET() {
  try {
    await exigirSessaoApi();
    return NextResponse.json(listarArtigos(false));
  } catch (err) {
    return responderErroApi(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await exigirSessaoApi(req);
    const body = await req.json();
    const artigo = salvarArtigo(body);
    return NextResponse.json(artigo, { status: 201 });
  } catch (err) {
    return responderErroApi(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await exigirSessaoApi(req);
    const body = await req.json();
    const artigo = salvarArtigo(body);
    return NextResponse.json(artigo);
  } catch (err) {
    return responderErroApi(err);
  }
}
