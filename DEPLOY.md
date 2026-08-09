# Running & deploying RR BROTHERS

## 1. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

`.env.local` is git-ignored, so create it from the template:

```bash
cp .env.example .env.local
```

and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=https://xbmagfjdqbcjhlxftgoo.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key from Supabase → Project Settings → API>
SUPABASE_SERVICE_ROLE_KEY=<service role key — server only>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## 2. Get admin access

1. Sign up at http://localhost:3000/login
2. Supabase → SQL Editor:
   ```sql
   select public.make_admin('your@email.com');
   ```
3. Sign in at http://localhost:3000/admin/login

## 3. Deploy to Vercel

1. vercel.com → **Add New → Project** → import `BakwasssCoder/RRbrothers`
2. Framework preset: **Next.js** (auto-detected). Leave build settings as they are.
3. Add these Environment Variables **before** the first deploy:

   | Name | Value | Notes |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://xbmagfjdqbcjhlxftgoo.supabase.co` | |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon key | safe to expose |
   | `SUPABASE_SERVICE_ROLE_KEY` | your service role key | **never** prefix with `NEXT_PUBLIC_` |
   | `NEXT_PUBLIC_SITE_URL` | `https://your-domain.vercel.app` | update after the first deploy |

   Optional, to turn on online payments:

   | `RAZORPAY_KEY_ID` | `RAZORPAY_KEY_SECRET` |
   | --- | --- |

   Without them the store still works on cash on delivery.

4. Deploy. Then in **Supabase → Authentication → URL Configuration** add your Vercel
   domain to *Site URL* and *Redirect URLs*, so email confirmation links come back to
   the right place.

## 4. Before taking real orders

- [ ] Replace the demo catalogue with real products (`/admin/products`)
- [ ] Swap the placeholder Unsplash images for your own shots (`/admin/media`)
- [ ] Set brand contact details, shipping fees and policies (`/admin/settings`)
- [ ] Add Razorpay keys and place one ₹1 test order end to end
- [ ] Rotate any keys that have been shared in chat or screenshots
