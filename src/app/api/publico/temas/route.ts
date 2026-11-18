import { NextResponse } from "next/server";
import { listarTemas } from "@/lib/store";

export async function GET() {
  const temas = listarTemas(true);
  return NextResponse.json(temas);
}
