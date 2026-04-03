import { z } from "zod";

export const productCreateSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  description: z.string().max(500).optional().nullable(),
  price: z
    .coerce
    .number()
    .finite()
    .positive("Price must be greater than 0"),
  stockQuantity: z.coerce.number().int().min(0).default(0),
  taxRate: z
    .coerce
    .number()
    .finite()
    .min(0, "taxRate must be >= 0")
    .max(100, "taxRate must be <= 100"),
});

export const productUpdateSchema = productCreateSchema;

export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

