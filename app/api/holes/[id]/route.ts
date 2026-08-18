import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { RabbitHole, Node, Edge, Discovery, Source } from "@/models";
import { updateRabbitHoleSchema } from "@/lib/validation/schemas";
import { handleApiError, jsonError } from "@/lib/utils/api";

async function resolveId(idOrSlug: string) {
  if (Types.ObjectId.isValid(idOrSlug)) {
    const bySlug = await RabbitHole.findOne({ slug: idOrSlug }).lean();
    if (bySlug) return bySlug;
    return RabbitHole.findById(idOrSlug).lean();
  }
  return RabbitHole.findOne({ slug: idOrSlug }).lean();
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSession();
    await connectToDatabase();
    const { id } = await context.params;

    const hole = await resolveId(id);
    if (!hole) return jsonError("Rabbit Hole not found", 404);
    const holeId = (hole._id as Types.ObjectId).toString();

    const [nodes, edges, discoveries] = await Promise.all([
      Node.find({ rabbitHoles: holeId })
        .select("title type favourite position questions lastVisitedAt createdAt rabbitHoles")
        .lean(),
      Edge.find({ rabbitHoles: holeId }).lean(),
      Discovery.find({ rabbitHoles: holeId }).populate({ path: "node", select: "title" }).lean(),
    ]);

    const sourceIds = new Set<string>();
    const fullNodes = await Node.find({ rabbitHoles: holeId }).select("sourceRefs questions").lean();
    for (const n of fullNodes) {
      for (const ref of n.sourceRefs || []) sourceIds.add(ref.source.toString());
    }
    const sources = await Source.find({ _id: { $in: Array.from(sourceIds) } }).lean();

    const populatedPath = await RabbitHole.findById(hole._id)
      .populate({ path: "explorationPath.node", select: "title type" })
      .lean();

    return NextResponse.json({
      rabbitHole: hole,
      nodes,
      edges,
      discoveries,
      sources,
      explorationPath: populatedPath?.explorationPath ?? [],
    });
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
    const { id } = await context.params;

    const body = await request.json();
    const input = updateRabbitHoleSchema.parse(body);

    const hole = Types.ObjectId.isValid(id)
      ? await RabbitHole.findByIdAndUpdate(id, { $set: input }, { new: true })
      : await RabbitHole.findOneAndUpdate({ slug: id }, { $set: input }, { new: true });

    if (!hole) return jsonError("Rabbit Hole not found", 404);
    return NextResponse.json({ rabbitHole: hole });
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

    const hole = Types.ObjectId.isValid(id)
      ? await RabbitHole.findById(id).lean()
      : await RabbitHole.findOne({ slug: id }).lean();
    if (!hole) return jsonError("Rabbit Hole not found", 404);
    const holeId = (hole._id as Types.ObjectId).toString();

    // Nodes/edges are not deleted (they may belong to other Rabbit Holes) -
    // only the association is removed.
    await Node.updateMany({ rabbitHoles: holeId }, { $pull: { rabbitHoles: holeId } });
    await Edge.updateMany({ rabbitHoles: holeId }, { $pull: { rabbitHoles: holeId } });
    await Discovery.updateMany({ rabbitHoles: holeId }, { $pull: { rabbitHoles: holeId } });
    await RabbitHole.deleteOne({ _id: hole._id });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
