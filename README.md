# ShopLedger

ShopLedger is a point-of-sale app for retail and wholesale shops. Staff can put together a cart, apply coupons, bill customers, and print GST invoices. The app also tracks sellable stock, order history, and Khata credit accounts and settlements.

## Workshop

This project was developed during the **GeeksforGeeks × OpenAI Build with Codex Workshop**. Starting from the supplied legacy application, the workshop addressed three tickets covering billing accuracy, order history and Khata, and inventory.

## Technology stack

| Layer | Technology |
| --- | --- |
| Server | Node.js, CommonJS, Express 4, and `body-parser` |
| Browser | HTML, CSS, and vanilla JavaScript |
| Persistence | Local JSON database |
| Automated tests | Node.js built-in test runner and strict assertions |

## Workshop tickets

| Ticket | Before | After |
| --- | --- | --- |
| **1. Invoice and GST reconciliation** | The printable invoice could fall back to 18% GST for reduced-rate items, calculate GST before applying the coupon, and ignore the discount cap. | The invoice uses checkout's pricing calculation for per-line HSN GST rates, capped discounts before tax, and matching subtotal, GST, and total. |
| **2. Order history, date filtering, and Khata settlement** | Day-first date strings sorted and filtered incorrectly across months. A settlement sent as a string could concatenate with the existing settled total and corrupt the balance. | Year-first comparison keys give newest-first history and inclusive date ranges while preserving the stored date format. The ledger converts valid payment amounts to numbers and rejects invalid amounts before updating the balance. |
| **3. Inventory availability and cancellation** | Checkout rejected a request equal to sellable stock. Cancelling an order left physical stock deducted. | Checkout accepts the exact sellable quantity and checks the combined quantity across repeated product lines. Cancellation restores physical stock once and preserves wholesale reservations. |

## Architecture

The browser calls Express routers for products, orders, customers, and reports. The routers delegate business rules to `lib/`. Checkout and the printable invoice share the pricing calculation.

![ShopLedger architecture and numbered order placement flow](docs/architecture.svg)

## Installation and local execution

**`config.js` and `data/db.json` are excluded from the public repository pending public-release approval.** The app requires both original starter files. Obtain them from the workshop starter package, place `config.js` at the repository root and `db.json` under `data/`, and keep both local.

With Node.js and npm available, run these commands from the project root after restoring the starter files:

```sh
npm install --no-package-lock
npm start
```

Open `http://localhost:3000`. The app also accepts a `PORT` environment variable. Use a disposable project copy for browser testing because placing orders, recording settlements, and cancelling orders writes to the local database.

## Automated tests

With the starter configuration in place, run:

```sh
node --test
```

**Workshop result — 19 passed, 0 failed.** The tests use in-memory data and need neither a running server nor access to `data/db.json`.

| Test file | Coverage |
| --- | --- |
| [test/invoice.test.js](test/invoice.test.js) | Checkout and invoice parity, GST slabs, and coupon caps |
| [test/orders-ledger.test.js](test/orders-ledger.test.js) | Chronological sorting, date ranges, and Khata balances |
| [test/inventory.test.js](test/inventory.test.js) | Sellable stock boundaries, cancellation, and repeated cancellation |

To run one suite, use `node --test test/invoice.test.js`. The workshop uses `node --test` directly because the starter's `npm test` script is a placeholder.

## Live verification and database integrity

The main browser verification checks passed in a temporary copy. The workshop exercised invoice reconciliation, order history and Khata, and inventory and cancellation. The original database was kept separate from those live checks.

The original starter database retained this SHA-256 checksum:

```text
5eb8a81a552ca87e4d0a1a5c78ae0312af93e45cb70f490470a761460c141b09
```

To verify a restored starter database in PowerShell, run `Get-FileHash data/db.json -Algorithm SHA256` before starting the app and compare the result with the checksum above.

## Development workflow with OpenAI Codex

The workshop began with a read-only investigation of the order flow. For each ticket, Codex helped write characterization tests for the legacy behavior, add a regression test for the expected result, and verify that it failed before the fix. The changes stayed within each ticket's assigned files. After each fix, the suite was rerun and the original database checksum was checked. Browser verification used a disposable copy.

## Repository structure

| Path | Purpose |
| --- | --- |
| `server.js` | Express entry point, static assets, API mounting, and printable invoices |
| `routes/` | Product, order, customer, and report HTTP handlers |
| `lib/` | Pricing, tax, coupons, invoices, dates, orders, Khata, inventory, reports, and persistence |
| `public/` | Browser UI, scripts, and styles |
| `test/` | In-memory automated tests for the three workshop tickets |
| `docs/architecture.svg` | Architecture diagram and order-placement flow |
| `AGENTS.md` | Contributor guidance and test workflow |
| `config.js`, `data/db.json` | Required local files from the workshop starter package |
