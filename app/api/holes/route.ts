import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, RabbitHole } from "@/models";
import { createRabbitHoleSchema } from "@/lib/validation/schemas";
import { uniqueSlug } from "@/lib/utils/slug";
import { handleApiError } from "@/lib/utils/api";

export async function GET() {
  try {
    await requireSession();
    await connectToDatabase();

    const holes = await RabbitHole.find().sort({ lastExploredAt: -1 }).lean();
    const holeIds = holes.map((h) => h._id);

    const nodeCounts = await Node.aggregate([
      { $match: { rabbitHoles: { $in: holeIds } } },
      { $unwind: "$rabbitHoles" },
      { $match: { rabbitHoles: { $in: holeIds } } },
      { $group: { _id: "$rabbitHoles", count: { $sum: 1 } } },
    ]);
    const countMap = new Map(nodeCounts.map((c) => [c._id.toString(), c.count]));

    const withCounts = holes.map((h) => ({
      ...h,
      nodeCount: countMap.get((h._id as { toString(): string }).toString()) ?? 0,
    }));

    return NextResponse.json({ rabbitHoles: withCounts });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireSession();
    await connectToDatabase();

    const body = await request.json();
    const input = createRabbitHoleSchema.parse(body);

    const slug = await uniqueSlug(input.title, async (candidate) => {
      const existing = await RabbitHole.findOne({ slug: candidate }).select("_id").lean();
      return !!existing;
    });

    const hole = await RabbitHole.create({
      title: input.title,
      slug,
      startingQuestion: input.startingQuestion,
      description: input.description,
      accent: input.accent ?? "ember",
      tags: input.tags ?? [],
    });

    const startNodeSlug = await uniqueSlug(input.startingQuestion, async (candidate) => {
      const existing = await Node.findOne({ slug: candidate }).select("_id").lean();
      return !!existing;
    });

    const startNode = await Node.create({
      title: input.startingQuestion,
      slug: startNodeSlug,
      type: "question",
      rabbitHoles: [hole._id],
      position: { x: 0, y: 0 },
    });

    hole.explorationPath.push({
      node: startNode._id,
      visitedAt: new Date(),
    } as never);
    await hole.save();

    return NextResponse.json({ rabbitHole: hole, startNode }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
