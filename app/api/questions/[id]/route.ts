import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node } from "@/models";
import { updateQuestionSchema } from "@/lib/validation/schemas";
import { handleApiError, jsonError } from "@/lib/utils/api";
import { objectId } from "@/lib/validation/schemas";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSession();
    await connectToDatabase();
    const { id: questionId } = await context.params;

    const body = await request.json();
    const nodeId = objectId.parse(body.nodeId);
    const input = updateQuestionSchema.parse(body);

    const setFields: Record<string, unknown> = {};
    if (input.text !== undefined) setFields["questions.$.text"] = input.text;
    if (input.status !== undefined) setFields["questions.$.status"] = input.status;

    const node = await Node.findOneAndUpdate(
      { _id: nodeId, "questions._id": questionId },
      { $set: setFields },
      { new: true }
    );
    if (!node) return jsonError("Question not found", 404);

    return NextResponse.json({ node });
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
    const { id: questionId } = await context.params;

    const body = await request.json().catch(() => ({}));
    const nodeId = objectId.parse(body.nodeId);

    const node = await Node.findByIdAndUpdate(
      nodeId,
      { $pull: { questions: { _id: questionId } } },
      { new: true }
    );
    if (!node) return jsonError("Node not found", 404);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
