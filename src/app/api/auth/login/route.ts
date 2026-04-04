import { NextResponse } from "next/server";

import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { jsonError, jsonFromZodError } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonFromZodError(parsed.error);
  }

  const { email, password } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return jsonError("Invalid email or password", 401);
    }

    const ok = await verifyPassword(password, user.password);
    if (!ok) {
      return jsonError("Invalid email or password", 401);
    }

    const token = await signSessionToken(user.id, user.email);
    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        businessName: user.businessName,
        createdAt: user.createdAt,
      },
    });
    res.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    return res;
  } catch (e) {
    console.error("[auth/login]", e);
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("JWT_SECRET")) {
      return jsonError(
        "JWT_SECRET is missing. Add a long random string to .env, then restart the dev server (Stop and run npm run dev again).",
        503,
      );
    }
    if (
      msg.includes("P1001") ||
      /can't reach database|database server/i.test(msg)
    ) {
      return jsonError(
        "Cannot connect to PostgreSQL. Start the database service and check DATABASE_URL in .env.",
        503,
      );
    }
    if (/EPERM|query_engine|\.dll\.node/i.test(msg)) {
      return jsonError(
        "Prisma engine file is locked or failed to install (common under OneDrive). Stop npm run dev, pause sync for this folder, delete node_modules/.prisma, run npx prisma generate, then start dev again.",
        503,
      );
    }
    return jsonError(
      "Sign-in failed unexpectedly. Check the terminal running the dev server for the full error.",
      503,
    );
  }
}
