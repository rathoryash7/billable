import { NextResponse } from "next/server";

import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  hashPassword,
  signSessionToken,
} from "@/lib/auth";
import { jsonError, jsonFromZodError } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { signupSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return jsonFromZodError(parsed.error);
  }

  const { name, email, password, businessName } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });
  if (existing) {
    return jsonError("An account with this email already exists", 409);
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: normalizedEmail,
      password: passwordHash,
      businessName: businessName.trim(),
    },
    select: {
      id: true,
      name: true,
      email: true,
      businessName: true,
      createdAt: true,
    },
  });

  const token = await signSessionToken(user.id, user.email);
  const res = NextResponse.json({ user });
  res.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  return res;
}
