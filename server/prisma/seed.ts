import path from "node:path";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { methodTemplates } from "../src/method-templates.js";

dotenv.config({ path: path.resolve(process.cwd(), "../.env") });
dotenv.config({ path: path.resolve(process.cwd(), ".env"), override: true });

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      siteName: "Obmen",
      rapiraPair: "USDT/RUB",
      rateAdjustmentPercent: 0
    }
  });

  for (const [index, method] of methodTemplates.entries()) {
    await prisma.paymentMethod.upsert({
      where: { code: method.code },
      update: { ...method, sortOrder: index + 1, enabled: true },
      create: { ...method, sortOrder: index + 1, enabled: true }
    });
  }

  if (adminEmail && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });

    if (!existingAdmin) {
      await prisma.user.create({
        data: { email: adminEmail, passwordHash, role: "ADMIN", name: "Admin" }
      });
    }
  }
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

