import { NextResponse } from "next/server";
import { z } from "zod";

import { getSession } from "@/lib/session";
import { jsonError, jsonFromZodError } from "@/lib/api-response";
import { isLowStock } from "@/lib/inventory";
import { prisma } from "@/lib/prisma";
import { toMoneyDecimal, toTaxDecimal } from "@/lib/money";
import { productCreateSchema } from "@/lib/validations/products";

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

function toProductResponse(product: {
  id: string;
  name: string;
  description: string | null;
  price: unknown;
  stockQuantity: number;
  taxRate: unknown;
  createdAt: Date;
}) {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: (product.price as { toString: () => string }).toString(),
    stockQuantity: product.stockQuantity,
    taxRate: (product.taxRate as { toString: () => string }).toString(),
    createdAt: product.createdAt.toISOString(),
    lowStock: isLowStock(product.stockQuantity),
  };
}

export async function GET() {
  const session = await getSession();
  if (!session?.sub) return jsonError("Unauthorized", 401);

  const products = await prisma.product.findMany({
    where: { userId: session.sub },
    orderBy: { createdAt: "desc" },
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

  const payload = products.map(toProductResponse);
  // Runtime check to keep the client contract consistent.
  payload.forEach((p) => productResponseSchema.parse(p));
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

  const parsed = productCreateSchema.safeParse(body);
  if (!parsed.success) return jsonFromZodError(parsed.error);

  const { name, description, price, stockQuantity, taxRate } = parsed.data;

  const product = await prisma.product.create({
    data: {
      userId: session.sub,
      name: name.trim(),
      description: description ?? null,
      price: toMoneyDecimal(price),
      stockQuantity,
      taxRate: toTaxDecimal(taxRate),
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

  return NextResponse.json(toProductResponse(product));
}

