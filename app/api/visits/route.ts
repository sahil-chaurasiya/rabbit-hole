import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, Visit } from "@/models";
import { handleApiError, jsonError } from "@/lib/utils/api";
import { objectId } from "@/lib/validation/schemas";

export async function GET(request: NextRequest) {
  try {
    await requireSession();
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode");

    if (mode === "random") {
      // Weighted "Take me somewhere": favour nodes that are old, forgotten,
      // highly connected, or still carrying unresolved questions rather than
      // picking uniformly at random.
      const candidates = await Node.aggregate([
        {
          $addFields: {
            daysSinceVisit: {
              $divide: [
                { $subtract: [new Date(), { $ifNull: ["$lastVisitedAt", "$createdAt"] }] },
                1000 * 60 * 60 * 24,
              ],
            },
            unresolvedCount: {
              $size: {
                $filter: {
                  input: "$questions",
                  as: "q",
                  cond: { $eq: ["$$q.status", "unanswered"] },
                },
              },
            },
          },
        },
        {
          $addFields: {
            weight: {
              $add: [
                1,
                { $min: ["$daysSinceVisit", 60] },
                { $multiply: ["$unresolvedCount", 8] },
              ],
            },
          },
        },
        { $sample: { size: 25 } },
        { $sort: { weight: -1 } },
        { $limit: 1 },
      ]);

      const chosen = candidates[0];
      if (!chosen) return jsonError("No nodes yet", 404);
      return NextResponse.json({ node: chosen });
    }

    const limit = Number(searchParams.get("limit") ?? 40);
    const visits = await Visit.find()
      .sort({ visitedAt: -1 })
      .limit(Math.min(limit, 100))
      .populate({ path: "node", select: "title type" })
      .lean();

    return NextResponse.json({ visits });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireSession();
    await connectToDatabase();
    const body = await request.json();
    const nodeId = objectId.parse(body.nodeId);

    await Visit.create({ node: nodeId });
    await Node.findByIdAndUpdate(nodeId, {
      $set: { lastVisitedAt: new Date() },
      $inc: { visitCount: 1 },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
