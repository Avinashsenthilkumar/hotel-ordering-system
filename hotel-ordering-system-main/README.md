# Hotel Ordering System v3

Next.js full stack (screens and API in one project) with MySQL. Replaces the separate React `frontend` and Express `backend`.

## Run on your computer

1. Install Node.js 20.9 or newer, and create the database: `CREATE DATABASE hotel_ordering;`
2. Copy `.env.example` to `.env` and fill in the MySQL details.
3. `npm install`, then `npm run dev`, then open http://localhost:3000

Tables are created or upgraded on the first request. A v2 database can be used as it is: menu, tables, orders and staff PINs are kept.

## Logins

Open `/staff`, choose the role, enter the PIN.

| Role | Starting PIN | Opens |
|---|---|---|
| Admin | `ADMIN_PIN`, or 9999 | /admin |
| Cashier | `CASHIER_PIN`, or 1234 | /cashier |
| Sales | v2 service PIN, or 1234 | /sales |
| Kitchen | v2 kitchen PIN, or 1234 | /kitchen |
| Display Board | v2 display PIN, or 1234 | /monitor |

Change the PINs in Admin > Staff PINs. Add each person there with their own PIN: the PIN tells the app who is working. Five wrong PINs lock that role's login for 5 minutes; screens already logged in keep working.

## Order flow

1. Sales: choose table, choose items, save as **Draft** or confirm. Several tables can be open at once, one tab each under New Order.
2. Confirm: status becomes **Preparing** and the order shows on the kitchen screen and TV.
3. Kitchen manager marks it **Ready** and the slip prints from the kitchen computer. Sales marks it served.
4. Sales or cashier generates the bill. All orders of a table go on one bill.
5. Cashier gives any discount (taken off before GST), collects Cash, UPI or Card, and prints the bill. The table becomes free and the order moves from Active Orders to All Orders. If the kitchen has not finished it, it stays on the kitchen screen until marked ready.

Guest QR orders (`/order?table=T01`, `/parcel`) wait in Active Orders until sales or the cashier confirms them.

## Food stock (hidden for now)

Set `FOOD_STOCK` to `true` in `src/lib/format.js` to switch it on. Quantities already saved are kept.

Kitchen > Food Stock (also in Admin): set how many plates of a dish are left. Confirming an order takes its plates out, cancelling it before it is served puts them back. At 0 the dish shows "Sold out" to staff and disappears from the guest menu. A dish without a number has no limit. Bulk orders are checked only when they are sent to the kitchen.

## Printing

Slips are laid out for an 80 mm thermal printer. To print without the browser's print window, set that printer as the default and start Chrome with `--kiosk-printing`.

## Deploy on Render

Web Service, Node. Root Directory: `hotel-ordering-system-main`. Build: `npm install && npm run build`. Start: `npm start`. Set the `DB_` values, `DB_SSL=true` for Aiven, and your own `ADMIN_PIN` and `CASHIER_PIN` before the first start.

## Good to know

- Reports are built from v3 bills. Orders served in v2 stay in Admin > All Orders but are not in the sales reports.
- Reports: "Sales" counts bills by bill date. "Money received" counts payments by payment date, so a bulk advance shows on the day it was paid.

## Code

- `src/lib/db.js` schema and upgrades, `src/lib/orders.js` orders and bills, `src/lib/server.js` login and role checks
- `src/app/api` API routes, `src/components` screens
