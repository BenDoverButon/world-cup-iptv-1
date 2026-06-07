import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const result = await db
    .select()
    .from(settings)
    .where(eq(settings.key, "background"));

  if (result.length === 0) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const { data, mime } = JSON.parse(result[0].value);
    const buffer = Buffer.from(data, "base64");
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new NextResponse("Error", { status: 500 });
  }
}
