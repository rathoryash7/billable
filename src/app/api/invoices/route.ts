import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { getSession } from "@/lib/session";
import { jsonError, jsonFromZodError } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { invoiceCreateSchema } from "@/lib/validations/invoices";

const invoiceListItemSchema = z.object({
  id: z.string(),
  customer: z.object({
    id: z.string(),
    name: z.string(),
    companyName: z.string().nullable(),
  }),
  status: z.enum(["PAID", "UNPAID"]),
  totalAmount: z.string(),
  taxAmount: z.string(),
  createdAt: z.string(),
});

type InvoiceListItemResponse = z.infer<typeof invoiceListItemSchema>;

function toInvoiceListItemResponse(invoice: any): InvoiceListItemResponse {
  return {
    id: invoice.id,
    customer: {
      id: invoice.customer.id,
      name: invoice.customer.name,
      companyName: invoice.customer.companyName,
    },
    status: invoice.status,
    totalAmount: invoice.totalAmount.toString(),
    taxAmount: invoice.taxAmount.toString(),
    createdAt: invoice.createdAt.toISOString(),
  };
}

export async function GET() {
  const session = await getSession();
  if (!session?.sub) return jsonError("Unauthorized", 401);

  const invoices = await prisma.invoice.findMany({
    where: { userId: session.sub },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      totalAmount: true,
      taxAmount: true,
      createdAt: true,
      customer: {
        select: {
          id: true,
          name: true,
          companyName: true,
        },
      },
    },
  });

  const payload = invoices.map(toInvoiceListItemResponse);
  payload.forEach((i) => invoiceListItemSchema.parse(i));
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

  const parsed = invoiceCreateSchema.safeParse(body);
  if (!parsed.success) return jsonFromZodError(parsed.error);

  const { customerId, items } = parsed.data;

  const customer = await prisma.customer.findFirst({
    where: { id: customerId, userId: session.sub },
    select: { id: true },
  });
  if (!customer) return jsonError("Customer not found", 404);

  const productIds = Array.from(new Set(items.map((i) => i.productId)));
  const products = await prisma.product.findMany({
    where: { userId: session.sub, id: { in: productIds } },
    select: { id: true, name: true, price: true, taxRate: true, stockQuantity: true },
  });

  const productById = new Map(products.map((p) => [p.id, p]));
  for (const item of items) {
    if (!productById.has(item.productId)) {
      return jsonError(`Product not found: ${item.productId}`, 400);
    }
  }

  const qtyByProduct = new Map<string, number>();
  for (const item of items) {
    qtyByProduct.set(
      item.productId,
      (qtyByProduct.get(item.productId) ?? 0) + item.quantity,
    );
  }

  for (const [productId, qty] of qtyByProduct) {
    const p = productById.get(productId)!;
    if (p.stockQuantity < qty) {
      return jsonError(
        `Insufficient stock for "${p.name}" (need ${qty}, have ${p.stockQuantity})`,
        400,
      );
    }
  }

  // Use Prisma Decimal arithmetic for correct DB-scale rounding.
  let subtotal = new Prisma.Decimal(0);
  let taxAmount = new Prisma.Decimal(0);

  const invoiceItems = items.map((item) => {
    const product = productById.get(item.productId)!;
    const lineSubtotal = product.price.mul(item.quantity);
    const lineTax = lineSubtotal.mul(product.taxRate).div(100);
    subtotal = subtotal.add(lineSubtotal);
    taxAmount = taxAmount.add(lineTax);

    return {
      productId: product.id,
      quantity: item.quantity,
      price: product.price,
      total: lineSubtotal,
    };
  });

  const grandTotal = subtotal.add(taxAmount);

  let created;
  try {
    created = await prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.create({
        data: {
          userId: session.sub,
          customerId,
          totalAmount: grandTotal,
          taxAmount,
          status: "UNPAID",
          items: {
            create: invoiceItems,
          },
        },
        include: {
          customer: {
            select: { id: true, name: true, companyName: true },
          },
          items: {
            select: {
              id: true,
              productId: true,
              quantity: true,
              price: true,
              total: true,
            },
          },
        },
      });

      for (const [productId, qty] of qtyByProduct) {
        const updated = await tx.product.updateMany({
          where: {
            id: productId,
            userId: session.sub,
            stockQuantity: { gte: qty },
          },
          data: { stockQuantity: { decrement: qty } },
        });
        if (updated.count !== 1) {
          throw new Error("INSUFFICIENT_STOCK");
        }
      }

      return inv;
    });
  } catch (e) {
    if (e instanceof Error && e.message === "INSUFFICIENT_STOCK") {
      return jsonError(
        "Could not reserve inventory (stock may have changed). Please refresh and try again.",
        409,
      );
    }
    throw e;
  }

  return NextResponse.json({
    id: created.id,
    customer: created.customer,
    status: created.status,
    totalAmount: created.totalAmount.toString(),
    taxAmount: created.taxAmount.toString(),
    createdAt: created.createdAt.toISOString(),
    items: created.items.map((it) => ({
      id: it.id,
      productId: it.productId,
      quantity: it.quantity,
      price: it.price.toString(),
      total: it.total.toString(),
    })),
  });
}

