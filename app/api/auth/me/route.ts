import { NextResponse } from "next/server";
import { getSessionEmail } from "@/lib/auth";

export async function GET() {
  const email = await getSessionEmail();
  return NextResponse.json(email ? { email } : { email: null }, { status: email ? 200 : 401 });
}
