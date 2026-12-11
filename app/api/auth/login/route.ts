import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createSession, sessionCookieName, sessionCookieOptions } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { email, password } = await request.json().catch(() => ({}));
  const adminEmail = process.env.ADMIN_EMAIL;
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (!adminEmail || !hash) return NextResponse.json({ error: "Falta configurar las credenciales de acceso." }, { status: 503 });
  const emailOk = typeof email === "string" && email.trim().toLowerCase() === adminEmail.toLowerCase();
  const passwordOk = typeof password === "string" && await bcrypt.compare(password, hash).catch(() => false);
  if (!emailOk || !passwordOk) return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
  try {
    const response = NextResponse.json({ email: adminEmail });
    response.cookies.set(sessionCookieName, await createSession(adminEmail), sessionCookieOptions());
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo iniciar sesión." }, { status: 503 });
  }
}
