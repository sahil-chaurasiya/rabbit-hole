import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, Edge, RabbitHole } from "@/models";
import { handleApiError, jsonError } from "@/lib/utils/api";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSession();
    await connectToDatabase();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return jsonError("Invalid id", 400);

    const node = await Node.findById(id).lean();
    if (!node) return jsonError("Node not found", 404);

    const [connectionCount, rabbitHoles] = await Promise.all([
      Edge.countDocuments({ $or: [{ source: id }, { target: id }] }),
      RabbitHole.find({ explorationPath: { $elemMatch: { node: id } } })
        .select("title")
        .lean(),
    ]);

    return NextResponse.json({
      title: node.title,
      connectionCount,
      questionCount: (node.questions || []).length,
      sourceCount: (node.sourceRefs || []).length,
      discoveryCount: (node.discoveryRefs || []).length,
      rabbitHoles: rabbitHoles.map((r) => r.title),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
