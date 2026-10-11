# Product Audit — Restaurant Ordering Platform

> All findings are verified from the actual codebase. Assumptions are explicitly flagged.

---

## 1. Technology Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend framework | Next.js (Pages Router) | 14.2.5 |
| UI library | React | 18.3.1 |
| Styling | Tailwind CSS | 3.4.6 |
| Icon library | lucide-react | 0.400.0 |
| Database & auth backend | Supabase (PostgreSQL + Realtime) | JS SDK 2.44.2 |
| HTTP client (server-side) | axios | 1.7.2 |
| Payment gateway | Paystack (Ghana MoMo) | REST API via axios |
| SMS provider | Custom (`/api/send-sms`) | Configured by env var |
| Web Push (PWA) | web-push (VAPID) | 3.6.7 |
| Excel export | xlsx | 0.18.5 |
| File upload | formidable | 3.5.4 |
| PWA wrapper | @ducanh2912/next-pwa | 10.2.9 |
| Hosting | Vercel | — |

---

## 2. Architecture

### Project Structure
```
src/
  pages/          — Next.js Pages Router (each file = route)
  components/     — Shared UI components
  context/        — React context providers (Cart, Branch, Auth)
  hooks/          — Custom hooks (usePush)
  lib/            — Utility modules (sms, push, supabase, businessHours, whatsapp)
  api/            — Client-side API helpers (paystack.js)
  styles/         — Global CSS (globals.css)
public/           — Static assets (icons, logos, manifest)
worker/           — Custom service worker
migrations/       — SQL migration files
```

### Routing
- `/` — Customer homepage (menu, cart, checkout)
- `/orders` — Customer order history and live tracking
- `/profile` — Customer profile management
- `/review` — Token-gated review submission
- `/delivery` — Delivery staff view
- `/admin` — Admin panel (single-page, tab-based)

### State Management
- **CartContext** — Cart items, drawer open/close, totals (useReducer)
- **BranchContext** — Branch list, selected branch, selector modal
- **AuthContext** — Customer session (localStorage), sign-in/sign-up flows
- No global state library (Redux, Zustand, etc.)

### API Layer
All API routes are Next.js serverless functions in `src/pages/api/`.
Client-side Supabase calls use the anon key; admin/server operations use the service role key.

---

## 3. Design Tokens (Tailwind)

```js
colors: {
  brand: {
    orange: '#F38F1D',   // primary CTA, prices, accents
    brown:  '#663300',   // Place Order button, headings
    dark:   '#151212',   // text, nav background, footer
    cream:  '#FFF8F0',   // page background
    muted:  '#F5EDE0',   // card backgrounds, input backgrounds
  }
}
fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] }
boxShadow:  { drawer: '0 -8px 40px rgba(0,0,0,0.18)' }
animations: slide-up (drawer entry), fade-in, pulse-slow
```

---

## 4. Customer-Facing Features — Verified

| Feature | Status | Notes |
|---|---|---|
| Homepage with hero banner | ✅ | Gradient banner, branch name, address |
| Branch selection | ✅ | Multi-branch; selector modal; localStorage persistence |
| Menu category navigation | ✅ | Category grid → items grid; data-driven from DB |
| Menu browsing | ✅ | MenuGrid with category cards and item cards |
| Product images | ✅ | Supabase Storage URLs; fallback placeholder |
| Product descriptions & pricing | ✅ | Per-item in DB |
| Product popularity badge | ✅ | `is_popular` flag on menu_items |
| Wait time display | ✅ | Per-item `wait_time_minutes`; max used as order estimate |
| Product customization/modifiers | ❌ | Not implemented; all items are flat (no sizes/toppings) |
| Shopping cart | ✅ | Slide-up drawer; add/remove/quantity; total |
| Delivery location selection | ✅ | Branch-specific dropdown; pickup sorts first |
| Customer name & MoMo input | ✅ | In checkout drawer |
| Special instructions / notes | ✅ | Optional notes field |
| GPS location sharing | ✅ | Optional; appends Google Maps URL to delivery location |
| Payment via MoMo (Paystack) | ✅ | MTN, Vodafone, AirtelTigo auto-detected |
| OTP payment flow | ✅ | Paystack OTP for Vodafone |
| Order confirmation screen | ✅ | PayStatus component with countdown ring |
| Live order status tracking | ✅ | Supabase Realtime + fallback polling |
| Customer SMS notifications | ✅ | On confirmation, ready, delivered, cancelled |
| Web Push notifications (PWA) | ✅ | Customer + admin push via VAPID |
| PWA install banner | ✅ | InstallBanner component |
| Splash screen | ✅ | SplashScreen component on first load |
| Order history | ✅ | `/orders` page; grouped by status |
| Reorder | ✅ | Adds previous order's items back to cart |
| Customer account (auto-created) | ✅ | Created silently on first payment |
| Customer sign-in (phone/credentials) | ✅ | AuthModal; phone lookup or username+password |
| Customer profile management | ✅ | `/profile`; name, contact phone, password, avatar |
| Review submission | ✅ | Token-gated; 24-hour expiry; 1–5 stars + comment |
| Reviews display (homepage) | ✅ | Last 10 approved reviews; horizontal scroll |
| Promo banner | ✅ | Admin-created; image, countdown, promo code |
| Business hours gate | ✅ | Per-branch; shows "closed" banner outside hours |
| Coming Soon mode | ✅ | `NEXT_PUBLIC_COMING_SOON=true` env var |
| Mobile-responsive | ✅ | Mobile-first; max-w-lg centered layout |

