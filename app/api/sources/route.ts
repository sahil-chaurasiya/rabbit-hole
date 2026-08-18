import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, Source } from "@/models";
import { createSourceSchema } from "@/lib/validation/schemas";
import { fetchUrlMetadata, UnsafeUrlError } from "@/lib/utils/safeFetch";
import { handleApiError, jsonError } from "@/lib/utils/api";

export async function GET() {
  try {
    await requireSession();
    await connectToDatabase();
    const sources = await Source.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json({ sources });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireSession();
    await connectToDatabase();

    const body = await request.json();
    const input = createSourceSchema.parse(body);

    const node = await Node.findById(input.nodeId).select("_id").lean();
    if (!node) return jsonError("Node not found", 404);

    let hostname: string | undefined;
    let description: string | undefined;
    let favicon: string | undefined;

    if (input.url) {
      try {
        const meta = await fetchUrlMetadata(input.url);
        hostname = meta.hostname;
        description = meta.description ?? undefined;
        favicon = meta.favicon ?? undefined;
      } catch (err) {
        if (err instanceof UnsafeUrlError) {
          return jsonError(err.message, 422);
        }
        // Metadata fetch failing should never block saving the source.
      }
    }

    const source = await Source.create({
      title: input.title,
      url: input.url || undefined,
      type: input.type,
      author: input.author,
      notes: input.notes,
      hostname,
      description,
      favicon,
      nodes: [input.nodeId],
    });

    await Node.findByIdAndUpdate(input.nodeId, {
      $push: { sourceRefs: { source: source._id, addedAt: new Date() } },
    });

    return NextResponse.json({ source }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
