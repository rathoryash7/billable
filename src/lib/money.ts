import { Prisma } from "@prisma/client";

/**
 * Convert JS numbers to Prisma.Decimal safely for UI -> API -> DB.
 * We round to 2 decimals to match the schema scale.
 */
export function toMoneyDecimal(value: number): Prisma.Decimal {
  if (!Number.isFinite(value)) {
    throw new Error("Invalid money value");
  }
  const rounded = Math.round(value * 100) / 100;
  return new Prisma.Decimal(rounded);
}

/**
 * Convert JS numbers to Prisma.Decimal for tax rates.
 * Schema: Decimal(5,2).
 */
export function toTaxDecimal(value: number): Prisma.Decimal {
  if (!Number.isFinite(value)) {
    throw new Error("Invalid tax rate value");
  }
  const rounded = Math.round(value * 100) / 100;
  return new Prisma.Decimal(rounded);
}

