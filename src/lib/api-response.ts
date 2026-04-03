import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonError(message: string, status: number, details?: unknown) {
  return NextResponse.json(
    { error: message, ...(details !== undefined ? { details } : {}) },
    { status },
  );
}

export function jsonFromZodError(e: ZodError) {
  const flat = e.flatten();
  return NextResponse.json(
    {
      error: "Validation failed",
      fieldErrors: flat.fieldErrors,
    },
    { status: 400 },
  );
}
