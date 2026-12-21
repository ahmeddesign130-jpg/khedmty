# Release gates for sensitive data

These gates must pass with dummy records before any real identity document,
receipt, customer location or courier payout reaches production. Each gate is a
test that can fail, not a policy sentence. "Dummy records" means a test user, a
test store and a test order created for the run and deleted afterwards; no live
customer data is used to prove access rules.

## What exists today

Grounded in `prisma/schema.prisma` as of commit 8fdb5c2:

- No model holds an identity document: no national ID, no ID image, no
  verification record. Gate 1 cannot be tested until one exists.
- No model holds a customer location and no courier model exists: `Order` has
  no address, coordinates or assignee. Gate 3 has nothing to guard yet.
- No settlement ledger and no courier payout model exist. Gate 4 is unbuilt.
- `Payment.receiptUrl` and the `aiReceipt*` fields hold a transfer receipt for a
  payment review, and `OrderDeliveryFile.objectPath` holds delivered files.
  These are the only sensitive files in the database today, so Gate 2 starts
  there.

## Gate 1 — identity documents

Rule to implement when the model lands: an ID image is readable only by the
verification role. Never by a public URL, never by the document's owner through
an unauthenticated link, never by a merchant, never by a courier.

Test: create a dummy ID image for a dummy user. Request it as the verification
role (must return the bytes), as the user themself (must be refused), as a
merchant, as a courier, and signed out (all must be refused). Request the raw
storage path signed out (must be refused, not a 200 and not a redirect to the
image).

Decision recorded in code, not inferred: which single role may read it, and
which named role may re-share it. **Open with the user.**

## Gate 2 — receipts and delivered files

Rule: a receipt is readable by the payer, the store that was paid, and the
platform's payment reviewer, and by nobody else. A delivered file is readable by
the two parties to the order.

Test with a dummy payment: payer, store owner, reviewer each get the file; a
different merchant, a different customer, and a signed-out request are refused;
the storage path alone is refused.

Current state: `Payment.receiptUrl` and `OrderDeliveryFile.objectPath` are
stored strings. Whether they are served through an authorising route or a public
URL is unverified and must be checked before launch.

## Gate 3 — customer location during delivery

Rule: the delivery address and coordinates are visible to the assigned courier
only while the delivery is active, and to the platform's own operations role for
support. Not before assignment, not after completion, not to any other courier,
not to the store.

Test with a dummy order: unassigned (courier refused), assigned and active
(courier allowed), completed (courier refused), second courier (refused).

Depends on the location and courier models, which do not exist yet.

## Gate 4 — settlement ledger

Rule: the delivery fee and the goods payment are two separate lines in one
settlement, reconciled against test transactions, never one blended number. A
payout is traceable to the orders it settles.

Test with dummy transactions: a goods payment and a delivery fee for the same
order settle into two ledger lines; the store's payout equals the goods lines
only; the courier's payout equals the delivery lines only; a refund reverses the
correct line.

Depends on the ledger model, which does not exist yet.

## Conflict to resolve before any of this is built

`Order.commissionRate` defaults to 20 and `Order.commission` / `providerNet` are
stored per order. The user's standing instruction is that there is no commission
system and the subscription is the only revenue. The schema still models a
commission. This must be resolved with the user before the settlement ledger is
designed, because Gate 4 depends on which of the two is true.

<!-- build trigger 20261221T193747 -->
