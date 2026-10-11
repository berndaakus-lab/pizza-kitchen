# CapitalView Pizza — Rebrand Implementation Progress

> Tracks every step of the visual rebrand. Figma designs (storefront, category, checkout, closed state, PWA banner) are the source of truth for all decisions. No logic, API, or payment flows are modified — styling only.

---

## Agreed Decisions

- **App name:** CapitalView Pizza
- **Logo placeholder:** "CV" monogram (red square, white text) until real logo file provided
- **Primary:** `#C41C1C` (logo red circle)
- **Secondary:** `#F5C800` (logo yellow V mark)
- **Green / Success:** `#27A327` (logo green leaf)
- **Dark:** `#1A1A1A` (nav, footer)
- **Surface:** `#FFF9F5` (page background)
- **Heading font:** Sora (Black/ExtraBold/Bold)
- **Body font:** Inter (existing)
- **Nav:** Dark background `#1A1A1A`, white text — matches Figma exactly
- **Hero banner:** Red gradient left, decorative circles right, "Open now" green pill / "Closed now" white pill
- **Category cards:** Full-bleed image with bottom gradient overlay, white text on image (no separate text row below)
- **Item cards:** White card, yellow Popular badge, dark Out of Stock badge, red Add button, red price
- **Cart bar:** Dark background, red count badge, yellow total amount, "→" arrow
- **Promo banner:** Dark background (`#1A1A1A`→`#2C1810`), yellow "Limited Offer" badge, monospace countdown, code in yellow
- **Closed banner:** Solid brand-primary red card, white text
- **Footer:** Dark, CV monogram, "CapitalView Pizza", "Good food. Great company. Delivered."

---

## Step-by-Step Plan

### STEP 1 — Design tokens + global styles ✅ DONE
- `tailwind.config.js` — new color tokens, borderRadius, boxShadow, fontFamily
- `src/styles/globals.css` — Sora font import, body background → brand-surface

### STEP 2 — Storefront: nav, hero, closed banner ✅ DONE
- `src/pages/index.jsx`
  - Nav: dark background, CV monogram, white text, cart icon with red badge, user icon
  - Hero: red gradient, "Open now" / "Closed now" pill, Sora headline, address line
  - Closed banner: solid red card, white text with hours
  - Page title: "CapitalView Pizza"
  - theme-color: `#C41C1C`

### STEP 3 — Menu components ✅ DONE
- `src/components/MenuGrid.jsx`
  - Category cards: full-bleed image + gradient overlay + name/count on image
  - Item cards: white card, red price, yellow Popular, dark Out of Stock, red Add button
  - Quantity controls: red +/– buttons
  - Cart bar: dark bg, red count badge, yellow amount
  - Section headings: "What would you like?" / "Fresh from the oven."

### STEP 4 — Promo banner ✅ DONE
- `src/components/PromoBanner.jsx`
  - Dark background gradient
  - Yellow "Limited Offer" badge
  - Monospace countdown
  - Code pill: dark/transparent with yellow text

### STEP 5 — Footer ✅ DONE
- `src/components/Footer.jsx`
  - CV monogram (red square)
  - "CapitalView Pizza" name
  - New tagline
  - Social hover → brand-primary red
  - Removed "UGs Kitchen" and "BTS in Ghana" attribution

---

### STEP 6 — Checkout Page ✅ DONE
- `src/pages/checkout.jsx` (NEW — full page replacing drawer overlay)
  - Dark sticky header, back button, item count
  - All form + payment logic from OrderDrawer preserved verbatim
  - Empty cart auto-redirects to /
  - Inputs: border-brand-border focus:border-brand-primary
  - CTA: bg-brand-primary

### STEP 7 — Auth Modal ✅ DONE
- `src/components/AuthModal.jsx`
  - All bg-brand-brown → bg-brand-primary
  - All focus:border-brand-orange → focus:border-brand-primary
  - All text-brand-orange → text-brand-primary

### STEP 8 — Branch Selector ✅ DONE
- `src/components/BranchSelector.jsx`
  - "UGs Kitchen" → "CapitalView Pizza"
  - logo-ugs.jpeg → CV monogram div (red square, white "CV")
  - focus:border-brand-orange → focus:border-brand-primary
  - active:border-brand-primary, icon: text-brand-primary

