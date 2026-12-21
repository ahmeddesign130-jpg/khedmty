-- Undoes 20261221190000_storefront_catalogue_orders completely.
--
-- It removes only what that migration created. No existing table, column or row
-- is touched, so a rollback returns the database to exactly the state it was in
-- before, with the shop's till data untouched.
--
-- Order matters: lines point at orders and at catalogue rows, so they go first.

DROP FUNCTION IF EXISTS next_document_number(TEXT);

DROP TABLE IF EXISTS "StoreOrderLine";
DROP TABLE IF EXISTS "StoreOrder";
DROP TABLE IF EXISTS "StorefrontProduct";
DROP TABLE IF EXISTS "NumberSequence";

DROP TYPE IF EXISTS "StoreOrderStatus";
