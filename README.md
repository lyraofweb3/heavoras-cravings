# Heavora's Cravings 🍰

Website for Heavora's Cravings, a bakery for cakes, snacks, donuts, surprise packages, wedding decoration and modern catering. Prices are in Naira.

The public site reads products and settings from a small Node server, so admin edits show up without a redeploy.

## Files
- `index.html`: public page (hero, menu, surprise packages, wedding decoration, catering, cake designer, gallery, order form)
- `styles.css`: chocolate, gold, cream and pink theme
- `script.js`: loads `/api/catalog`, WhatsApp ordering, Design Your Cake pricing
- `cake3d.js`: 3D cake preview
- `admin.html` / `admin.js` / `admin.css`: private phone-friendly admin at `/admin`
- `server.js`: Express server, JSON API, sessions, uploads
- `lib/seed.js`: starter categories and products
- `lib/store.js`: Postgres store, with a file fallback in `data/` for local dev
- `assets/`: logo and food photos

## Run locally
```bash
npm install
ADMIN_PASSWORD=choose-a-password npm start
```
Open http://localhost:3000 and http://localhost:3000/admin

If `DATABASE_URL` is unset, the server stores data in `data/store.json` and uploaded photos in `data/uploads/`.

## Environment variables
| Variable | Required | Purpose |
|---|---|---|
| `PORT` | Set by Railway | HTTP port. Defaults to `3000` locally. The server listens on `0.0.0.0`. |
| `ADMIN_PASSWORD` | Yes, for admin | Single admin password. If unset, `/admin` stays locked. |
| `SESSION_SECRET` | Recommended | Signs the admin session cookie. If unset, a random secret is created at startup and logins reset on restart. |
| `DATABASE_URL` | Yes on Railway | Postgres connection string. Tables are created on startup and seeded from the current menu on first run. |
| `CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary cloud name for photo uploads. |
| `CLOUDINARY_API_KEY` | Optional | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Optional | Cloudinary API secret. |

If the three Cloudinary variables are set, admin photo uploads go to Cloudinary. Otherwise uploads are stored in Postgres when `DATABASE_URL` is set, or on disk for local file mode.

Do not commit real passwords or API secrets.

## Admin
`/admin` works on a phone. After login you can:
- add, edit, delete, reorder and hide products in any category
- add new categories and choose whether they appear in Menu, Surprise Packages, Wedding Decoration or Modern Catering
- change prices, descriptions and photos (upload from the phone)
- edit WhatsApp number, contact email, Instagram handle/link and hero text

Hidden products and categories stay in admin and disappear from the public site.

## WhatsApp
Every product card has an Order or Enquire button that opens `wa.me` with the item name and price pre-filled. The number comes from site settings (seeded as `2349068563859`).

## Deploy (Railway)
`npm start` runs `node server.js`.

On the Railway service, set:
1. A Postgres database and `DATABASE_URL` (reference the Postgres variable)
2. `ADMIN_PASSWORD`
3. `SESSION_SECRET`
4. Optional Cloudinary variables if you want uploads on Cloudinary

Without `DATABASE_URL`, Railway's filesystem is ephemeral, so catalog edits and local uploads will not survive a restart.

## Design Your Cake (3D)
The designer is a 7-step flow: Shape, Tiers, Flavour, Frosting, Decor, Message, Review. The live 3D preview includes a cake stand, piped borders, drips, fruit, sprinkles, macarons, flowers, gold leaf, candles and toppers. Messages can be piped or printed, on the top or side, in several fonts and colours. Undo, reset, ready-made designs and an optional reference photo are included. The WhatsApp order uses the number from site settings and includes the full design, estimated price, and a hosted link if a reference photo was uploaded.

The owner can edit designer sizes, flavours, fillings, frostings, toppings and prices from `/admin` → Cake designer. Those values are stored in the same database as the menu.

The designer also estimates servings from cake volume and portion style, recommends a size for a guest count, finds a design that fits a budget, checks message fit and colour contrast, and works out the earliest date from the notice settings. Simple tier prices remain available. The owner can switch to cost-based pricing, which uses cake volume, frosting area, labour, and margin. Run `npm test` for the maths checks.

## Photo credits
- Unsplash (Unsplash License): hero chocolate cake, red velvet, celebration cake, cupcakes, doughnuts, parfait, gallery images, and several starter photos for donuts, surprises, weddings and catering.
- Pexels (Pexels License): additional starter photos for donuts, surprise gifts, wedding decor and catering.
- Wikimedia Commons:
  - `meat-pie.jpg`: "A Northern Nigeria snacks called meat pie 22", CC BY-SA 4.0
  - `puff-puff.jpg`: "Puff Puff", CC BY-SA 4.0
  - `chin-chin.jpg`: "Chin-chin", CC BY 3.0
  - `sausage-roll.jpg`: "Marmite & pork sausage roll - The Roastery 2024-04-05", CC0

Swap any of these for your own product photos in `/admin`.
