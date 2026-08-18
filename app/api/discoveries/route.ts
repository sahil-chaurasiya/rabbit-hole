import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, Discovery } from "@/models";
import { createDiscoverySchema } from "@/lib/validation/schemas";
import { handleApiError, jsonError } from "@/lib/utils/api";

export async function GET() {
  try {
    await requireSession();
    await connectToDatabase();
    const discoveries = await Discovery.find()
      .sort({ createdAt: -1 })
      .populate({ path: "node", select: "title type slug" })
      .lean();
    return NextResponse.json({ discoveries });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireSession();
    await connectToDatabase();

    const body = await request.json();
    const input = createDiscoverySchema.parse(body);

    const node = await Node.findById(input.nodeId).select("rabbitHoles").lean();
    if (!node) return jsonError("Node not found", 404);
    const nodeDoc = node as unknown as { rabbitHoles?: unknown[] };

    const discovery = await Discovery.create({
      text: input.text,
      node: input.nodeId,
      rabbitHoles: nodeDoc.rabbitHoles || [],
    });

    await Node.findByIdAndUpdate(input.nodeId, {
      $push: { discoveryRefs: { discovery: discovery._id, addedAt: new Date() } },
    });

    return NextResponse.json({ discovery }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
