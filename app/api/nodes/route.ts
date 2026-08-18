import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, Edge, RabbitHole } from "@/models";
import { createNodeSchema } from "@/lib/validation/schemas";
import { uniqueSlug } from "@/lib/utils/slug";
import { toLightNode, toLightEdge } from "@/lib/graph/serialize";
import { handleApiError, jsonError } from "@/lib/utils/api";

export async function GET(request: NextRequest) {
  try {
    await requireSession();
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const rabbitHoleId = searchParams.get("rabbitHole");
    const type = searchParams.get("type");
    const favouritesOnly = searchParams.get("favourites") === "true";
    const tag = searchParams.get("tag");

    const query: Record<string, unknown> = {};
    if (rabbitHoleId && Types.ObjectId.isValid(rabbitHoleId)) query.rabbitHoles = rabbitHoleId;
    if (type) query.type = type;
    if (favouritesOnly) query.favourite = true;
    if (tag) query.tags = tag;

    const nodes = await Node.find(query)
      .select("title type favourite position questions lastVisitedAt createdAt rabbitHoles")
      .lean({ virtuals: false })
      .exec();

    const nodeIds = nodes.map((n) => n._id);
    const edgeQuery =
      rabbitHoleId && Types.ObjectId.isValid(rabbitHoleId)
        ? { rabbitHoles: rabbitHoleId }
        : { $or: [{ source: { $in: nodeIds } }, { target: { $in: nodeIds } }] };

    const edges = await Edge.find(edgeQuery).lean().exec();

    const connectionCounts = new Map<string, number>();
    for (const e of edges) {
      const s = e.source.toString();
      const t = e.target.toString();
      connectionCounts.set(s, (connectionCounts.get(s) ?? 0) + 1);
      connectionCounts.set(t, (connectionCounts.get(t) ?? 0) + 1);
    }

    const lightNodes = nodes.map((n) =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      toLightNode(n as any, connectionCounts.get((n._id as Types.ObjectId).toString()) ?? 0)
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const lightEdges = edges.map((e) => toLightEdge(e as any));

    return NextResponse.json({ nodes: lightNodes, edges: lightEdges });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireSession();
    await connectToDatabase();

    const body = await request.json();
    const input = createNodeSchema.parse(body);

    const slug = await uniqueSlug(input.title, async (candidate) => {
      const existing = await Node.findOne({ slug: candidate }).select("_id").lean();
      return !!existing;
    });

    let position = input.position;
    let rabbitHoles: string[] = [];

    if (input.parentId) {
      const parent = await Node.findById(input.parentId).select("position rabbitHoles").lean();
      if (!parent) return jsonError("Parent node not found", 404);
      if (!position) {
        position = {
          x: (parent.position?.x ?? 0) + 260,
          y: (parent.position?.y ?? 0) + (Math.random() * 160 - 80),
        };
      }
      rabbitHoles = (parent.rabbitHoles || []).map((r) => r.toString());
    }

    if (input.rabbitHoleId && !rabbitHoles.includes(input.rabbitHoleId)) {
      rabbitHoles.push(input.rabbitHoleId);
    }

    const node = await Node.create({
      title: input.title,
      slug,
      type: input.type,
      summary: input.summary,
      position: position ?? { x: Math.random() * 400, y: Math.random() * 400 },
      rabbitHoles,
    });

    if (input.parentId) {
      await Edge.create({
        source: input.parentId,
        target: node._id,
        relationship: input.relationship ?? "led to",
        rabbitHoles,
      });
    }

    if (rabbitHoles.length > 0) {
      await RabbitHole.updateMany(
        { _id: { $in: rabbitHoles } },
        {
          $push: { explorationPath: { node: node._id, visitedAt: new Date() } },
          $set: { lastExploredAt: new Date() },
        }
      );
    }

    return NextResponse.json({ node }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
