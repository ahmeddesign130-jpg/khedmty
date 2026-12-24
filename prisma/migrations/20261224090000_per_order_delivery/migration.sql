-- Delivery is quoted per order by the store that ships it.
--
-- Before this the platform set one delivery price for the whole marketplace and
-- refused every order until it was set. That price cannot be right for a
-- different address in a different city, so the store now quotes each order and
-- the order waits for that quote. Additive: one enum value, one column relaxed
-- from NOT NULL to nullable, and existing orders keep the fee they already had.
ALTER TYPE public."StoreOrderStatus" ADD VALUE IF NOT EXISTS 'AWAITING_DELIVERY';

ALTER TABLE public."StoreOrder" ALTER COLUMN "deliveryFee" DROP NOT NULL;

ALTER TABLE public."StoreOrder" ALTER COLUMN "deliveryFee" DROP DEFAULT;
