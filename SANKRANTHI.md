# Godavari Foods · Sankranthi edition

The seasonal features are enabled by default. Only the customer frontend has changed. The project retains its existing Godavari Foods identity, catalogue, navigation, admin pages, backend and payment endpoints.

## Run on Windows

Extract the ZIP to a new folder. To update your existing Git working copy, first create a branch, then merge the frontend source changes and the new frontend/public/sankranthi folder. Keep your own .git and local .env files. No database migration or new npm dependency is needed for this feature.

Open PowerShell at the extracted godavari_foods folder.

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

Use the local URL Vite prints. The homepage works without an API. Products, sign-in, cart and checkout require your running backend. The default is http://localhost:5050/api. Configure frontend/.env using frontend/.env.example and the existing deployment notes. Use a test backend and Razorpay test key for staging. Keep private keys on the backend.

## Switch off

- The pause button in the navbar turns off the effects for the current browser. The preference survives a reload. Press play to restore the effects.
- For everyone, set VITE_SANKRANTHI=false in the frontend build environment and rebuild with npm run build. Redeploy the frontend. To restore the season, set it to true and rebuild. There is no automatic expiry date.
- With reduced motion enabled, the decorative characters stay still and cart travel and order celebration are bypassed.

## Shopping flow

- Hover or tap the kite, muggu, roosters and Bhogi fire. The artwork uses frame sequences and canvas particles. The festive hero replaces the temporary visual only while enabled.
- Add an in-stock variant on Product Details. The product flies to the cart after the server accepts it. Click the navbar cart to see a skippable 4.1-second cart journey with product images when available. The cart opens directly if animation support is unavailable. Change quantities to trigger the muggu.
- Light the diya beside Payment Method to see the Telugu greeting.
- COD celebrates on a confirmed COD order and displays the amount due on delivery. Online payment celebrates only after the existing verification call returns PAID and the matching order is CONFIRMED. The animation does not run on ordinary visits to past orders. Failed verification and pending orders do not trigger it.
- The board and three matching dice are scripted artwork. No random outcome, wager, credit, discount or additional payment is involved. Skip or press Escape for the regular order page.

## Validation

Vite production builds succeeded with the flag on and off. Eight Chromium scenarios passed against the production frontend using intercepted API calls and a mock Razorpay checkout. They covered actor interactions, add-to-cart and full travel plus quantity changes, mobile skip, reduced motion, local switch persistence, COD with diya, online success, and online verification failure. No live orders or payments were submitted.

The original nine lint warnings remain. Vite reports a main JS bundle over 500 kB. The seasonal WebP assets total approximately 1.9 MB, including road and walk frames requested on cart navigation.

Before release, test your actual image URLs, COD, Razorpay test-mode verification and cancellation, and browser back navigation against staging. Follow DEPLOY.md for hosting. This ZIP excludes .git, dependencies, generated build output and local secrets.
