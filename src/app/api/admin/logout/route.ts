import { NextRequest, NextResponse } from "next/server";
import { revokeSession } from "@/lib/session-revocation";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("admin_session")?.value;
  if (token) await revokeSession(token);

  const response = NextResponse.json({ success: true });
  response.cookies.set("admin_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 0,
    path: "/",
  });
  return response;
}
