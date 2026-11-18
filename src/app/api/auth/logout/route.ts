import { NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/security";

export async function POST() {
  const response = NextResponse.json({ autenticado: false });
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
