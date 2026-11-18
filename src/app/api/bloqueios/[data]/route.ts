import { NextRequest, NextResponse } from "next/server";
import { exigirSessaoApi, responderErroApi } from "@/lib/auth-server";
import { removerBloqueioAgenda } from "@/lib/store";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ data: string }> }
) {
  try {
    await exigirSessaoApi(req);
    const { data } = await context.params;
    await removerBloqueioAgenda(data);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return responderErroApi(err);
  }
}
