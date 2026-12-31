/**
 * Two couriers for the preview walk, and the guard that keeps them out of
 * production: the connection string is checked before anything is written.
 *
 * They are named so nobody can mistake them for real people, and they are
 * deleted with the preview database.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { pointsAtPreviewDatabase, previewDatabaseName } from "../src/lib/preview-db.mjs";

if (!pointsAtPreviewDatabase(process.env.DATABASE_URL)) {
  console.error(`Refusing to seed: DATABASE_URL does not point at "${previewDatabaseName()}". Nothing was written.`);
  process.exit(1);
}

const password = process.env.PREVIEW_COURIER_PASSWORD || "PreviewCourier2026!";
const people = [
  { email: "preview-mandeb@togarya.test", name: "Preview مندوب (test)", kind: "MANDEB" },
  { email: "preview-delivery@togarya.test", name: "Preview دليفري (test)", kind: "DELIVERY" },
];

const prisma = new PrismaClient();
try {
  const governorate = await prisma.governorate.findFirst({ where: { nameAr: "الإسماعيلية" }, select: { nameAr: true } })
    ?? await prisma.governorate.findFirst({ select: { nameAr: true } });
  if (!governorate) {
    console.error("No governorate rows exist, so a courier cannot be placed. Nothing was written.");
    process.exit(1);
  }

  for (const person of people) {
    const account = await prisma.user.upsert({
      where: { email: person.email },
      update: { displayName: person.name, status: "ACTIVE", emailVerifiedAt: new Date() },
      create: {
        email: person.email,
        passwordHash: await bcrypt.hash(password, 10),
        displayName: person.name,
        role: "CUSTOMER",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
        termsAcceptedAt: new Date(),
      },
      select: { id: true },
    });
    await prisma.courierProfile.upsert({
      where: { userId: account.id },
      update: { kind: person.kind, governorate: governorate.nameAr, available: true },
      create: { userId: account.id, kind: person.kind, governorate: governorate.nameAr, available: true },
    });
    console.log(`Preview courier ready: ${person.email} (${person.kind}, ${governorate.nameAr}).`);
  }
} finally {
  await prisma.$disconnect();
}
