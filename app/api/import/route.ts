import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseSpotWorkbook } from "@/lib/xlsx";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Solo el administrador puede importar archivos." }, { status: 403 });
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Selecciona un archivo XLSX." }, { status: 400 });
    if (!file.name.toLowerCase().endsWith(".xlsx")) return NextResponse.json({ error: "Por ahora solo se admiten archivos .xlsx." }, { status: 400 });
    if (file.size > 15 * 1024 * 1024) return NextResponse.json({ error: "El archivo supera el máximo de 15 MB." }, { status: 413 });
    const buffer = Buffer.from(await file.arrayBuffer());
    const sha256 = createHash("sha256").update(buffer).digest("hex");
    const exists = await db.importBatch.findUnique({ where: { sha256 }, select: { id: true } });
    if (exists) return NextResponse.json({ error: "Ese archivo ya fue importado." }, { status: 409 });
    const records = await parseSpotWorkbook(buffer);
    const dates = records.map((record) => record.airDate.getTime());
    const periodStart = new Date(Math.min(...dates));
    const periodEnd = new Date(Math.max(...dates));
    const batch = await db.$transaction(async (tx) => {
      const created = await tx.importBatch.create({ data: { fileName: file.name, sha256, rowCount: records.length, periodStart, periodEnd } });
      for (let offset = 0; offset < records.length; offset += 500) {
        await tx.spot.createMany({ data: records.slice(offset, offset + 500).map((spot) => ({ ...spot, batchId: created.id })) });
      }
      return created;
    }, { timeout: 55000 });
    return NextResponse.json({ batch: { id: batch.id, fileName: batch.fileName, rowCount: batch.rowCount } }, { status: 201 });
  } catch (error) {
    console.error("Error importando XLSX", error);
    const message = error instanceof Error ? error.message : "No se pudo importar el archivo.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