### STEP 9 — Order Tracker (PayStatus) ✅ DONE
- `src/components/PayStatus.jsx`
  - Countdown ring stroke: #C41C1C (brand-primary)
  - Status headline: font-display (Sora)
  - Credential card: bg-brand-cream border-brand-primary/30
  - All text/bg brand-orange → brand-primary
  - "Order More Food" button: bg-brand-primary

### STEP 10 — Order History page ✅ DONE
- `src/pages/orders.jsx`
  - Page title: CapitalView Pizza
  - Status badges: new palette (cream/primary for preparing, brand-error for failed/cancelled)
  - Active order border: brand-primary/40
  - Item prices: text-brand-primary
  - Countdown ring: #C41C1C
  - Reorder button: ghost border-brand-primary text-brand-primary
  - "Order Now" button: bg-brand-primary
  - Page bg: brand-surface

### STEP 11 — Profile page ✅ DONE
- `src/pages/profile.jsx`
  - Page title: CapitalView Pizza
  - Avatar gradient: brand-primary red
  - Camera button: bg-brand-primary
  - Stats icon: text-brand-primary
  - All focus:border-brand-orange → focus:border-brand-primary
  - All bg-brand-brown → bg-brand-primary
  - Page bg: brand-surface

### STEP 12 — Review page ✅ DONE
- `src/pages/review.jsx`
  - Star fill/stroke: #F5C800 (brand-secondary yellow)
  - Rating label: text-brand-secondary
  - logo-ugs.jpeg → CV monogram div
  - "UGs Kitchen" → "CapitalView Pizza"
  - All bg-brand-brown → bg-brand-primary
  - focus:border-brand-primary
  - Page bg: brand-surface

### STEP 13 — Admin panel ✅ DONE
- `src/pages/admin.jsx`
  - Page title: CapitalView Pizza
  - Login: CV monogram div, "CapitalView Pizza · Staff & Admin"
  - Login button: bg-brand-primary
  - Status badge palette: cream/primary for preparing, brand-error for failed/cancelled
  - All bg-brand-brown → bg-brand-primary
  - All text-brand-orange → text-brand-primary
  - All bg-orange-50/100 → bg-brand-cream
  - focus:border-brand-primary
  - "UGs Kitchen —" → "CapitalView Pizza —"

### STEP 14 — Splash + Coming Soon ✅ DONE
- `src/components/SplashScreen.jsx` — bg #FFF9F5, loading dots brand-primary, tagline updated
- `src/components/ComingSoon.jsx` — "CapitalView Pizza" name, contact email updated

### STEP 15 — PWA manifest + icons ✅ DONE
- `public/manifest.json` — name "CapitalView Pizza", short_name "CV Pizza", theme_color #C41C1C, background_color #FFF9F5

### STEP 16 — SMS / WhatsApp templates ✅ DONE
- `src/lib/sms.js` — all "CapitalView Pizza", sender ID CVPizza
- `src/lib/whatsapp.js` — all "CapitalView Pizza"
- `src/pages/api/auto-ready.js`, `cron/order-ready.js`, `forgot-password.js` — all updated

### STEP 17 — Payment API ✅ DONE
- `src/pages/api/initiate-payment.js` — reference prefix CVP-, email @capitalviewpizza.com

### STEP 18 — Final cleanup ✅ DONE
- All `brand-orange` → `brand-primary` across entire codebase
- All `brand-brown` → `brand-dark` across entire codebase
- All localStorage/sessionStorage keys: ugs_* → cv_*
- All worker/push notification strings updated
- Admin page: full-width desktop layout (max-w-[1400px]), 4-col stats, 2/3-col orders grid
- Zero "UGs Kitchen" or "ugs" references remain in source files

---

## What is NEVER changed
- Cart logic (CartContext)
- Payment flow (initiate-payment, submit-otp, verify-payment, webhook)
- Supabase queries and data fetching
- Auth logic (AuthContext, signIn, signUp)
- Business hours check (isOpen, openHoursToday)
- Realtime subscriptions
- Push notification logic
- SMS sending logic (only the template text changes)
- Admin CRUD operations
- Excel export
- Any API route behavior
