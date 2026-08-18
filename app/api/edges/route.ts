import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Edge, Node } from "@/models";
import { createEdgeSchema } from "@/lib/validation/schemas";
import { handleApiError, jsonError } from "@/lib/utils/api";

export async function POST(request: NextRequest) {
  try {
    await requireSession();
    await connectToDatabase();

    const body = await request.json();
    const input = createEdgeSchema.parse(body);

    if (input.source === input.target) {
      return jsonError("A node cannot connect to itself", 422);
    }

    const [sourceNode, targetNode] = await Promise.all([
      Node.findById(input.source).select("_id").lean(),
      Node.findById(input.target).select("_id").lean(),
    ]);
    if (!sourceNode || !targetNode) return jsonError("Source or target node not found", 404);

    const existing = await Edge.findOne({ source: input.source, target: input.target }).lean();
    if (existing) return jsonError("These nodes are already connected", 409);

    const edge = await Edge.create({
      source: input.source,
      target: input.target,
      relationship: input.relationship,
      label: input.label,
      rabbitHoles: input.rabbitHoleId ? [input.rabbitHoleId] : [],
    });

    return NextResponse.json({ edge }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
