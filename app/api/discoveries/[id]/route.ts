import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, Discovery } from "@/models";
import { handleApiError, jsonError } from "@/lib/utils/api";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSession();
    await connectToDatabase();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return jsonError("Invalid id", 400);

    await Node.updateMany({}, { $pull: { discoveryRefs: { discovery: id } } });
    const discovery = await Discovery.findByIdAndDelete(id);
    if (!discovery) return jsonError("Discovery not found", 404);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
