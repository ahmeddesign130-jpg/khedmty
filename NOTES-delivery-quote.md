# Per-order delivery quote and review (next build)

Agreed with Ahmed through main: the merchant quotes delivery on each incoming
order; the customer sees goods + delivery + total and accepts before any payment
step. Charging stays off; test payments only.

## Shape
1. Checkout stops using the store's flat fee for new orders. An order is created
   with `status = AWAITING_QUOTE`, `deliveryFee = 0`, `total = goodsTotal`, and the
   `deliveryFeeConfigured` refusal in `src/app/checkout/page.tsx` goes away
   (a quote replaces it). The flat fee survives only as a suggested prefill.
2. Merchant, on `/merchant/orders`, enters the delivery amount for one order and
   sends it. Server action: quote must be >= 0 and the order must be AWAITING_QUOTE.
   Sets `deliveryFee`, `total = goodsTotal + deliveryFee`, `status = AWAITING_ACCEPTANCE`,
   `quotedAt`.
3. Customer, on `/orders/[id]`, sees the three figures and two buttons: accept
   (`status = PENDING_PAYMENT`, `acceptedAt`) or cancel the order.
4. `/orders` and `/merchant/orders` labels gain the two new statuses:
   AWAITING_QUOTE = "بانتظار تسعير التوصيل", AWAITING_ACCEPTANCE = "بانتظار موافقة العميل".

## Files
- `prisma/schema.prisma`: `StoreOrderStatus` += AWAITING_QUOTE, AWAITING_ACCEPTANCE;
  `StoreOrder` += `quotedAt DateTime?`, `acceptedAt DateTime?`.
- `scripts/ensure-merchant-schema.mjs` and the runtime mirror in `src/lib/prisma.ts`
  must add the same enum values and columns (production is `db push` + ensure).
- `src/app/checkout/page.tsx` (creation + drop the fee gate)
- `src/app/merchant/orders/page.tsx` + a `QuoteDelivery` client component
- `src/app/orders/[id]/page.tsx` + an `AcceptQuote` client component
- `src/app/api/orders/[id]/status/route.ts` is the existing status writer; check
  whether quote/accept belong there or in server actions.

## Proof owed
At 390 and 1440: place an order (needs one public product), quote it as the
merchant, accept it as the customer, and show the order refusing to reach payment
until accepted. Screenshots of each state. Then report with the production line.

## Not authority
No provider choice, no live money account, no real charge. Test payments only.
