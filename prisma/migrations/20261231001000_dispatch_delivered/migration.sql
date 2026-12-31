-- The last moment of the chain: the دليفري handed the order to the customer.
--
-- The final handover used to write nothing to the dispatch row, so the order had
-- no end and the button stayed on the screen, pressable again and again. This
-- column is that end, written once and read by the courier screen, the merchant's
-- order list and the customer's "where is my order".
ALTER TABLE "OrderDispatch" ADD COLUMN IF NOT EXISTS "deliveredAt" TIMESTAMP(3);
