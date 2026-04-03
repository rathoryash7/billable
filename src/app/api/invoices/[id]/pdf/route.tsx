import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { InvoicePdfDocument } from "@/pdf/InvoicePdfDocument";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function formatInr(value: string | number | { toString(): string }) {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : Number(value.toString());
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.sub) return jsonError("Unauthorized", 401);

  const id = (await params).id;

  const [invoice, owner] = await Promise.all([
    prisma.invoice.findFirst({
      where: { id, userId: session.sub },
      include: {
        customer: true,
        items: {
          include: {
            product: { select: { name: true } },
          },
          orderBy: { id: "asc" },
        },
      },
    }),
    prisma.user.findUnique({
      where: { id: session.sub },
      select: { businessName: true },
    }),
  ]);

  if (!invoice || !owner) return jsonError("Invoice not found", 404);

  const subtotalNum = invoice.items.reduce(
    (acc, it) => acc + Number(it.total.toString()),
    0,
  );

  const items = invoice.items.map((it) => ({
    name: it.product.name,
    quantity: it.quantity,
    unitPrice: formatInr(it.price),
    lineTotal: formatInr(it.total),
  }));

  const buffer = await renderToBuffer(
    <InvoicePdfDocument
      businessName={owner.businessName}
      invoiceNumber={invoice.id}
      issuedAtLabel={invoice.createdAt.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })}
      customerName={invoice.customer.name}
      customerCompany={invoice.customer.companyName}
      items={items}
      subtotal={formatInr(subtotalNum)}
      taxAmount={formatInr(invoice.taxAmount)}
      totalAmount={formatInr(invoice.totalAmount)}
    />,
  );

  const filename = `invoice-${invoice.id.slice(0, 8)}.pdf`;

  return new NextResponse(new Blob([buffer as BlobPart]), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
