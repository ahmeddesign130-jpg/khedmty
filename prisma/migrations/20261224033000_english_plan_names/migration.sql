-- The subscription plans and the transfer label were seeded in Arabic, and the
-- site is English now. They are rows in the database, not copy in a file, so
-- changing the seeds alone would leave them Arabic: rename them here, matched by
-- the old name so it works whatever id they were created with, and only where the
-- row still carries the old default. A name the owner has edited is left alone.
UPDATE public."SubscriptionPlan" SET "name" = 'Monthly' WHERE "name" = 'شهري';
UPDATE public."SubscriptionPlan" SET "name" = 'Yearly' WHERE "name" = 'سنوي';
UPDATE public."PaymentDestination" SET "label" = 'Etisalat Cash or any transfer method'
 WHERE "label" = 'اتصالات كاش أو أي طريقة تحويل';
