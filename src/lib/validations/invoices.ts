import { z } from "zod";

export const invoiceItemInputSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1),
});

export const invoiceCreateSchema = z.object({
  customerId: z.string().min(1),
  items: z.array(invoiceItemInputSchema).min(1).max(50),
});

export const invoiceStatusUpdateSchema = z.object({
  status: z.enum(["PAID", "UNPAID"]),
});

export type InvoiceCreateInput = z.infer<typeof invoiceCreateSchema>;
export type InvoiceStatusUpdateInput = z.infer<
  typeof invoiceStatusUpdateSchema
>;

