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
}
