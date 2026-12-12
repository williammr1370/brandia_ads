import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!await getSession()) return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401 });
  try {
    const batch = await db.importBatch.findFirst({
      orderBy: { createdAt: "desc" },
      select: { id: true, rowCount: true, periodStart: true, periodEnd: true, createdAt: true },
    });
    if (!batch) return NextResponse.json({ batch: null, spots: [] });
    const spots = await db.spot.findMany({
      where: { batchId: batch.id }, orderBy: [{ airDate: "desc" }, { airTime: "desc" }], take: 50000,
      select: { id: true, airDate: true, airTime: true, duration: true, durationSec: true, channel: true, brand: true, product: true, category: true, city: true },
    });
    return NextResponse.json({ batch, spots });
  } catch (error) {
    console.error("Error leyendo monitoreo", error);
    return NextResponse.json({ error: "No se pudo leer el monitoreo. Revisa la conexión con Neon." }, { status: 500 });
  }
}

