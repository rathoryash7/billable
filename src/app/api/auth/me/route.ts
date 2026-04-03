import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (!session?.sub) {
    return jsonError("Unauthorized", 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      name: true,
      email: true,
      businessName: true,
      createdAt: true,
    },
  });

  if (!user) {
    return jsonError("Unauthorized", 401);
  }

  return NextResponse.json({ user });
}
