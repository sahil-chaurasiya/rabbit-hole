import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Edge } from "@/models";
import { updateEdgeSchema } from "@/lib/validation/schemas";
import { handleApiError, jsonError } from "@/lib/utils/api";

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
    const input = updateEdgeSchema.parse(body);

    const edge = await Edge.findByIdAndUpdate(id, { $set: input }, { new: true });
    if (!edge) return jsonError("Edge not found", 404);

    return NextResponse.json({ edge });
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

    const edge = await Edge.findByIdAndDelete(id);
    if (!edge) return jsonError("Edge not found", 404);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
