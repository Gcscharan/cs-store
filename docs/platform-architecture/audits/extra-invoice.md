# Invoice, GST report, and PDF audit

Static source inspection only. No invoice was generated against a database and no PDF was rendered. This bounded report supplements the general payment/order audit. Reviewed files and source spans are listed in `extra-invoice-coverage.json`.

## Invoice routes and access

`backend/src/createApp.ts:228-230,276` loads the invoice router and mounts it under `/api/orders`; its paths are `GET /api/orders/:id/invoice`, `GET /api/orders/:id/invoice/preview`, `GET /api/orders/:id/packing-slip`, and `POST /api/orders/:id/invoice/generate`.

- Invoice PDF and JSON preview require `authenticateToken`, then compare `order.userId` with authenticated `userId`; an account whose role is exactly `admin` can access any order. Delivery role cannot download another owner's invoice.
- PDF endpoint requires `paymentStatus === PAID`, and generates an invoice on first download. Missing order is 404, wrong owner is 403, unpaid is 400. Invoice generation failure is returned as 500 with service error text.
- Preview requires auth/ownership or admin but does not independently recheck payment; it returns 404 when invoiceNumber is absent. It serializes invoice data, including order, seller/buyer and line items.
- Packing slip is admin-only and contains item/address data without prices; it does not require a particular order status.
- Manual generate is admin-only and requires paid order. `force:true` bypasses the route's “already exists” rejection, but the service is idempotent and returns the existing number without modifying/rebuilding invoice. Thus the advertised force/regenerate behavior is not implemented. The service comment also says invoices are immutable.
- Routes call `Order.findById(id)` without explicit ObjectId validation; invalid IDs rely on global error middleware/cast handling. PDF response pipes a stream without route-local stream error handling.

## Invoice generation, numbering, and persistence

`invoiceService.ts` starts a Mongo session and transaction; loads order in session; requires seller env details; accepts only PAID and no invoiceNumber; loads current Product records for category/HSN; computes tax from order line item snapshot values; assigns invoiceNumber, timestamp, item details and seller snapshot to the Order and saves in the same transaction.

- Required at generation time: `SELLER_LEGAL_NAME`, `SELLER_GSTIN`, `SELLER_ADDRESS_LINE1`, `SELLER_CITY`, `SELLER_STATE`, `SELLER_STATE_CODE`, and `SELLER_PINCODE`. Optional trade name, second address line, phone and email are copied when present.
- Category-to-HSN is a hard-coded map; missing product/category falls back to `other` / code `2106`. Since category is fetched from the current Product record, later product category changes or product deletion can affect invoice HSN result before invoice generation. After generation, seller details and line invoice items are snapshotted on Order.
- Line quantity uses `qty || quantity || 1`; unit price uses `priceAtOrderTime || price || 0`; GST uses `item.gstRate || 18`. These truthy fallbacks mean explicit zero rate/price/quantity is treated as missing/default. Monetary values round to 2 decimal places with `Math.round(value*100)/100`.
- Seller state code is compared with buyer state code derived from a local name map. Unknown buyer state maps to `00`; state code values in seller details are required but not checked against seller GSTIN prefix here. Inter-state gets IGST on taxable value; intra-state gets CGST and SGST each computed from half the rate and rounded independently. Item total is taxable value plus rounded tax components.
- `getInvoiceData` recomputes summary from persisted invoice item rows. It uses `grandTotal || totalAmount` for payable; subtotal/tax totals are invoice line-item aggregates. Delivery fee and discount are separately returned. This means invoice item taxable/tax totals need not reconcile to grand total when discount or delivery fee is present; representation should be confirmed with accounting requirements.

Invoice number model `InvoiceCounter.ts` atomically increments `invoice-<year>` using `findOneAndUpdate($inc, upsert)` inside caller session and formats `INV-YYYY-000001`. Order has a unique sparse invoiceNumber index, adding a database uniqueness guard. Concurrency is intended to be transactional/atomic. However `getFinancialYear` computes month but both branches return `date.getFullYear()`. Numbering therefore resets by calendar year, not India April–March financial year; comments describe FY behavior that the implementation does not provide. The test file asserts sequential/concurrent formatting but this audit did not run tests.

## GST report

Admin route `/api/admin/gst-report` applies authentication and admin role. Controller requires `from` and `to`, parses JavaScript dates, rejects invalid dates and `from >= to`, then calls `getGstReport`.

Primary `getGstReport` includes only `orderStatus=DELIVERED`, `paymentStatus=PAID`, and `createdAt >= from, < to` with nonempty `invoiceItems`. It unwinds invoiceItems and sums item CGST, SGST, IGST and `invoiceItems.totalAmount`; `totalTax` is the rounded sum of tax components. A separate aggregation counts delivered+paid orders by order creation date without requiring invoiceItems. Consequently `orderCount` may include orders absent from GST revenue/tax totals, and line-wise unwind count is deliberately not returned.

An alternate exported `getGstReportFromOrderBreakdown` aggregates `gstBreakdown` and `grandTotal`, with a different inclusion criterion and revenue basis. The mounted controller calls the invoice-item function, not the alternate. Existing finance reports also use ledger/COD inputs, creating multiple revenue definitions; this distinction needs an explicit accounting decision. Date parameters are not constrained to a maximum range or normalized to business timezone; Mongo Date range is half-open `[from,to)`.

## PDF and client response

`pdfGenerator.ts` uses PDFKit to build a readable stream for invoice line items and totals, seller/buyer details and tax labels. `packingSlipGenerator.ts` uses PDFKit and prints a no-price packing slip, shipping address, order ID/date and invoice number when available. The routes set `Content-Type: application/pdf` and `Content-Disposition: attachment`; no PDF object/media storage is involved.

`apps/customer-app/src/api/ordersApi.ts:54-59` types `getOrderInvoice` as `{ invoiceUrl: string }` even though the backend response is a binary PDF attachment. Search found no use of the hook in mobile screens and no web invoice-download caller in `frontend/src`; API consumer/UI button is therefore unresolved, not proven functional. A caller may need blob/file handling rather than JSON response parsing.

## Findings / verification tasks

1. Fix fiscal-year selection to match approved FY label/reset convention and reconcile existing counter data before deploying a change.
2. Decide whether force regenerate is prohibited (then remove misleading force route semantics) or implement a controlled correction/versioning workflow; current flag does not regenerate.
3. Align mobile invoice API typing and implement/verify an actual download/save/open UI. Confirm web equivalent.
4. Validate seller state code against GSTIN and recognized state mapping; decide behavior for unknown buyer state instead of silently using `00`.
5. Confirm HSN defaults and whether current Product category is an acceptable source for historical invoice issuance; validate all category mappings for tax policy.
6. Confirm line-item invoice totals vs order-level discount/delivery fee/grand total treatment and GST report revenue basis with accounting.
7. Verify PDF stream error handling, filename/content delivery, and authorization via route-level tests; not exercised here.
8. Check missing seller env behavior at production startup: startup validates/logs required seller data, while invoice service also rejects missing data at request time. Non-production startup warns if SELLER_GSTIN is absent, but the invoice service still requires all seller fields at generation time; a successful generation without GSTIN is therefore not supported by the inspected service.
