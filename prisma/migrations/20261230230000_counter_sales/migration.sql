-- A sale at the counter has no customer account.
--
-- The till sells to a person standing in the shop, and inventing an account for
-- them would be fake data. The customer becomes optional instead: a sale with no
-- customer is a counter sale, and every other record — the lines, the money
-- ledger, the order states — stays exactly what an online order writes.
ALTER TABLE "StoreOrder" ALTER COLUMN "customerId" DROP NOT NULL;
