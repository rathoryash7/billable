import { NextResponse } from "next/server";
import { z } from "zod";

import { getSession } from "@/lib/session";
import { jsonError, jsonFromZodError } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import {
  customerCreateSchema,
  customerUpdateSchema,
} from "@/lib/validations/customers";

const customerResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  companyName: z.string().nullable(),
  createdAt: z.string(),
});

function toCustomerResponse(customer: any) {
  return {
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    companyName: customer.companyName,
    createdAt: customer.createdAt.toISOString(),
  };
}

export async function GET() {
  const session = await getSession();
  if (!session?.sub) return jsonError("Unauthorized", 401);

  const customers = await prisma.customer.findMany({
    where: { userId: session.sub },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      companyName: true,
      createdAt: true,
    },
  });

  const payload = customers.map(toCustomerResponse);
  payload.forEach((c) => customerResponseSchema.parse(c));
  return NextResponse.json(payload);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.sub) return jsonError("Unauthorized", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = customerCreateSchema.safeParse(body);
  if (!parsed.success) return jsonFromZodError(parsed.error);

  const created = await prisma.customer.create({
    data: {
      userId: session.sub,
      name: parsed.data.name.trim(),
      phone: parsed.data.phone ?? null,
      email: parsed.data.email ?? null,
      companyName: parsed.data.companyName ?? null,
    },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      companyName: true,
      createdAt: true,
    },
  });

  return NextResponse.json(toCustomerResponse(created));
}

// Note: update/delete lives in `/api/customers/[id]`.

