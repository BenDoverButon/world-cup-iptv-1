import { NextResponse } from "next/server";
import { db } from "@/db";
import { channels } from "@/db/schema";
import { eq, and, lt, gt, desc, asc, sql } from "drizzle-orm";

export async function PUT(request: Request) {
  const { id, direction } = await request.json();

  // Get current channel
  const [current] = await db
    .select()
    .from(channels)
    .where(eq(channels.id, id));

  if (!current) {
    return NextResponse.json({ error: "Channel not found" }, { status: 404 });
  }

  // Find adjacent channel in the same group
  const adjacent =
    direction === "up"
      ? await db
          .select()
          .from(channels)
          .where(
            and(
              eq(channels.groupName, current.groupName),
              lt(channels.sortOrder, current.sortOrder)
            )
          )
          .orderBy(desc(channels.sortOrder))
          .limit(1)
      : await db
          .select()
          .from(channels)
          .where(
            and(
              eq(channels.groupName, current.groupName),
              gt(channels.sortOrder, current.sortOrder)
            )
          )
          .orderBy(asc(channels.sortOrder))
          .limit(1);

  if (adjacent.length === 0) {
    return NextResponse.json({ success: true, swapped: false });
  }

  const other = adjacent[0];

  // Swap sortOrder values
  await db
    .update(channels)
    .set({ sortOrder: other.sortOrder })
    .where(eq(channels.id, current.id));

  await db
    .update(channels)
    .set({ sortOrder: current.sortOrder })
    .where(eq(channels.id, other.id));

  return NextResponse.json({ success: true, swapped: true });
}
