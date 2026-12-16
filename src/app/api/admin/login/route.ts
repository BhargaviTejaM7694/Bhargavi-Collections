import { NextRequest, NextResponse } from "next/server";
import { createSessionToken } from "@/lib/session";
import { isRateLimited } from "@/lib/rate-limit";
import bcrypt from "bcryptjs";

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (await isRateLimited(`login:${ip}`, 5, 15 * 60 * 1000)) {
    return NextResponse.json(
      { success: false, message: "Too many login attempts. Please try again later." },
      { status: 429 }
    );
  }

  const adminEmail = process.env.ADMIN_EMAIL?.replace(/^["']|["']$/g, "").trim();
  const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH?.replace(/^["']|["']$/g, "").trim();

  if (!adminEmail || !adminPasswordHash) {
    console.error("ADMIN_EMAIL or ADMIN_PASSWORD_HASH env vars not set");
    return NextResponse.json(
      { success: false, message: "Server configuration error" },
      { status: 500 }
    );
  }

  let email: string, password: string;
  try {
    const body = await request.json();
    email = (body.email || "").trim();
    password = body.password || "";
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request" },
      { status: 400 }
    );
  }

  if (!email || !password) {
    return NextResponse.json(
      { success: false, message: "Email and password are required" },
      { status: 400 }
    );
  }

  const emailMatch = email.toLowerCase() === adminEmail.toLowerCase();
  const passwordMatch = bcrypt.compareSync(password, adminPasswordHash);
  console.log("Login attempt:", { emailMatch, passwordMatch, hashPrefix: adminPasswordHash.substring(0, 7), hashLen: adminPasswordHash.length });

  if (emailMatch && passwordMatch) {
    const token = createSessionToken();
    const response = NextResponse.json({ success: true });
    response.cookies.set("admin_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24,
      path: "/",
    });
    return response;
  }

  return NextResponse.json(
    { success: false, message: "Invalid email or password" },
    { status: 401 }
  );
}
