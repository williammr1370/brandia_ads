import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!await getSession()) return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401 });
  try {
    const { searchParams } = new URL(request.url);
    const batches = await db.importBatch.findMany({ orderBy: { createdAt: "desc" }, take: 30, select: { id: true, fileName: true, rowCount: true, periodStart: true, periodEnd: true, createdAt: true } });
    if (!batches.length) return NextResponse.json({ batches, batch: null, spots: [] });
    const batchId = searchParams.get("batchId") || batches[0].id;
    const batch = batches.find((item) => item.id === batchId);
    if (!batch) return NextResponse.json({ error: "No encontré esa importación." }, { status: 404 });
    const spots = await db.spot.findMany({
      where: { batchId }, orderBy: [{ airDate: "desc" }, { airTime: "desc" }], take: 50000,
      select: { id: true, airDate: true, airTime: true, duration: true, durationSec: true, channel: true, brand: true, product: true, category: true, city: true },
    });
    return NextResponse.json({ batches, batch, spots });
  } catch (error) {
    console.error("Error leyendo monitoreo", error);
    return NextResponse.json({ error: "No se pudo leer el monitoreo. Revisa la conexión con Neon." }, { status: 500 });
  }
}
