import { NextResponse } from "next/server";
import { db } from "@/db";
import { channels } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const updates: Record<string, string> = {};
  if (body.name !== undefined) updates["name"] = body.name;
  if (body.url !== undefined) updates["url"] = body.url;
  if (body.groupName !== undefined) updates["groupName"] = body.groupName;
  if (body.logo !== undefined) updates["logo"] = body.logo;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  await db
    .update(channels)
    .set(updates)
    .where(eq(channels.id, parseInt(id)));

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await db.delete(channels).where(eq(channels.id, parseInt(id)));
  return NextResponse.json({ success: true });
}