---

## 5. Admin Features — Verified

| Feature | Status | Notes |
|---|---|---|
| PIN-based admin login | ✅ | Admin: env var credentials. Staff: DB lookup |
| Multi-role access (admin/staff/delivery) | ✅ | Role-based tab visibility |
| Dashboard stats (revenue, orders, counts) | ✅ | Today's stats with date picker |
| Order list with filters | ✅ | Filter by status; date picker |
| Order detail modal | ✅ | Customer info, items, status history |
| Order status updates | ✅ | 6 statuses: paid, preparing, ready, delivered, failed, cancelled |
| Staff accountability logging | ✅ | `actioned_by`, `actioned_by_id`, `actioned_at` per status change |
| Wait time extension | ✅ | +5/+10/+15 min buttons on active orders |
| Excel export | ✅ | Today / by date / all time / filtered |
| Menu category management | ✅ | Create, edit, toggle active, reorder, image upload |
| Menu item management | ✅ | Create, edit, toggle availability, image upload, branch assignment |
| Promo management | ✅ | Create/edit promos with image, countdown, optional code |
| Branch management | ✅ | Full CRUD; delivery locations, SMS recipients, business hours |
| Staff management | ✅ | Create/edit/disable staff accounts; roles; branch assignment |
| Review management | ✅ | View, approve/reject, delete reviews |
| Push notification to admins | ✅ | On new paid order |
| WhatsApp notification (manual) | ✅ | Opens wa.me link; admin clicks manually |

---

## 6. API Endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/initiate-payment` | POST | Start Paystack MoMo charge |
| `/api/submit-otp` | POST | Submit Paystack OTP (Vodafone) |
| `/api/verify-payment` | GET | Poll Paystack charge status |
| `/api/webhook` | POST | Paystack `charge.success` webhook |
| `/api/order-status` | GET | Get order wait_time_minutes |
| `/api/auto-ready` | POST | Mark order ready after countdown |
| `/api/send-sms` | POST | Internal SMS sender |
| `/api/test-sms` | GET | Dev SMS test |
| `/api/forgot-password` | POST | Customer password reset via SMS |
| `/api/push/subscribe` | POST | Save push subscription |
| `/api/review/validate` | GET | Validate review token |
| `/api/review/submit` | POST | Submit review |
| `/api/admin/update-order` | POST | Admin status change + SMS/push |
| `/api/admin/update-category` | POST | Upsert menu category |
| `/api/admin/upload-category-image` | POST | Upload category image to Supabase Storage |
| `/api/admin/upload-promo-image` | POST | Upload promo image to Supabase Storage |
| `/api/cron/order-ready` | GET | Cron: auto-ready overdue orders |

---

## 7. Database Tables (Supabase / PostgreSQL)

