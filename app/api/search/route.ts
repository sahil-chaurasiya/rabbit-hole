import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node, RabbitHole, Source } from "@/models";
import { handleApiError } from "@/lib/utils/api";

export async function GET(request: NextRequest) {
  try {
    await requireSession();
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();

    if (!q) {
      return NextResponse.json({ nodes: [], rabbitHoles: [], sources: [] });
    }

    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

    const [nodes, rabbitHoles, sources] = await Promise.all([
      Node.find({
        $or: [
          { title: regex },
          { summary: regex },
          { notes: regex },
          { tags: regex },
          { "questions.text": regex },
        ],
      })
        .select("title type slug summary")
        .limit(15)
        .lean(),
      RabbitHole.find({
        $or: [{ title: regex }, { startingQuestion: regex }, { description: regex }],
      })
        .select("title slug startingQuestion")
        .limit(8)
        .lean(),
      Source.find({ $or: [{ title: regex }, { notes: regex }] })
        .select("title url type")
        .limit(8)
        .lean(),
    ]);

    return NextResponse.json({ nodes, rabbitHoles, sources });
  } catch (err) {
    return handleApiError(err);
  }
}
