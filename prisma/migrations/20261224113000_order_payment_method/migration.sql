-- The payment method the customer chose, kept on the order.
--
-- Cash on delivery is the only method that completes today. Online methods only
-- become selectable once the provider's credentials exist for them, and even then
-- the charge stays off until the payment step is approved. Existing orders were
-- all cash on delivery, which is what the default records.
ALTER TABLE public."StoreOrder"
  ADD COLUMN IF NOT EXISTS "paymentMethod" TEXT NOT NULL DEFAULT 'CASH';
