/**
 * The admin a preview walk needs, and the guard that keeps it out of production.
 *
 * The connection string is read and checked before anything is written: unless
 * the database name is the preview one, this exits without touching the database.
 * The account it makes is named so nobody can mistake it for a real one.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { pointsAtPreviewDatabase, previewDatabaseName } from "../src/lib/preview-db.mjs";

const email = process.env.PREVIEW_ADMIN_EMAIL || "preview-admin@togarya.test";
const password = process.env.PREVIEW_ADMIN_PASSWORD || "PreviewAdmin2026!";
const name = "Preview admin (test)";

if (!pointsAtPreviewDatabase(process.env.DATABASE_URL)) {
  console.error(`Refusing to seed: DATABASE_URL does not point at "${previewDatabaseName()}". Nothing was written.`);
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true } });
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data: { role: "SUPER_ADMIN", status: "ACTIVE", displayName: name, emailVerifiedAt: new Date() } });
    console.log(`Updated ${email} to a preview admin.`);
  } else {
    await prisma.user.create({
      data: { email, passwordHash: await bcrypt.hash(password, 10), displayName: name, role: "SUPER_ADMIN", status: "ACTIVE", emailVerifiedAt: new Date() },
    });
    console.log(`Created ${email} as a preview admin.`);
  }

  // The console's own screens check the owner address against the settings row,
  // not only the role, so a super admin who is not the owner is sent back to the
  // dashboard from every screen. In the preview the seeded admin is the owner.
  const settings = await prisma.platformSettings.findUnique({ where: { id: "main" }, select: { ownerEmail: true } });
  if (!settings) {
    await prisma.platformSettings.create({ data: { id: "main", ownerEmail: email } });
    console.log("Created the preview platform settings with the preview admin as owner.");
  } else if (!settings.ownerEmail) {
    await prisma.platformSettings.update({ where: { id: "main" }, data: { ownerEmail: email } });
    console.log("Set the preview admin as the platform owner.");
  }
} finally {
  await prisma.$disconnect();
}
