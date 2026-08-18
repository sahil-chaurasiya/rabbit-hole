import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireSession } from "@/lib/auth/getSession";
import { UserSettings } from "@/models";
import { updateSettingsSchema } from "@/lib/validation/schemas";
import { handleApiError } from "@/lib/utils/api";

export async function GET() {
  try {
    const session = await requireSession();
    await connectToDatabase();

    const settings = await UserSettings.findOneAndUpdate(
      { owner: session.email },
      { $setOnInsert: { owner: session.email } },
      { new: true, upsert: true }
    ).lean();

    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSession();
    await connectToDatabase();

    const body = await request.json();
    const input = updateSettingsSchema.parse(body);

    const settings = await UserSettings.findOneAndUpdate(
      { owner: session.email },
      { $set: input },
      { new: true, upsert: true }
    );

    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}
