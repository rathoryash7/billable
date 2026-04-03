import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { jsonError, jsonFromZodError } from "@/lib/api-response";
import { invoiceStatusUpdateSchema } from "@/lib/validations/invoices";

const invoiceResponseSchema = z.object({
  id: z.string(),
  status: z.enum(["PAID", "UNPAID"]),
  totalAmount: z.string(),
  taxAmount: z.string(),
  createdAt: z.string(),
});

function toInvoiceResponse(invoice: any) {
  return {
    id: invoice.id,
    status: invoice.status,
    totalAmount: invoice.totalAmount.toString(),
    taxAmount: invoice.taxAmount.toString(),
    createdAt: invoice.createdAt.toISOString(),
  };
}

export async function PATCH(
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

  const parsed = invoiceStatusUpdateSchema.safeParse(body);
  if (!parsed.success) return jsonFromZodError(parsed.error);

  const existing = await prisma.invoice.findFirst({
    where: { id, userId: session.sub },
    select: { id: true },
  });
  if (!existing) return jsonError("Invoice not found", 404);

  const updated = await prisma.invoice.update({
    where: { id },
    data: { status: parsed.data.status },
    select: {
      id: true,
      status: true,
      totalAmount: true,
      taxAmount: true,
      createdAt: true,
    },
  });

  const payload = toInvoiceResponse(updated);
  invoiceResponseSchema.parse(payload);
  return NextResponse.json(payload);
}

