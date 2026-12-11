import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const cookieName = "peruads_session";
export type UserRole = "admin" | "viewer";
export type SessionUser = { email: string; role: UserRole };
const secret = () => {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET debe tener al menos 32 caracteres");
  return new TextEncoder().encode(value);
};

export async function createSession(email: string, role: UserRole) {
  return new SignJWT({ email, role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function getSession() : Promise<SessionUser | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (typeof payload.email !== "string" || (payload.role !== "admin" && payload.role !== "viewer")) return null;
    return { email: payload.email, role: payload.role };
  } catch {
    return null;
  }
}

export const sessionCookieName = cookieName;

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}
