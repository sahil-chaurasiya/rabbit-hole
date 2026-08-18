import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, Source } from "@/models";
import { handleApiError, jsonError } from "@/lib/utils/api";
import { z } from "zod";

const patchSchema = z.object({
  favourite: z.boolean().optional(),
  notes: z.string().max(2000).optional(),
  title: z.string().min(1).max(300).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSession();
    await connectToDatabase();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return jsonError("Invalid id", 400);

    const body = await request.json();
    const input = patchSchema.parse(body);

    const source = await Source.findByIdAndUpdate(id, { $set: input }, { new: true });
    if (!source) return jsonError("Source not found", 404);

    return NextResponse.json({ source });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSession();
    await connectToDatabase();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return jsonError("Invalid id", 400);

    await Node.updateMany({}, { $pull: { sourceRefs: { source: id } } });
    const source = await Source.findByIdAndDelete(id);
    if (!source) return jsonError("Source not found", 404);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
