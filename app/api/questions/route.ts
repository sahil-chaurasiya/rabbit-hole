import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { Node } from "@/models";
import { createQuestionSchema } from "@/lib/validation/schemas";
import { handleApiError, jsonError } from "@/lib/utils/api";

export async function GET(request: NextRequest) {
  try {
    await requireSession();
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const nodes = await Node.find(
      status ? { "questions.status": status } : { "questions.0": { $exists: true } }
    )
      .select("title type questions")
      .lean();

    const questions = nodes.flatMap((n) =>
      (n.questions || [])
        .filter((q) => !status || q.status === status)
        .map((q) => ({
          ...q,
          nodeId: n._id,
          nodeTitle: n.title,
          nodeType: n.type,
        }))
    );

    questions.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json({ questions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireSession();
    await connectToDatabase();

    const body = await request.json();
    const input = createQuestionSchema.parse(body);

    const node = await Node.findByIdAndUpdate(
      input.nodeId,
      { $push: { questions: { text: input.text, status: "unanswered", createdAt: new Date() } } },
      { new: true }
    );
    if (!node) return jsonError("Node not found", 404);

    return NextResponse.json({ node }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
