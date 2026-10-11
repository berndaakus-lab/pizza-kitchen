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

### STEP 6 — Order Drawer ⬜ TODO
- `src/components/OrderDrawer.jsx`
  - Dark drawer handle
  - White surface, rounded top
  - Form inputs: border-2 brand-border, focus brand-primary
  - CTA button: brand-primary red, full-width
  - Warning text: already red — keep
  - Loading spinner: brand-primary color

### STEP 7 — Auth Modal ⬜ TODO
- `src/components/AuthModal.jsx`
  - Slide-up, white card, rounded top
  - Tab active: brand-primary underline
  - Inputs: match form standard
  - Primary button: brand-primary

### STEP 8 — Branch Selector ⬜ TODO
- `src/components/BranchSelector.jsx`
  - Replace "UGs Kitchen" → "CapitalView Pizza"
  - Replace logo-ugs.jpeg → CV monogram
  - Input: match form standard
  - Row hover: brand-muted

### STEP 9 — Order Tracker (PayStatus) ⬜ TODO
- `src/components/PayStatus.jsx`
  - Countdown ring stroke: brand-primary `#C41C1C`
  - Status headline: Sora font
  - Credential card: brand-cream background

### STEP 10 — Order History page ⬜ TODO
- `src/pages/orders.jsx`
  - Order cards: white, shadow-card
  - Status badges: new palette
  - Reorder button: ghost brand-primary

### STEP 11 — Profile page ⬜ TODO
- `src/pages/profile.jsx`
  - Form inputs: match standard
  - Save button: brand-primary
  - Sign out: brand-error

### STEP 12 — Review page ⬜ TODO
- `src/pages/review.jsx`
  - Star rating: brand-secondary yellow
  - Submit button: brand-primary

### STEP 13 — Admin panel ⬜ TODO
- `src/pages/admin.jsx`
  - Login: CV monogram, brand-primary button
  - Tab active: brand-primary underline
  - Status badges: new palette
  - Save/action buttons: brand-primary
  - Danger buttons: brand-error

### STEP 14 — Splash + Coming Soon ⬜ TODO
- `src/components/SplashScreen.jsx` — brand-primary background, CV logo
- `src/components/ComingSoon.jsx` — brand-primary background, white text

### STEP 15 — PWA manifest + icons ⬜ TODO
- `public/manifest.json` — name, theme_color, background_color
- Icons: update when real logo is provided

### STEP 16 — SMS / WhatsApp templates ⬜ TODO
- `src/lib/sms.js` — replace "UGs Kitchen" → "CapitalView Pizza"
- `src/lib/whatsapp.js` — same

### STEP 17 — Payment API stub ⬜ TODO
- `src/pages/api/initiate-payment.js` — replace @ugskitchen email stub

### STEP 18 — Final review + regression test ⬜ TODO
- Run regression-test-plan.md manually
- Verify no "UGs Kitchen" text remains anywhere
- Commit and push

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
