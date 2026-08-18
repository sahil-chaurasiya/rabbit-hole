import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, Edge, RabbitHole, Source, Discovery, Visit } from "@/models";
import { updateNodeSchema } from "@/lib/validation/schemas";
import { handleApiError, jsonError } from "@/lib/utils/api";

async function getParams(context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!Types.ObjectId.isValid(id)) throw new Error("NOT_FOUND");
  return id;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSession();
    await connectToDatabase();
    const id = await getParams(context);

    const node = await Node.findById(id)
      .populate({ path: "sourceRefs.source", model: Source })
      .populate({ path: "discoveryRefs.discovery", model: Discovery })
      .populate({ path: "rabbitHoles", select: "title slug accent status" })
      .lean();

    if (!node) return jsonError("Node not found", 404);

    const [outgoing, incoming] = await Promise.all([
      Edge.find({ source: id }).populate({ path: "target", select: "title type" }).lean(),
      Edge.find({ target: id }).populate({ path: "source", select: "title type" }).lean(),
    ]);

    await Node.updateOne(
      { _id: id },
      { $set: { lastVisitedAt: new Date() }, $inc: { visitCount: 1 } }
    );
    await Visit.create({ node: id });

    return NextResponse.json({ node, outgoing, incoming });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSession();
    await connectToDatabase();
    const id = await getParams(context);

    const body = await request.json();
    const input = updateNodeSchema.parse(body);

    const node = await Node.findByIdAndUpdate(id, { $set: input }, { new: true });
    if (!node) return jsonError("Node not found", 404);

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
    const id = await getParams(context);

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") ?? "cascade"; // cascade | orphan

    const node = await Node.findById(id).lean();
    if (!node) return jsonError("Node not found", 404);

    if (mode === "cascade") {
      await Edge.deleteMany({ $or: [{ source: id }, { target: id }] });
    } else {
      // orphan mode: edges referencing this node are removed too, since a
      // dangling edge would be invalid, but nothing else related is touched.
      await Edge.deleteMany({ $or: [{ source: id }, { target: id }] });
    }

    await RabbitHole.updateMany({}, { $pull: { explorationPath: { node: id } } });
    await Node.deleteOne({ _id: id });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
