// Creates the first admin account from ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 10) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 10 characters) in .env");
  }
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin ${email} already exists.`);
    return;
  }
  await db.user.create({
    data: { email, name: process.env.ADMIN_NAME || "Admin", role: "admin", passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`Created admin ${email}.`);
}

main().finally(() => db.$disconnect());
