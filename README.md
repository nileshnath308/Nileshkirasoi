# Nilesh Ki Rasoi

[View the menu](https://nilesh-ki-rasoi.nearbypath32.chatgpt.site/) · [Kitchen dashboard](https://nilesh-ki-rasoi.nearbypath32.chatgpt.site/manage)

Ahmedabad home kitchen with a vegetarian delivery menu. Customers can browse 12 vegetarian dishes, review their cart, add a delivery address and optionally share an approximate location. The default delivery charge is ₹30 per order.

## Orders and payments

- The customer submits a UPI reference after payment. The owner verifies the credit in their bank before accepting the order.
- The dashboard handles preparation, packing, dispatch, delivery, cancellation and refunds. Delivery is arranged by the kitchen.
- Set the initial merchant address with the server-side variable `CAFE_UPI_ID` or save it under **Menu & prices**. Saved settings take priority, including an intentionally cleared ID. Customers see payment details at checkout. Never commit a payment address or credential.
- The production database, customer details, private deployment identifier and server secrets are excluded. Changes here do not automatically update the live site.

## Run locally

Use Node.js 22.13 or newer, npm and a POSIX shell. Install and build from the project root.

```sh
npm ci
npm run build
```

For a fresh local D1 database, apply the four existing migrations in order. For databases with existing tables, apply only the migrations that are still pending.

```sh
for migration in drizzle/[0-9]*.sql; do
  node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file "$migration" || exit 1
done
npm run dev
```

Open the local URL printed in the terminal. Use test data. The portable development server supports a simulated sign-in on loopback. For local dashboard testing only, set `CAFE_OWNER_EMAIL=seedy@sites.test` in the ignored `.dev.vars` file and restart the development server.

## Hosting

The public site uses Cloudflare Workers and D1 through ChatGPT Sites. Releases are manual from `main`. Preserve the existing project identity and D1 database when deploying a new build.

The React and TypeScript app uses Vinext, a Cloudflare Worker and D1. Production requires the `DB` binding, the private `CAFE_OWNER_EMAIL` setting and a trusted authentication gateway that handles ChatGPT sign-in and removes untrusted identity headers. Keep the Worker behind that gateway. GitHub Pages alone cannot run the backend.

- `app/` contains the store, the dashboard and the API.
- `lib/` holds the menu, order rules, owner checks and delivery validation.
- `db/` and `drizzle/` define the database and its migrations.
- `public/` contains menu artwork, fonts and the printable menu.
