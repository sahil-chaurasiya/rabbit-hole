import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, Edge, RabbitHole, Source, Discovery } from "@/models";
import { handleApiError } from "@/lib/utils/api";

export async function GET() {
  try {
    await requireSession();
    await connectToDatabase();

    const [
      totalNodes,
      totalEdges,
      totalHoles,
      totalSources,
      totalDiscoveries,
      nodesWithQuestions,
      mostConnected,
      byType,
      createdOverTime,
    ] = await Promise.all([
      Node.countDocuments(),
      Edge.countDocuments(),
      RabbitHole.countDocuments(),
      Source.countDocuments(),
      Discovery.countDocuments(),
      Node.find({ "questions.0": { $exists: true } }).select("questions").lean(),
      Edge.aggregate([
        {
          $facet: {
            bySource: [{ $group: { _id: "$source", count: { $sum: 1 } } }],
            byTarget: [{ $group: { _id: "$target", count: { $sum: 1 } } }],
          },
        },
      ]),
      Node.aggregate([{ $group: { _id: "$type", count: { $sum: 1 } } }]),
      Node.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    let questionsAsked = 0;
    let questionsAnswered = 0;
    for (const n of nodesWithQuestions) {
      for (const q of n.questions) {
        questionsAsked += 1;
        if (q.status === "answered") questionsAnswered += 1;
      }
    }

    const connectionCounts = new Map<string, number>();
    const facet = mostConnected[0] as { bySource: { _id: unknown; count: number }[]; byTarget: { _id: unknown; count: number }[] };
    for (const row of [...(facet?.bySource ?? []), ...(facet?.byTarget ?? [])]) {
      const key = String(row._id);
      connectionCounts.set(key, (connectionCounts.get(key) ?? 0) + row.count);
    }
    const topIds = [...connectionCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([id]) => id);
    const topNodes = await Node.find({ _id: { $in: topIds } }).select("title type").lean();
    const mostConnectedConcepts = topIds
      .map((id) => {
        const node = topNodes.find((n) => (n._id as { toString(): string }).toString() === id);
        return node ? { title: node.title, type: node.type, connections: connectionCounts.get(id) } : null;
      })
      .filter(Boolean);

    const mostExplored = await RabbitHole.find()
      .sort({ "explorationPath.length": -1 })
      .limit(1)
      .lean();

    return NextResponse.json({
      totals: {
        nodes: totalNodes,
        edges: totalEdges,
        rabbitHoles: totalHoles,
        sources: totalSources,
        discoveries: totalDiscoveries,
        questionsAsked,
        questionsAnswered,
      },
      mostConnectedConcepts,
      categoryBreakdown: byType.map((b) => ({ type: b._id, count: b.count })),
      activity: createdOverTime.map((d) => ({ date: d._id, count: d.count })),
      mostExploredRabbitHole: mostExplored[0]
        ? { title: mostExplored[0].title, steps: mostExplored[0].explorationPath.length }
        : null,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
