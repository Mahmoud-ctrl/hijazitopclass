# Top Class Computer & Electronics: online store

The online store and admin dashboard for **Top Class (Hijazi)**. It is built with Next.js 16 (Cache Components), Tailwind CSS v4 and Supabase.

- **Store pages:** home, shop (with categories, search, sort and an in-stock filter), product pages, cart, checkout (cash on delivery) and contact/map.
- **Admin pages at `/admin`:** a dashboard, orders (with a status workflow), products (with photo upload), and categories.

## Setup

1. **Create a Supabase project** at <https://supabase.com>.
2. **Create the database.** Open *SQL Editor* in Supabase, paste all of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   - Optional: run [`supabase/seed-demo.sql`](supabase/seed-demo.sql) to add 10 demo products.
3. **Connect the app.** Copy `.env.local.example` to `.env.local`. Fill in the Project URL (*Project Settings → Data API*) and the **publishable key** (*Project Settings → API Keys*, starts with `sb_publishable_`).
4. **Create the admin account.**
   - In *Authentication → Users → Add user*, create a user with an email and password. Tick "Auto confirm".
   - Then run this in the SQL Editor:
     ```sql
     insert into public.admins (user_id)
     select id from auth.users where email = 'owner@example.com';
     ```
5. **Run the app:**
   ```bash
   npm install
   npm run dev
   ```
   Open <http://localhost:3000> for the store and <http://localhost:3000/admin> for the dashboard.

## Store details

Edit [`lib/site.ts`](lib/site.ts) to set the phone, the **WhatsApp number** (this turns on the WhatsApp buttons), the address, opening hours and the currency.

## How it works

- **Catalog pages** are cached and prerendered. Saving in the admin refreshes them right away (`updateTag("catalog")`).
- **Orders** are created only through the `place_order` database function.
  - Prices and stock are read from the database, never taken from the browser.
  - Stock goes down when an order is placed.
  - Cancelling an order in the admin puts the stock back.
- **Security** is enforced in the database (Row Level Security):
  - Anyone can read active products.
  - Only users listed in `public.admins` can change data, see orders, or upload to the `product-images` bucket.
- **`proxy.ts`** keeps the admin session fresh and redirects signed-out visitors to the login page.

## Deploying

Deploy to Vercel or any Node host, and set the same two `NEXT_PUBLIC_SUPABASE_*` environment variables there.
