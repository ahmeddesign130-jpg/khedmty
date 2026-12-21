# POS architecture

A short map of how the point of sale is put together, written for whoever changes it next.

## Roles

| Role | Can |
|---|---|
| `SUPER_ADMIN` | Everything, plus staff creation for both staff roles, `/admin/security` and `/assistant` |
| `STORE_MANAGER` | Everything in the store, plus creating and suspending cashier accounts only |
| `CASHIER` | Sell, open and close their own shift, see their own invoices |

`getCurrentUser` (`src/lib/auth.ts`) returns null for every other role, so a customer or provider account cannot hold a session. The role check is repeated in each page and route rather than in middleware; there is no `middleware.ts`.

Every screen also redirects on role: a cashier hitting a manager screen lands on `/pos/sales`.

## Screens

| Route | Purpose | Roles |
|---|---|---|
| `/` | Redirects into the POS | any signed in |
| `/login` | Sign in: Google, passkey, or email and password | public |
| `/pos` | Dashboard: today's sales, product count, low stock, recent invoices | admin, manager |
| `/pos/sales` | Cashier screen: barcode or search, cart, discount, payment, receipt | all three |
| `/pos/sales/history` | Invoice list with full refund and void | all three, refund/void is admin and manager only |
| `/pos/cash` | Open or close the shift, see expected cash and the difference | all three |
| `/pos/products` | Product list with inline edit, plus create | admin, manager |
| `/pos/categories` | Product categories with a colour | admin, manager |
| `/pos/inventory` | Manual stock adjustment and the movement log | admin, manager |
| `/pos/purchases` | Record a supplier delivery | admin, manager |
| `/pos/expenses` | Record store expenses | admin, manager |
| `/pos/suppliers` | Supplier list and create | admin, manager |
| `/pos/reports` | Today, month, profit, top products, recent invoices | admin, manager |
| `/pos/staff` | Create staff, suspend and reactivate | admin, manager |
| `/pos/settings` | Store name, phone, address, tax rate, receipt note | admin, manager |

## API routes

All under `src/app/api/pos/`. Every handler authenticates with `getCurrentUser` and then checks the role itself; there is no shared guard helper, which is worth changing the next time one of them is touched.

`products`, `categories`, `inventory`, `purchases`, `expenses`, `suppliers`, `settings`, `staff` and `cash-session` follow the same shape: `GET` returns a list or the settings row, `POST` or `PUT` validates with zod and writes.

`sales` is the one that carries money:

- `POST /api/pos/sales` requires an open cash session for the signed in user, loads the products, checks stock, recomputes subtotal, tax and total on the server, refuses underpayment, refuses non-cash overpayment, then in one serializable transaction creates the sale, its items and its payment, decrements stock with a conditional `updateMany` and writes a stock movement per line.
- `PATCH /api/pos/sales/[id]` takes `action: VOID | REFUND` and a note, requires admin or manager, flips the status and restores stock.

The arithmetic and the guards for both live in `src/lib/pos-calculations.mjs` and are covered by `tests/pos-*.test.mjs`.

## Data model

Grouped by concern, all in `prisma/schema.prisma`:

- Catalog: `Category`, `Product` (sku and barcode unique, `costPrice`, `salePrice`, `stockQuantity`, `minStock`), `Supplier`
- Selling: `Sale`, `SaleItem`, `SalePayment`
- Buying: `Purchase`, `PurchaseItem`
- Stock: `StockMovement` (type, quantity, before and after, actor, reference)
- Cash: `CashSession`, `Expense`
- Store: `StoreSettings` (single row, id `main`)
- Marketplace leftovers still in the schema: `User`, `Service`, `Order`, `Payment`, `OrderDeliveryFile`, `Notification`, `PasskeyCredential`, `PasskeyChallenge`, `EmailOtp`, `PlatformSettings`, `AuditLog`

## Money

Every amount is an `Int` in whole Egyptian pounds: `Product.costPrice`, `Product.salePrice`, `Sale.subtotal`, `Sale.discount`, `Sale.tax`, `Sale.total`, `Sale.paid`, `Sale.changeAmount`, `SaleItem.unitPrice`, `SaleItem.unitCost`, `SaleItem.lineTotal`, `SalePayment.amount`, `Purchase.*`, `Expense.amount`, `CashSession.*`.

`StoreSettings.taxRate` is an `Int` percentage, charged on the discounted subtotal and rounded to the nearest pound.

There are no piastres anywhere. A price of 12.50 cannot be stored, and a half pound of change cannot be given. Changing that is a data model change across seven tables, not a display change.

## Time

Sales and movements store `createdAt` in UTC, which is correct. What is not correct yet: the dashboard and reports build "today" with `new Date()` and `setHours(0, 0, 0, 0)`, and the server runs in UTC, so the day boundary sits at 02:00 or 03:00 Cairo time. Every `toLocaleString("ar-EG")` renders the same UTC instant, two hours behind the shop clock.

Any new date work should go through a single Cairo-aware helper rather than repeating `setHours`.

## Schema management

There are three sources of truth today, and they are not kept in step:

1. `prisma/schema.prisma`, the source the client is generated from
2. `prisma/migrations/`, which the build never applies (`prisma migrate deploy` is not run anywhere)
3. `scripts/ensure-schema.mjs`, `scripts/ensure-pos-schema.mjs` and `scripts/ensure-pos-expenses.mjs`, which the build does run, plus runtime `$executeRawUnsafe` DDL in `src/lib/prisma.ts`

When changing a model, add the column in all the places that actually run, or the build will fail on a fresh database and production will drift. Untangling this into one migration path is worth doing deliberately, not in passing.

## Known gaps

Current, factual, and each one is a deliberate decision waiting to be made rather than an oversight in this document:

- Refunds are full only, are allowed after the shift has closed, record no money leaving the drawer, and overwrite the sale note.
- Void and refund are the same operation under two names.
- A discount is bounded only by the subtotal, so a cashier can discount a sale to zero with no approval and no audit entry.
- No POS mutation writes an `AuditLog` row, although the model exists and the marketplace routes use it.
- A cash expense is attached to the creating user's own shift, not to the open drawer.
- Manual stock adjustment reads then writes an absolute quantity with no isolation, so two managers can overwrite each other.
- Cost is the last purchase price, not a weighted average, and purchase level discounts are not applied to unit cost.
- Purchases are always recorded as received and cannot be cancelled.
- Expenses, suppliers and categories cannot be edited or deleted.
- Lists stop at 50 to 150 rows with no pagination.
