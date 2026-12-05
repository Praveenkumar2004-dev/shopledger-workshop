# Repository Guidelines

## Project Structure

- `server.js` configures Express, serves the browser UI, mounts the API, and renders printable invoices. `config.js` holds the port, shop details, GST slabs, and coupon rules.
- `routes/` handles HTTP requests for products, orders, customers, and reports. `lib/` contains pricing, tax, inventory, Khata, date, reporting, invoice, and persistence logic.
- `public/` contains the HTML, CSS, and browser JavaScript. `data/db.json` contains the bundled data and serves as the writable database. See `docs/architecture.svg` for the order flow.

## Development Commands

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` runs `node server.js`. Open `http://localhost:3000` unless you set `PORT`.
- `node --test` runs the full automated suite from the repository root.
- `node --check lib/pricing.js` checks JavaScript syntax without running the module. Substitute the path of each changed JavaScript file.

There is no build, lint, or format script configured.

## Coding Style

Use two-space indentation, single quotes, and semicolons to match the existing JavaScript. Keep server code in CommonJS and use descriptive camelCase names such as `computeTotals`. Keep request and response handling in routers and reusable business rules in `lib/`. Check the existing JSON shape before changing stored fields or calculations.

## Testing

The suite uses Node's built-in test runner and strict assertions with in-memory data. Tests run without starting the server or touching `data/db.json`. The `npm test` script is a placeholder that exits with an error.

- `test/invoice.test.js` checks invoice parity with checkout, including GST slabs and capped discounts.
- `test/orders-ledger.test.js` checks order sorting, date filters, and Khata settlement validation and balances.
- `test/inventory.test.js` checks sellable stock limits and stock restoration on cancellation.

For a focused run, use `node --test test/invoice.test.js`. Run the full suite before submitting. Use a disposable copy for browser checks that write to `data/db.json`.

## Commits and Pull Requests

Git history is unavailable in this checkout. Use concise, imperative commit subjects. In pull requests, summarize the behavior change, link the workshop ticket when available, list verification steps and results, and include screenshots for visible UI or invoice changes.
