-- Reverses migration.sql.
--
-- Drops everything the merchant marketplace added. Order matters: payments
-- reference stores, stores reference plans.
--
-- The 'MERCHANT' value added to "UserRole" is deliberately left in place.
-- PostgreSQL cannot remove a value from an existing enum without recreating the
-- type and rewriting every row that uses it, and if any merchant account exists
-- that rewrite would fail. Removing it is a separate, deliberate step:
--   UPDATE "User" SET "role" = 'CUSTOMER' WHERE "role" = 'MERCHANT';

DROP TABLE IF EXISTS "StorePaymentMethod";
DROP TABLE IF EXISTS "StorePayment";
DROP TABLE IF EXISTS "Store";
DROP TABLE IF EXISTS "SubscriptionPlan";
DROP TABLE IF EXISTS "PaymentDestination";

ALTER TABLE "PlatformSettings" DROP COLUMN IF EXISTS "paymentInstructions";

DROP TYPE IF EXISTS "StorePaymentKind";

DROP TYPE IF EXISTS "StorePaymentStatus";
DROP TYPE IF EXISTS "MerchantStoreStatus";
