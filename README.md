# Nilesh Ki Rasoi

[View the menu](https://nilesh-ki-rasoi.nearbypath32.chatgpt.site/) · [Kitchen dashboard](https://nilesh-ki-rasoi.nearbypath32.chatgpt.site/manage)

Ahmedabad home kitchen with a vegetarian delivery menu. Customers can browse 12 vegetarian dishes, review their cart, add a delivery address and check a required GPS pin. Both payment methods are limited to a 3 km straight-line radius around the kitchen, with a maximum reported GPS uncertainty of 100 metres. The default delivery charge is ₹30 per order.

## Orders and payments

- Set `KITCHEN_ORIGIN` privately on the server as decimal latitude and longitude separated by a comma. If unavailable, the menu stays open but checkout cannot accept an order. Compare the delivery address with the pin before preparing food. A browser location can be inaccurate or spoofed.
- Customers can select cash on delivery for priced carts. Accept the cash order, mark it packed, then dispatch. Confirm receipt of the full cash amount before marking it delivered.
- To share location, press **Out for delivery** on the delivery phone and grant precise GPS access. Keep the dashboard open in the foreground. Reopen the order and choose **Resume live location** after an interruption. The newest pin is visible in **My orders** on the ordering device. Sharing stops after delivery, cancellation, an explicit stop or 90 minutes. No route history is recorded. A fix older than a minute is hidden. The map uses OpenStreetMap tiles and links to Google Maps.


- The customer submits a UPI reference after payment. The owner verifies the credit in their bank before accepting the order.
- The dashboard handles preparation, packing, dispatch, delivery, cancellation and refunds. Delivery is arranged by the kitchen.
- Set the initial merchant address with the server-side variable `CAFE_UPI_ID` or save it under **Menu & prices**. Saved settings take priority, including an intentionally cleared ID. Customers see payment details at checkout. Never commit a payment address or credential.
- The production database, customer details, private deployment identifier and server secrets are excluded. Changes here do not automatically update the live site.

## Menu discovery

The menu and category pages use the same published settings and item descriptions. The public sitemap is served at `/sitemap.xml` and updates automatically with a two-minute cache. A category disappears from the sitemap and internal navigation if all its dishes are hidden. A hidden category URL returns a missing page until items return. Price and availability changes update visible prices, the description and structured offers on the next page load. A search engine can take longer to reflect changes.

Keep the home URL in `lib/discovery.ts`, the sitemap link in `public/robots.txt` and the Search Console property in sync if moving hosts. Confirm ownership on a new host. For local tests run `node --import tsx --test tests/*.test.mjs`.

## Run locally

Use Node.js 22.13 or newer, npm and a POSIX shell. Install and build from the project root.

```sh
npm ci
npm run build
```

For a fresh local D1 database, apply the existing migrations in order. For databases with existing tables, apply only the migrations that are still pending.

```sh
for migration in drizzle/[0-9]*.sql; do
  node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file "$migration" || exit 1
done
npm run dev
```

Run `node --import tsx --test tests/delivery.test.mjs` for in-memory order and delivery tests.

Open the local URL printed in the terminal. Use test data. The portable development server supports a simulated sign-in on loopback. For local dashboard testing only, set `CAFE_OWNER_EMAIL=seedy@sites.test` in the ignored `.dev.vars` file and restart the development server.

## Hosting

The public site uses Cloudflare Workers and D1 through ChatGPT Sites. Releases are manual from `main`. Preserve the existing project identity and D1 database when deploying a new build.

The React and TypeScript app uses Vinext, a Cloudflare Worker and D1. Production requires the `DB` binding, the private `CAFE_OWNER_EMAIL` setting and a trusted authentication gateway that handles ChatGPT sign-in and removes untrusted identity headers. Keep the Worker behind that gateway. GitHub Pages alone cannot run the backend.

- `app/` contains the store, the dashboard and the API.
- `lib/` holds the menu, order rules, owner checks and delivery validation.
- `db/` and `drizzle/` define the database and its migrations.
- `public/` contains menu artwork, fonts and the printable menu.
