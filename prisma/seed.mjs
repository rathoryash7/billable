import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/** Must match `src/lib/auth/password.ts` */
const SALT_ROUNDS = 12;

async function main() {
  const emailRaw = process.env.SEED_ADMIN_EMAIL?.trim();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME?.trim() || "Admin";
  const businessName = process.env.SEED_BUSINESS_NAME?.trim() || "My business";

  if (!emailRaw || !password) {
    console.log(
      "Skipping seed: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env, then run npm run db:seed",
    );
    return;
  }

  const email = emailRaw.toLowerCase();
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name,
      password: passwordHash,
      businessName,
    },
    update: {
      password: passwordHash,
      name,
      businessName,
    },
  });

  console.log(
    `Seeded user: ${email} (password updated if user already existed)`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
