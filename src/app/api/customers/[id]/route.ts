import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { jsonError, jsonFromZodError } from "@/lib/api-response";
import { customerUpdateSchema } from "@/lib/validations/customers";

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

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.sub) return jsonError("Unauthorized", 401);

  const id = (await params).id;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = customerUpdateSchema.safeParse(body);
  if (!parsed.success) return jsonFromZodError(parsed.error);

  const existing = await prisma.customer.findFirst({
    where: { id, userId: session.sub },
    select: { id: true },
  });
  if (!existing) return jsonError("Customer not found", 404);

  const updated = await prisma.customer.update({
    where: { id },
    data: {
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

  const payload = toCustomerResponse(updated);
  customerResponseSchema.parse(payload);
  return NextResponse.json(payload);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.sub) return jsonError("Unauthorized", 401);

  const id = (await params).id;

  const deleted = await prisma.customer.deleteMany({
    where: { id, userId: session.sub },
  });

  if (deleted.count === 0) return jsonError("Customer not found", 404);
  return NextResponse.json({ ok: true });
}

