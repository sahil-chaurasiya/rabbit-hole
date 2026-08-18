import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    const message = err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    return jsonError(message, 422);
  }
  if (err instanceof Error) {
    if (err.message === "UNAUTHORIZED") {
      return jsonError("Unauthorized", 401);
    }
    if (err.message === "NOT_FOUND") {
      return jsonError("Not found", 404);
    }
    console.error(err);
    return jsonError("Something went wrong", 500);
  }
  console.error(err);
  return jsonError("Something went wrong", 500);
}
