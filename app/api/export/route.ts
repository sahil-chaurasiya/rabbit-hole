import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, Edge, RabbitHole, Source, Discovery, UserSettings } from "@/models";
import { handleApiError } from "@/lib/utils/api";

export async function GET() {
  try {
    const session = await requireSession();
    await connectToDatabase();

    const [nodes, edges, rabbitHoles, sources, discoveries, settings] = await Promise.all([
      Node.find().lean(),
      Edge.find().lean(),
      RabbitHole.find().lean(),
      Source.find().lean(),
      Discovery.find().lean(),
      UserSettings.findOne({ owner: session.email }).lean(),
    ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      data: { nodes, edges, rabbitHoles, sources, discoveries, settings },
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="rabbit-hole-backup-${Date.now()}.json"`,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
