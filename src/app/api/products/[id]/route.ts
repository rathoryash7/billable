import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { jsonError, jsonFromZodError } from "@/lib/api-response";
import { isLowStock } from "@/lib/inventory";
import { productUpdateSchema } from "@/lib/validations/products";
import { toMoneyDecimal, toTaxDecimal } from "@/lib/money";

const productResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  price: z.string(),
  stockQuantity: z.number().int(),
  taxRate: z.string(),
  createdAt: z.string(),
  lowStock: z.boolean(),
});

function toProductResponse(product: any) {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price?.toString?.() ?? String(product.price),
    stockQuantity: product.stockQuantity,
    taxRate: product.taxRate?.toString?.() ?? String(product.taxRate),
    createdAt: product.createdAt.toISOString(),
    lowStock: isLowStock(product.stockQuantity),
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

  const parsed = productUpdateSchema.safeParse(body);
  if (!parsed.success) return jsonFromZodError(parsed.error);

  const existing = await prisma.product.findFirst({
    where: { id, userId: session.sub },
  });
  if (!existing) return jsonError("Product not found", 404);

  const updated = await prisma.product.update({
    where: { id },
    data: {
      name: parsed.data.name.trim(),
      description: parsed.data.description ?? null,
      price: toMoneyDecimal(parsed.data.price),
      stockQuantity: parsed.data.stockQuantity,
      taxRate: toTaxDecimal(parsed.data.taxRate),
    },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      stockQuantity: true,
      taxRate: true,
      createdAt: true,
    },
  });

  const payload = toProductResponse(updated);
  productResponseSchema.parse(payload);
  return NextResponse.json(payload);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.sub) return jsonError("Unauthorized", 401);

  const id = (await params).id;

  const deleted = await prisma.product.deleteMany({
    where: { id, userId: session.sub },
  });

  if (deleted.count === 0) return jsonError("Product not found", 404);
  return NextResponse.json({ ok: true });
}