| Table | Purpose |
|---|---|
| `branches` | Branch list with delivery locations, hours, SMS recipients |
| `categories` | Menu categories (name, image, sort order, branch) |
| `menu_items` | Menu products (name, price, image, wait time, availability) |
| `orders` | Orders (items JSONB, status, payment ref, actioned_by) |
| `customers` | Customer accounts (phone, username, password plaintext) |
| `staff` | Admin/staff/delivery accounts (PIN-based) |
| `reviews` | Customer reviews (rating, comment, token, order_id) |
| `promos` | Promo banners (title, subtitle, code, image, ends_at) |
| `push_subscriptions` | Web push endpoints (role: admin/customer) |

---

## 8. Environment Variables

| Variable | Purpose | Client/Server |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Both |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key | Both |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role (admin ops) | Server only |
| `NEXT_PUBLIC_ADMIN_USERNAME` | Admin login username | Client |
| `NEXT_PUBLIC_ADMIN_PIN` | Admin login PIN | Client |
| `PAYSTACK_SECRET_KEY` | Paystack live/test secret | Server only |
| `PAYSTACK_WEBHOOK_SECRET` | Paystack webhook HMAC secret | Server only |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Web Push public key | Both |
| `VAPID_PRIVATE_KEY` | Web Push private key | Server only |
| `VAPID_EMAIL` | Web Push contact email | Server only |
| `OWNER_PHONES` | Comma-separated owner SMS numbers | Server only |
| `NEXT_PUBLIC_OWNER_WHATSAPP` | Owner WhatsApp number | Client |
| `NEXT_PUBLIC_APP_URL` | Deployed app URL (for SMS links) | Client |
| `NEXT_PUBLIC_INSTAGRAM` | Instagram handle | Client |
| `NEXT_PUBLIC_FACEBOOK` | Facebook handle | Client |
| `NEXT_PUBLIC_TIKTOK` | TikTok handle | Client |
| `NEXT_PUBLIC_COMING_SOON` | Enable coming-soon mode | Client |

---

## 9. Original Client Dependencies (Must Replace for New Client)

### Hardcoded in Source Files
| File | Content to Replace |
|---|---|
| `src/components/Footer.jsx` | "UGs Kitchen", logo path `/logo-ugs.jpeg`, tagline "Homemade Ghanaian Food", "Built with ❤️ by BTS in Ghana" |
| `src/components/BranchSelector.jsx` | Logo path `/logo-ugs.jpeg`, "Welcome to UGs Kitchen!" |
| `public/manifest.json` | `"name": "UGs Kitchen"`, `"short_name": "UGs Kitchen"`, description |
| `src/lib/sms.js` | "UGs Kitchen" in every SMS template |
| `src/lib/whatsapp.js` | "UGs Kitchen" in every WhatsApp template, review URL |
| `src/pages/api/initiate-payment.js` | `@ugskitchen.com` email stub |

### Assets to Replace
| File | Replacement Needed |
|---|---|
| `public/logo-ugs.jpeg` | New restaurant logo |
| `public/color-code-ugs.jpeg` | Can be deleted |
| `public/icon-192.png`, `icon-512.png` | New app icons |
| All menu item images | New restaurant's food photos |
| `public/placeholder-food.jpg` | Branded placeholder |

### Database Records to Reset
- All menu categories and items (current data is for UGs Kitchen)
- All branches, delivery locations, and business hours
- All orders, reviews, customers (wipe before launch)
- All staff accounts

### Configuration to Replace
- Supabase project (new project for new client)
- Paystack account (new client's Ghana business account)
- SMS provider credentials
- VAPID keys (generate new set)
- All social media handles
- `NEXT_PUBLIC_APP_URL` (new domain)
- Vercel project (separate deployment)

---

## 10. Known Limitations and Risks

| Issue | Severity | Notes |
|---|---|---|
| Passwords stored in plaintext | High | `customers.password` not hashed. Acceptable for MVP but a security risk. |
| No product modifiers/add-ons | Medium | No size/topping/customization support. All items are flat. |
| Order history by `momo_number` | Medium | If customer changes phone, they lose order history. |
| WhatsApp notifications are manual | Low | Admin must click the wa.me link; not automated. |
| `NEXT_PUBLIC_ADMIN_PIN` exposed client-side | Medium | Visible in browser. Acceptable for internal tools with low risk profile. |
| Duplicate icon files in `public/` | Low | `icon-192.png.png` is an artifact; safe to delete. |
| PWA disabled in development | Info | Intentional; service worker only active in production. |
| No automated test suite | Medium | Regression testing is entirely manual. |
