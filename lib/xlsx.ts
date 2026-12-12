import ExcelJS from "exceljs";

const fieldNames = ["date", "time", "duration", "channel", "brand", "product", "track", "artist", "category", "match", "label", "isrc", "country", "city", "crp_id", "tag", "bmatid"] as const;
export type SpotInput = {
  airDate: Date; airTime: string; duration: string; durationSec: number;
  channel: string; brand: string; product: string; track: string; artist: string;
  category: string; match: string; label: string; isrc: string; country: string;
  city: string; crpId: string; tag: string; bmatid: string;
};

function text(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object" && "text" in value) return String(value.text ?? "").trim();
  return String(value).trim();
}

function calendarDate(value: ExcelJS.CellValue): Date {
  if (value instanceof Date) return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  const source = text(value);
  const match = source.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (match) return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  const parsed = new Date(source);
  if (!Number.isFinite(parsed.getTime())) throw new Error(`Fecha no válida: ${source}`);
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}

function timeText(value: ExcelJS.CellValue): string {
  if (value instanceof Date) return `${String(value.getUTCHours()).padStart(2, "0")}:${String(value.getUTCMinutes()).padStart(2, "0")}:${String(value.getUTCSeconds()).padStart(2, "0")}`;
  if (typeof value === "number") {
    const total = Math.round(value * 86400);
    return `${String(Math.floor(total / 3600) % 24).padStart(2, "0")}:${String(Math.floor(total / 60) % 60).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  }
  return text(value);
}

function duration(value: ExcelJS.CellValue): { label: string; seconds: number } {
  const raw = text(value);
  const match = raw.match(/^(\d{1,3}):(\d{2}):(\d{2})$/);
  if (match) return { label: raw, seconds: Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) };
  if (typeof value === "number") return { label: raw, seconds: Math.round(value * 86400) };
  return { label: raw, seconds: 0 };
}

function isBmatLicenseNotice(value: ExcelJS.CellValue): boolean {
  return /^CONFIDENTIAL:\\s*this report is property of BMAT Licensing,\\s*S\\.L\\.U\\./i.test(text(value));
}

export async function parseSpotWorkbook(buffer: Buffer): Promise<SpotInput[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as never);
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("El archivo no contiene hojas de datos.");
  let headerRow = 0;
  const columns = new Map<string, number>();
  for (let row = 1; row <= Math.min(sheet.rowCount, 25); row++) {
    const normalized = new Map<string, number>();
    sheet.getRow(row).eachCell((cell, col) => normalized.set(text(cell.value).toLowerCase().replace(/\s+/g, "_"), col));
    if (["date", "time", "duration", "channel", "brand", "product"].every((key) => normalized.has(key))) {
      headerRow = row;
      normalized.forEach((col, name) => columns.set(name, col));
      break;
    }
  }
  if (!headerRow) throw new Error("No encontré los encabezados requeridos (date, time, duration, channel, brand, product).");
  const cell = (row: ExcelJS.Row, name: string) => {
    const column = columns.get(name);
    return column ? row.getCell(column).value : null;
  };
  const records: SpotInput[] = [];
  for (let index = headerRow + 1; index <= sheet.rowCount; index++) {
    const row = sheet.getRow(index);
    const dateValue = cell(row, "date");
    if (row.cellCount === 0 || !text(dateValue) || isBmatLicenseNotice(dateValue)) continue;
    const span = duration(cell(row, "duration"));
    records.push({
      airDate: calendarDate(dateValue), airTime: timeText(cell(row, "time")),
      duration: span.label, durationSec: span.seconds,
      channel: text(cell(row, "channel")), brand: text(cell(row, "brand")), product: text(cell(row, "product")),
      track: text(cell(row, "track")), artist: text(cell(row, "artist")), category: text(cell(row, "category")),
      match: text(cell(row, "match")), label: text(cell(row, "label")), isrc: text(cell(row, "isrc")),
      country: text(cell(row, "country")), city: text(cell(row, "city")), crpId: text(cell(row, "crp_id")),
      tag: text(cell(row, "tag")), bmatid: text(cell(row, "bmatid")),
    });
  }
  if (!records.length) throw new Error("El archivo no contiene registros válidos.");
  if (records.length > 50000) throw new Error("La importación supera el límite de 50,000 registros.");
  return records;
}

export { fieldNames };
