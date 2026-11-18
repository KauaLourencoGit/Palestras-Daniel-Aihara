import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { listarTemas, salvarTema } from "@/lib/store";

export async function GET() {
  try {
    await exigirSessaoApi();
    return NextResponse.json(listarTemas(false));
  } catch (err) {
    return responderErroApi(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await exigirSessaoApi(req);
    const body = await req.json();
    const tema = salvarTema(body);
    return NextResponse.json(tema, { status: 201 });
  } catch (err) {
    return responderErroApi(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await exigirSessaoApi(req);
    const body = await req.json();
    const tema = salvarTema(body);
    return NextResponse.json(tema);
  } catch (err) {
    return responderErroApi(err);
  }
}
