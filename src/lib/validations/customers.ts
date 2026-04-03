import { z } from "zod";

export const customerCreateSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  phone: z.string().max(30).optional().nullable(),
  email: z.string().email("Invalid email").optional().nullable(),
  companyName: z.string().max(200).optional().nullable(),
});

export const customerUpdateSchema = customerCreateSchema;

export type CustomerCreateInput = z.infer<typeof customerCreateSchema>;
export type CustomerUpdateInput = z.infer<typeof customerUpdateSchema>;

