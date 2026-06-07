import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const all = await db.select().from(settings);
  const map: Record<string, string> = {};
  for (const s of all) map[s.key] = s.value;

  return NextResponse.json({
    hasBackground: !!map["background"],
    hasFont: !!map["font"],
    fontName: map["font_name"] || null,
  });
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const type = formData.get("type") as string; // "background" or "font"
  const file = formData.get("file") as File | null;
  const fontName = formData.get("fontName") as string | null;

  if (!file || !type) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString("base64");
  const mime = file.type || "application/octet-stream";
  const ext = file.name.split(".").pop()?.toLowerCase() || "";

  const value = JSON.stringify({ data: base64, mime, ext });

  // Upsert: delete old then insert new
  const key = type === "font" ? "font" : "background";
  await db.delete(settings).where(eq(settings.key, key));
  await db.insert(settings).values({ key, value });

  if (type === "font" && fontName) {
    await db.delete(settings).where(eq(settings.key, "font_name"));
    await db.insert(settings).values({ key: "font_name", value: fontName });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const { type } = await request.json();
  const key = type === "font" ? "font" : type;
  await db.delete(settings).where(eq(settings.key, key));
  if (type === "font") {
    await db.delete(settings).where(eq(settings.key, "font_name"));
  }
  return NextResponse.json({ success: true });
}
