-- The customer refused the parcel (cash on delivery). The order travels back the
-- way it came and must never show as delivered, so it gets two states of its own:
-- refused while it is on its way back, and returned once the store has it.
ALTER TYPE "StoreOrderStatus" ADD VALUE IF NOT EXISTS 'DELIVERY_REFUSED';
ALTER TYPE "StoreOrderStatus" ADD VALUE IF NOT EXISTS 'RETURNED';
