import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/getSession";
import { metadataFetchSchema } from "@/lib/validation/schemas";
import { fetchUrlMetadata, UnsafeUrlError } from "@/lib/utils/safeFetch";
import { handleApiError, jsonError } from "@/lib/utils/api";

export async function POST(request: NextRequest) {
  try {
    await requireSession();
    const body = await request.json();
    const { url } = metadataFetchSchema.parse(body);

    try {
      const metadata = await fetchUrlMetadata(url);
      return NextResponse.json({ metadata });
    } catch (err) {
      if (err instanceof UnsafeUrlError) {
        return jsonError(err.message, 422);
      }
      return NextResponse.json({
        metadata: { title: null, description: null, hostname: null, favicon: null },
      });
    }
  } catch (err) {
    return handleApiError(err);
  }
}
