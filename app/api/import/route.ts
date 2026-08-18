import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, Edge, RabbitHole, Source, Discovery } from "@/models";
import { handleApiError, jsonError } from "@/lib/utils/api";

// Loosely-typed backup shape validation: we check structure exists, not the
// full document schemas, since Mongo documents may evolve over time.
const backupSchema = z.object({
  version: z.number(),
  data: z.object({
    nodes: z.array(z.record(z.string(), z.unknown())),
    edges: z.array(z.record(z.string(), z.unknown())),
    rabbitHoles: z.array(z.record(z.string(), z.unknown())),
    sources: z.array(z.record(z.string(), z.unknown())),
    discoveries: z.array(z.record(z.string(), z.unknown())),
  }),
});

const requestSchema = z.object({
  backup: backupSchema,
  confirm: z.literal(true, {
    message: "You must explicitly confirm import to overwrite existing data",
  }),
  mode: z.enum(["replace", "merge"]).default("replace"),
});

export async function POST(request: NextRequest) {
  try {
    await requireSession();
    await connectToDatabase();

    const body = await request.json();
    const { backup, mode } = requestSchema.parse(body);

    if (mode === "replace") {
      await Promise.all([
        Node.deleteMany({}),
        Edge.deleteMany({}),
        RabbitHole.deleteMany({}),
        Source.deleteMany({}),
        Discovery.deleteMany({}),
      ]);
    }

    const { nodes, edges, rabbitHoles, sources, discoveries } = backup.data;

    if (rabbitHoles.length) await RabbitHole.insertMany(rabbitHoles, { ordered: false });
    if (sources.length) await Source.insertMany(sources, { ordered: false });
    if (nodes.length) await Node.insertMany(nodes, { ordered: false });
    if (edges.length) await Edge.insertMany(edges, { ordered: false });
    if (discoveries.length) await Discovery.insertMany(discoveries, { ordered: false });

    return NextResponse.json({
      ok: true,
      imported: {
        nodes: nodes.length,
        edges: edges.length,
        rabbitHoles: rabbitHoles.length,
        sources: sources.length,
        discoveries: discoveries.length,
      },
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes("duplicate key")) {
      return jsonError("Import failed: duplicate ids conflict with existing data", 409);
    }
    return handleApiError(err);
  }
}
