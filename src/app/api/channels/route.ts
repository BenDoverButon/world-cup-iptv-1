import { NextResponse } from "next/server";
import { db } from "@/db";
import { channels } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export async function GET() {
  const allChannels = await db
    .select()
    .from(channels)
    .orderBy(channels.groupName, channels.sortOrder, channels.name);

  const groups = await db
    .select({
      groupName: channels.groupName,
      count: sql<number>`count(*)::int`,
    })
    .from(channels)
    .groupBy(channels.groupName)
    .orderBy(channels.groupName);

  return NextResponse.json({ channels: allChannels, groups });
}

export async function DELETE() {
  await db.delete(channels);
  return NextResponse.json({ success: true });
}
