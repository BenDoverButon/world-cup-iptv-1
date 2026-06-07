import { NextResponse } from "next/server";
import { db } from "@/db";
import { channels } from "@/db/schema";
import { parseM3U } from "@/lib/m3u-parser";
import { sql } from "drizzle-orm";

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const content = await file.text();
  const parsed = parseM3U(content);

  if (parsed.length === 0) {
    return NextResponse.json(
      { error: "No channels found in M3U file" },
      { status: 400 }
    );
  }

  // Get current max sortOrder
  const maxResult = await db
    .select({ max: sql<number>`coalesce(max(sort_order), 0)` })
    .from(channels);
  const maxSort = Number(maxResult[0].max);

  const values = parsed.map((ch, i) => ({
    name: ch.name,
    url: ch.url,
    groupName: ch.groupName,
    logo: ch.logo,
    tvgId: ch.tvgId,
    sortOrder: maxSort + i + 1,
  }));

  await db.insert(channels).values(values);

  return NextResponse.json({
    success: true,
    imported: parsed.length,
    groups: [...new Set(parsed.map((ch) => ch.groupName))],
  });
}
