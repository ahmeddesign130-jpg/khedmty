-- The customer's tracking bar has four steps, and the third one ("out for
-- delivery") had no state behind it: an order went straight from shipped to
-- delivered. This adds the state so the step is real rather than decorative.
ALTER TYPE "StoreOrderStatus" ADD VALUE IF NOT EXISTS 'OUT_FOR_DELIVERY';
