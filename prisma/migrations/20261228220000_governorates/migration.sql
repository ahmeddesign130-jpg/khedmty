-- Egypt's governorates, as data, and which of them a store serves.
--
-- The delivery model Ahmed described is per governorate: a store publishes into
-- the governorates it wants, and each governorate has its own courier and its own
-- price. This is the grid that makes that possible. The price column is left out
-- on purpose until he says who sets it (the store, or the courier who runs that
-- governorate); a column that cannot be filled correctly yet would only invite a
-- guess.
CREATE TABLE IF NOT EXISTS "Governorate" (
  "id" TEXT NOT NULL,
  "nameAr" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Governorate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Governorate_code_key" ON "Governorate"("code");

CREATE TABLE IF NOT EXISTS "StoreGovernorate" (
  "id" TEXT NOT NULL,
  "storeId" TEXT NOT NULL,
  "governorateId" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StoreGovernorate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "StoreGovernorate_storeId_governorateId_key"
  ON "StoreGovernorate"("storeId", "governorateId");

INSERT INTO "Governorate" ("id", "nameAr", "nameEn", "code", "sortOrder") VALUES
  ('gov-cairo', 'القاهرة', 'Cairo', 'CAI', 1),
  ('gov-giza', 'الجيزة', 'Giza', 'GIZ', 2),
  ('gov-alexandria', 'الإسكندرية', 'Alexandria', 'ALX', 3),
  ('gov-dakahlia', 'الدقهلية', 'Dakahlia', 'DKH', 4),
  ('gov-red-sea', 'البحر الأحمر', 'Red Sea', 'RSE', 5),
  ('gov-beheira', 'البحيرة', 'Beheira', 'BEH', 6),
  ('gov-fayoum', 'الفيوم', 'Fayoum', 'FYM', 7),
  ('gov-gharbia', 'الغربية', 'Gharbia', 'GHR', 8),
  ('gov-ismailia', 'الإسماعيلية', 'Ismailia', 'ISM', 9),
  ('gov-monufia', 'المنوفية', 'Monufia', 'MNF', 10),
  ('gov-minya', 'المنيا', 'Minya', 'MNY', 11),
  ('gov-qalyubia', 'القليوبية', 'Qalyubia', 'QLY', 12),
  ('gov-new-valley', 'الوادي الجديد', 'New Valley', 'NVL', 13),
  ('gov-suez', 'السويس', 'Suez', 'SUZ', 14),
  ('gov-aswan', 'أسوان', 'Aswan', 'ASN', 15),
  ('gov-asyut', 'أسيوط', 'Asyut', 'AST', 16),
  ('gov-beni-suef', 'بني سويف', 'Beni Suef', 'BNS', 17),
  ('gov-port-said', 'بورسعيد', 'Port Said', 'PTS', 18),
  ('gov-damietta', 'دمياط', 'Damietta', 'DMT', 19),
  ('gov-sharkia', 'الشرقية', 'Sharkia', 'SHR', 20),
  ('gov-south-sinai', 'جنوب سيناء', 'South Sinai', 'JSK', 21),
  ('gov-kafr-el-sheikh', 'كفر الشيخ', 'Kafr El Sheikh', 'KFS', 22),
  ('gov-matrouh', 'مطروح', 'Matrouh', 'MTR', 23),
  ('gov-luxor', 'الأقصر', 'Luxor', 'LXR', 24),
  ('gov-qena', 'قنا', 'Qena', 'QNA', 25),
  ('gov-north-sinai', 'شمال سيناء', 'North Sinai', 'NSI', 26),
  ('gov-sohag', 'سوهاج', 'Sohag', 'SHG', 27)
ON CONFLICT ("code") DO NOTHING;
