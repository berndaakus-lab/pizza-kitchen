# Rebranding Checklist

> Complete every item before going live. Items marked **[BLOCKER]** will cause the app to show UGs Kitchen branding or fail if skipped.

---

## Phase 1 — New Client Information (Gather Before Starting)

- [ ] Confirm restaurant name (exact spelling, capitalisation)
- [ ] Confirm short name for PWA (max 12 characters)
- [ ] Confirm restaurant tagline
- [ ] Receive logo file (PNG or SVG, high resolution, transparent background)
- [ ] Receive brand colors (primary hex, secondary hex) — or use proposed palette
- [ ] Confirm restaurant phone number
- [ ] Confirm restaurant WhatsApp number
- [ ] Confirm Instagram handle (or N/A)
- [ ] Confirm Facebook handle (or N/A)
- [ ] Confirm TikTok handle (or N/A)
- [ ] Confirm new domain / app URL
- [ ] Confirm initial branch name(s) and address(es)
- [ ] Confirm delivery zones per branch

---

## Phase 2 — Infrastructure (New Accounts / Projects)

- [ ] **[BLOCKER]** Create new Supabase project (do NOT use UGs Kitchen's Supabase project)
- [ ] **[BLOCKER]** Run all migration files from `migrations/` on the new Supabase project
- [ ] **[BLOCKER]** Create new Paystack account for the client's Ghana business
- [ ] **[BLOCKER]** Obtain Paystack Secret Key and Webhook Secret
- [ ] Generate new VAPID key pair: `npx web-push generate-vapid-keys`
- [ ] Create new Vercel project (do NOT deploy to UGs Kitchen's Vercel project)
- [ ] Register new custom domain on Vercel (or note the `.vercel.app` URL for now)

---

## Phase 3 — Environment Variables

Create a new `.env.local` file. Do NOT copy from UGs Kitchen. Set each variable:

- [ ] `NEXT_PUBLIC_SUPABASE_URL` — new Supabase project URL
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` — new Supabase anon key
- [ ] `SUPABASE_SERVICE_ROLE_KEY` — new Supabase service role key
- [ ] `NEXT_PUBLIC_ADMIN_USERNAME` — new admin username
- [ ] `NEXT_PUBLIC_ADMIN_PIN` — new admin PIN (do NOT reuse UGs Kitchen PIN)
- [ ] `PAYSTACK_SECRET_KEY` — new client's Paystack secret key
- [ ] `PAYSTACK_WEBHOOK_SECRET` — new client's Paystack webhook secret
- [ ] `NEXT_PUBLIC_VAPID_PUBLIC_KEY` — newly generated VAPID public key
- [ ] `VAPID_PRIVATE_KEY` — newly generated VAPID private key
- [ ] `VAPID_EMAIL` — contact email for web push
- [ ] `OWNER_PHONES` — new client's owner phone numbers (comma-separated)
- [ ] `NEXT_PUBLIC_OWNER_WHATSAPP` — new client's WhatsApp number
- [ ] `NEXT_PUBLIC_APP_URL` — new app URL (e.g. `https://newrestaurant.com`)
- [ ] `NEXT_PUBLIC_INSTAGRAM` — new Instagram handle or empty string
- [ ] `NEXT_PUBLIC_FACEBOOK` — new Facebook handle or empty string
- [ ] `NEXT_PUBLIC_TIKTOK` — new TikTok handle or empty string
- [ ] `NEXT_PUBLIC_COMING_SOON` — set to `true` during setup; remove or set `false` at launch

---

## Phase 4 — Design Token Update

### `tailwind.config.js`
- [ ] **[BLOCKER]** Replace `brand-orange: '#F38F1D'` with `brand-primary: '[NEW PRIMARY]'`
- [ ] **[BLOCKER]** Replace `brand-brown: '#663300'` with `brand-secondary: '[NEW SECONDARY]'`
- [ ] Update `brand-dark` if new brand requires a different dark tone
- [ ] Update `brand-cream` / `brand-muted` / `brand-surface` to new warm-tone equivalents
- [ ] Add `brand-success`, `brand-error`, `brand-text-subtle`, `brand-border` tokens
- [ ] Add `borderRadius` tokens (sm/md/lg/xl/2xl)
- [ ] Add `boxShadow` tokens (card/elevated/button/drawer)
- [ ] Update `fontFamily.sans` to include new heading font (e.g. Sora)

### `src/styles/globals.css`
- [ ] Add Google Fonts `@import` for new heading font
- [ ] Update `body` background to new surface color

---

## Phase 5 — Source File Text Replacements

### `src/components/Footer.jsx`
- [ ] **[BLOCKER]** Replace "UGs Kitchen" → new restaurant name
- [ ] **[BLOCKER]** Replace `/logo-ugs.jpeg` → new logo path
- [ ] Replace tagline "Homemade Ghanaian Food" → new tagline
- [ ] Replace or remove "Built with ❤️ by BTS in Ghana"

### `src/components/BranchSelector.jsx`
- [ ] **[BLOCKER]** Replace "Welcome to UGs Kitchen!" → "Welcome to [RESTAURANT NAME]!"
- [ ] **[BLOCKER]** Replace `/logo-ugs.jpeg` → new logo path

### `src/lib/sms.js`
- [ ] **[BLOCKER]** Replace all occurrences of "UGs Kitchen" → new restaurant name
- [ ] Review all SMS message templates for any other hardcoded content

### `src/lib/whatsapp.js`
- [ ] **[BLOCKER]** Replace all occurrences of "UGs Kitchen" → new restaurant name
- [ ] **[BLOCKER]** Update review URL template (uses `NEXT_PUBLIC_APP_URL` — ensure env var is set)

### `src/pages/api/initiate-payment.js`
- [ ] Replace `@ugskitchen.com` email stub → new restaurant domain email

---

## Phase 6 — Asset Replacement

### Logos and Icons
- [ ] **[BLOCKER]** Add new logo file to `public/` (e.g. `public/logo.png` or `public/logo.svg`)
- [ ] **[BLOCKER]** Replace `public/icon-192.png` — 192×192px square PNG for PWA
- [ ] **[BLOCKER]** Replace `public/icon-512.png` — 512×512px square PNG for PWA
- [ ] Delete `public/logo-ugs.jpeg` — no longer needed
- [ ] Delete `public/color-code-ugs.jpeg` — no longer needed

### Manifest
- [ ] **[BLOCKER]** Update `public/manifest.json`: `name`, `short_name`, `description`
- [ ] Update `public/manifest.json`: `background_color`, `theme_color` to new primary color
- [ ] Update `public/manifest.json`: icon paths to new icon files

### Food Photography
- [ ] Replace all menu item images (uploaded via admin panel after first launch)
- [ ] Replace `public/placeholder-food.jpg` with a new branded placeholder

---

## Phase 7 — Database Seed Data

After connecting to the new Supabase project:

- [ ] **[BLOCKER]** Create at least one branch record with correct name, address, phone, and delivery locations
- [ ] Create initial menu categories (Pizza, Burgers, Drinks, etc.)
- [ ] Add at least a few menu items per category with images and prices
- [ ] Create initial staff account(s) for the restaurant team
- [ ] Confirm admin login works with new `NEXT_PUBLIC_ADMIN_USERNAME` and `NEXT_PUBLIC_ADMIN_PIN`

---

## Phase 8 — Payment Configuration

- [ ] **[BLOCKER]** Register Paystack webhook URL: `https://[NEW DOMAIN]/api/webhook`
- [ ] Set Paystack business name to new restaurant name
- [ ] Test a real MoMo payment (small amount) before going live
- [ ] Confirm SMS notification is received on payment

---

## Phase 9 — Final Checks Before Launch

### Functionality
- [ ] Homepage loads with correct branch name and branding
- [ ] Menu categories and items display correctly
- [ ] Cart add/remove/quantity works
- [ ] Checkout drawer opens, form fields work
- [ ] Payment initiates and completes (test with real phone)
- [ ] Order status updates in real time on PayStatus screen
- [ ] Admin login works
- [ ] Admin can update order status
- [ ] SMS is sent to owner phone(s) on new paid order
- [ ] Push notification is sent to subscribed admin on new paid order
- [ ] Review link from SMS works

### Branding
- [ ] No "UGs Kitchen" text visible anywhere in the app
- [ ] No `/logo-ugs.jpeg` referenced anywhere
- [ ] PWA install shows correct name and icon
- [ ] SMS messages show new restaurant name
- [ ] WhatsApp message shows new restaurant name
- [ ] Browser tab shows new restaurant name (from `<title>` or manifest)

### Data Hygiene (at go-live)
- [ ] Truncate test orders: `truncate table orders restart identity cascade;`
- [ ] Truncate test reviews: `truncate table reviews restart identity cascade;`
- [ ] Truncate test push subscriptions: `truncate table push_subscriptions restart identity cascade;`
- [ ] Truncate test customers: `truncate table customers restart identity cascade;`
- [ ] Set `NEXT_PUBLIC_COMING_SOON=false` or remove the env var

---

## Post-Launch

- [ ] Monitor first real orders in admin panel
- [ ] Confirm Paystack webhook is firing (check Paystack dashboard → Webhooks → Logs)
- [ ] Upload all real food photography via admin panel
- [ ] Set up real promotion if needed
- [ ] Share PWA install instructions with restaurant staff
