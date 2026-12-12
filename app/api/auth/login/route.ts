import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createSession, sessionCookieName, sessionCookieOptions } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { email, password } = await request.json().catch(() => ({}));
  const admins = [
    { email: "williammr70@gmail.com", hash: process.env.ADMIN_1_PASSWORD_HASH, role: "admin" as const },
    { email: "renato@brandiagroup.com", hash: process.env.ADMIN_2_PASSWORD_HASH, role: "admin" as const },
    { email: "marissa@brandiagroup.com", hash: process.env.ADMIN_3_PASSWORD_HASH, role: "admin" as const },
  ];
  if (admins.some((account) => !account.hash)) return NextResponse.json({ error: "Falta configurar las tres cuentas de administrador." }, { status: 503 });
  const accounts = [...admins, ...(process.env.VIEWER_EMAIL && process.env.VIEWER_PASSWORD_HASH ? [{ email: process.env.VIEWER_EMAIL, hash: process.env.VIEWER_PASSWORD_HASH, role: "viewer" as const }] : [])];
  const account = accounts.find((item) => typeof email === "string" && item.email!.toLowerCase() === email.trim().toLowerCase());
  const passwordOk = typeof password === "string" && account ? await bcrypt.compare(password, account.hash!).catch(() => false) : false;
  if (!account || !passwordOk) return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
  try {
    const response = NextResponse.json({ email: account.email, role: account.role });
    response.cookies.set(sessionCookieName, await createSession(account.email!, account.role), sessionCookieOptions());
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo iniciar sesión." }, { status: 503 });
  }
}
