# Figma Redesign Prompt — CapitalView Pizza  Ordering Platform

> This prompt is self-contained. Copy it directly into Figma AI or hand it to a Figma designer. No other documents are required to understand the design task.

---

## Project Context

This is an existing, fully functional multi-category restaurant online ordering platform built with Next.js 14. It is a Progressive Web App (PWA) optimized for mobile browsers on Android and iOS.

The platform is being visually rebranded for a new restaurant client whose menu includes pizza as a primary item alongside a full range of other food and drink categories (burgers, rice dishes, chicken, local Ghanaian dishes, noodles, fries, desserts, and drinks).

**The goal is a complete visual redesign — not a rebuild.** Every interaction, screen, and data flow already exists in the codebase. The designer's job is to redesign the visual presentation of existing screens while keeping all functionality intact.

Do not design features that do not exist. Do not design new payment methods, new customization flows, or new admin capabilities. If a screen is not listed in this prompt, it does not exist in the application.

---

## Design Objectives

1. **Premium restaurant experience** — The UI should feel like a well-designed food app; not a generic e-commerce template.
2. **Pizza-inspired initial branding** — Use warm reds, amber accents, and dark backgrounds as the primary visual language. The branding will be replaced with official assets once provided.
3. **Mobile-first** — The primary user is ordering food on their smartphone. Design for 375px minimum width first.
4. **Clear visual hierarchy** — Food photography, prices, and the "Add to Cart" action must be immediately legible.
5. **Consistent design system** — All components should feel like they belong to one system; no ad hoc decisions per screen.
6. **Accessible** — Minimum 4.5:1 contrast for body text; 44px minimum touch targets.

---

## Design System

### Colors

All three primary colors are taken directly from the client's logo (red circle + yellow V mark + green leaf).

| Token | Hex | Source | Usage |
|---|---|---|---|
| Primary | `#C41C1C` | Logo red circle | CTA buttons, prices, active states, key accents |
| Secondary | `#F5C800` | Logo yellow V mark | Popular badge, countdown, promo highlights |
| Green | `#27A327` | Logo green leaf | Delivered / success states, freshness accents |
| Dark | `#1A1A1A` | Neutral | Nav, footer background, primary text |
| Surface | `#FFF9F5` | Neutral warm | Page background |
| Muted | `#F2EBE3` | Neutral warm | Card backgrounds, input fill, skeleton |
| Cream | `#FEF3E2` | Neutral warm | Section backgrounds, selected states |
| Error | `#A01515` | Primary darkened | Cancelled / failed status, field errors |
| Text Subtle | `#6B6B6B` | Neutral | Secondary text, labels, captions |
| Border | `#E8DDD5` | Neutral warm | Input borders, dividers |
| White | `#FFFFFF` | — | Card surfaces, modals |

### Typography

Primary: **Sora** (headings and display). Body: **Inter** (all UI text, labels, prices).

| Name | Size | Weight |
|---|---|---|
| Display XL | 28px | 900 Black |
| Display LG | 22px | 800 ExtraBold |
| Display MD | 18px | 700 Bold |
| Body LG | 16px | 600 SemiBold |
| Body MD | 14px | 500 Medium |
| Body SM | 13px | 400 Regular |
| Label XS | 11px | 700 Bold |

### Spacing — 4px base unit
4, 8, 12, 16, 20, 24, 32, 48px

### Border Radii
8px (badges/chips), 12px (inputs/small cards), 16px (standard cards/buttons), 20px (item cards/modals), 24px (drawer/selector), 9999px (pills, avatars, icon buttons)

### Shadows
- Card at rest: `0 1px 4px rgba(0,0,0,0.06)`
- Elevated: `0 4px 16px rgba(0,0,0,0.10)`
- Bottom drawer: `0 -8px 40px rgba(0,0,0,0.18)`
- Primary button: `0 2px 8px rgba(214,40,40,0.30)`

### Buttons

| Variant | Fill | Text | Usage |
|---|---|---|---|
| Primary | `#C41C1C` | White | Place Order, Add to Cart, Save |
| Secondary | `#1A1A1A` | White | Cart bar "View Order" |
| Ghost | Transparent | `#C41C1C` | Secondary CTA, outline actions |
| Muted | `#F2EBE3` | `#1A1A1A` | Close, Cancel, Back |
| Danger | `#A01515` | White | Delete, Cancel order |
| Disabled | `#F2EBE3` | `#6B6B6B` | Out of stock, closed branch |

Sizes: Large `52px tall` (full-width), Medium `44px tall`, Small `32px tall`, Icon `36×36px` (circle).

---

## Customer-Facing Screens

---

### SCREEN 1 — Homepage / Storefront

**Purpose:** The main entry point. Shows the menu and lets customers order.

**Layout (top to bottom):**
1. **Navigation bar** (sticky, dark background `#1A1A1A`, height 60px):
   - Left: Restaurant logo `[RESTAURANT LOGO]` + name `[RESTAURANT NAME]`
   - Right: Shopping bag icon with item-count badge (primary red); user/account icon
2. **Hero banner** (gradient, warm reds/amber):
   - Top: Branch name in small caps label
   - Main headline: e.g. "Fresh Pizza, Fast Delivered" (Display XL, white, bold)
   - Sub-copy: Branch address (Body MD, white/80% opacity)
   - Border radius: 20px; horizontal margin: 16px
3. **Promo Banner** (conditional, see SCREEN 9 — Promo Banner)
4. **Business hours notice** (conditional, red card): shown only when branch is closed. Title: "We are currently closed 🔒". Sub-copy: today's hours or "Closed today". Fully replaces the actionable menu.
5. **Menu section heading**: "What would you like?" (Display MD), sub-copy "Pick a category"
6. **Category grid** (2 columns, 12px gap):
   - Each card: full-bleed image, gradient overlay at bottom, category name bold white, item count small
   - Aspect ratio: 4:3
   - Border radius: 20px
   - Press state: `scale(0.97)`
7. **Reviews strip** (horizontal scrollable row, at bottom of page):
   - Section heading "What our customers say"
   - Each card: star rating, comment (2-line clamp), customer name, date
8. **Footer** (dark background):
   - Logo, restaurant name, tagline
   - Social media icons (Instagram, Facebook, TikTok)
   - Copyright line, admin link

**Empty states:**
- No menu items: friendly message with icon
- Loading: 2-column skeleton grid (pulse animation)

**Key interactions:**
- Tap category card → navigate into that category's items (same page, new view)
- Tap cart icon or floating cart bar → open Order Drawer (slides up from bottom)
- Tap account icon → account menu dropdown (name, Orders link, Profile link, Sign Out)

---

### SCREEN 2 — Category Items View (within Homepage)

**Purpose:** Shows all items in a selected category. Accessed by tapping a category card.

**Layout:**
1. Sticky header: Back button (left), category name + item count (center)
2. 2-column item card grid (below sticky header)
3. Cart floating bar (bottom, sticky) — appears when cart has items

**Item card:**
- Aspect ratio 4:3 image at top (full-bleed, `border-radius-xl` on top corners)
- "Popular" badge (amber pill, top-left corner of image)
- "Out of Stock" badge (dark pill, top-left corner — replaces Popular)
- "Not Available" (when branch is closed — same appearance as Out of Stock)
- Below image: name (Display MD / Body LG bold), description (Body SM, 2-line clamp, gray), wait time (clock icon + "~X min", tiny gray), price (Display MD, primary red bold)
- Below price: Full-width Add button (Primary variant)
- When item in cart: quantity control row (– button / count / + button) replaces Add button

---

### SCREEN 3 — Order Drawer (Checkout)

**Purpose:** Slide-up from bottom. Reviews cart and collects order information.

**Layout:**
1. Handle bar (gray pill, centered, top)
2. Header: "Your Order" (Display MD bold) + Close ✕ button (right, circle, muted)
3. Error toast (red, dismissible — appears above all content when payment fails)
4. Scrollable body:
   a. Cart items list — each item: name bold, description small gray, price formula ("GH₵X × N = GH₵Y"), quantity +/– controls
   b. Delivery location dropdown (labeled "Delivery Location")
   c. Customer name input (labeled "Your Name") — pre-filled if logged in
   d. MoMo number input (labeled "MoMo Number")
   e. Optional notes input (labeled "Special Instructions")
   f. GPS share button (optional)
5. Sticky footer (not scrollable):
   - Warning: "⚠️ Confirmed orders cannot be cancelled" (red, bold, center-aligned)
   - Note: "Note: Delivery fee is not included in this total" (red, center-aligned)
   - Place Order CTA button (Primary, full-width, "Place Order & Pay GH₵ X.XX")

**States:**
- **Loading** (after CTA tap): spinner replaces CTA button; "Confirming your payment…" text
- **OTP input** (Vodafone numbers): OTP field + Submit button appear; loading state during OTP submission

---

### SCREEN 4 — Payment Success / Order Tracker

**Purpose:** Full-screen overlay. Confirms payment and tracks live order status.

**Layout:**
1. Top: Restaurant logo (small, centered)
2. Order ID badge (e.g. "#ABC123")
3. Status headline (changes with each status):
   - "Payment Confirmed! 🎉" → "Preparing your order 👨‍🍳" → "Your order is ready! 📦" → "Delivered! 🎉"
4. **Countdown ring** (SVG circle): large (200px diameter), primary color stroke, countdown text inside ("XX min remaining")
5. Status sub-copy (changes with status)
6. **New account card** (conditional — only for first-time customers): shows username and temporary password with copy-to-clipboard button
7. Bottom: "Order More Food" button (muted variant)

**Ring behavior:** Ring depletes clockwise from full to empty over the estimated wait time. Disappears when order is ready/delivered.

---

### SCREEN 5 — Order History

**Purpose:** Customer's past and active orders. Requires sign-in.

**Layout:**
1. Header: "My Orders" + Back button
2. Order cards (list, full-width):
   - Order ID, date/time, item summary (comma-separated), total amount
   - Status badge (color-coded)
   - If preparing: mini countdown ring
   - "Reorder" button (ghost variant)

**Status badge colors:**
- Paid / Preparing / Ready → Primary or Accent
- Delivered → Success green
- Cancelled / Failed → Error red
- Pending → Muted gray

---

### SCREEN 6 — Customer Profile

**Purpose:** Account management. Requires sign-in.

**Layout:**
1. Avatar (circle, 80px) with upload affordance
2. Editable fields: Name, Contact Phone, Password
3. Save button (Primary)
4. Sign Out button (Ghost / Danger)

---

### SCREEN 7 — Review Page

**Purpose:** Single-use, token-gated review submission (accessed via SMS link).

**States:**
- Loading: spinner
- Valid: review form
- Invalid / Expired / Already Used: friendly message card with icon and explanation
- Submitted: thank-you message

**Form layout:**
1. Restaurant logo + "How was your experience?" headline
2. Customer name and order reference (pre-filled, not editable)
3. Star rating (5 stars, large 44px tap targets, hover/selected states)
4. Rating label below stars (e.g. "Excellent!", "Good", "Poor")
5. Comment textarea (optional, "Tell us more…")
6. Submit button (Primary, full-width)

---

### SCREEN 8 — Auth Modal

**Purpose:** Sign-in / Register overlay.

**Tabs:** "Sign In by Phone" | "Sign In with Username" | "Register"

**Sign in by phone:** Phone number input + Continue button
**Sign in with credentials:** Username input + Password input + Sign In button
**Register:** Name input + Phone input + Create Account button

**Footer:** "Continue as guest" text link (dismisses modal)

---

### SCREEN 9 — Promo Banner

**Purpose:** Dismissible promotional banner shown on homepage, above the menu.

**Layout:**
- Full-width card (within page horizontal padding)
- If image provided: full-bleed image with gradient overlay (image fills card background)
- If no image: decorative gradient background (primary to accent) with abstract shapes
- "🎉 Limited Offer" pill badge (top-left corner)
- Title (Display LG, white, bold)
- Subtitle (Body MD, white/80%)
- Countdown: "Ends in X d X h X m X s" (monospace or tabular numerals)
- Promo code pill (if set): dark pill with code text + "Copy" affordance
- Dismiss ✕ button (top-right corner, circle, white/30% background)

---

### SCREEN 10 — Branch Selector

**Purpose:** Full-screen overlay when branch is not selected. Cannot be dismissed until a branch is chosen.

**Layout:**
- Dark overlay background
- White card (rounded-top on mobile, centered rounded card on desktop)
- Logo centered at top
- Headline: "Welcome to [RESTAURANT NAME]!"
- Sub-copy: "Select your nearest branch to order"
- Search input (with magnifier icon, clear button)
- Branch list (scrollable):
  - Each branch: location pin icon (left), branch name (bold), address (gray), chevron (right)
- "More branches coming soon" note at bottom

---

### SCREEN 11 — Coming Soon

**Purpose:** Replaces the entire app before launch.

**Design:** Branded holding page. Logo, restaurant name, tagline, "Coming Soon" headline, optionally a phone number or WhatsApp link.

---

### SCREEN 12 — Splash Screen

**Purpose:** Brief branded intro on first load.

**Design:** Logo centered on brand-primary red background, smooth fade-out after ~1.5 seconds.

---

## Administrative Screens

The admin interface should feel visually consistent with the storefront (same fonts, colors, border radii) but is optimized for dense operational use. Customers never see the admin.

---

### ADMIN — Login

PIN-based login for admin and staff.

**Layout:** Centered card. Restaurant logo. Two inputs (username, PIN). "Sign In" button (Primary). Error message inline.

---

### ADMIN — Dashboard / Orders Tab

**Layout:**
1. Stats row (4 cards): Total Revenue, Orders Today, Pending, Failed
2. Date picker + status filter tabs
3. Order cards (list):
   - Left: order number badge + customer name
   - Center: items summary, location
   - Right: total (bold) + status badge + timestamp
4. Floating: Export button (Excel icon)
5. Refresh button

**Status badge palette (consistent across all admin screens):**
- `pending` → Gray
- `awaiting_payment` → Blue
- `paid` → Amber/accent
- `preparing` → Orange
- `ready` → Primary red
- `delivered` → Success green
- `cancelled` → Error red
- `failed` → Dark gray

---

### ADMIN — Order Detail Modal (slide-up)

**Layout:**
- Header: Order ID + status badge
- Customer info section (cream background): Name, Location (with Maps link), MoMo, Timestamp, Total
- Delivered by / Actioned by row (when set)
- Special instructions card (yellow, conditional)
- Items list with per-item totals
- Wait time extension buttons (+5 / +10 / +15 min)
- Status update grid (2×3 grid of status buttons)

---

### ADMIN — Menu Tab

**Layout:**
- Category list (cards with image, name, item count, active toggle, edit/delete icons)
- Per-category item list (expandable or nested list)
- "Add Category" and "Add Item" buttons

**Create/Edit Modal:** Name, description, price, category, branch, availability toggle, image upload area

---

### ADMIN — Promos Tab

**Layout:**
- Promo cards (list): title, status, end date, toggle, edit, delete
- Create/Edit form: title, subtitle, promo code (optional), end date/time, image upload

---

### ADMIN — Branches Tab

**Layout:**
- Branch cards: name, address, active toggle, edit/delete
- Edit form: name, slug, address, phone, WhatsApp, delivery locations (tag list), SMS recipients (tag list), business hours (day-by-day open/close/closed toggles), active toggle, sort order

---

### ADMIN — Staff Tab

**Layout:**
- Staff cards: name, username, role badge, branch, active toggle, edit/delete
- Create/Edit form: name, username, PIN, role, branch assignment

---

### ADMIN — Reviews Tab

**Layout:**
- Review cards: stars (visual), comment, customer name, date, approve/reject toggle, delete button

---

## Multi-Category Menu Requirement

Design all menu components (category cards, item cards, quantity controls, cart items) to be fully generic:

- Do NOT use pizza-specific terminology in any component label ("Crust", "Topping", "Size")
- DO use generic terms: "Item", "Add to Order", "Your Order", "Quantity"
- Category cards must look equally good for "Pizza", "Drinks", "Rice Dishes", "Chicken", "Desserts"
- Item cards must work for both a pizza (with a round food image) and a drink (with a bottle/glass image)
- The "Add" button and quantity controls are identical for all item types
- The cart shows all item types uniformly (name, price, quantity)
- No item type requires a special card variant or additional UI controls

The categories and items shown in the design may include examples like Pizza, Burgers, Jollof Rice, Fried Chicken, Natural Juice, and Fries — but these examples are configurable from the restaurant's admin panel. New categories must not require code changes.

---

## Responsive Requirements

- **Mobile (375px–430px):** Primary design target. All screens must be fully functional.
- **Tablet (768px):** Admin panel tested at this width; customer screens remain centered at max 512px.
- **Desktop (1024px+):** Customer screens centered, cream background fills edges. Admin panel may expand slightly.
- No horizontal scroll at any breakpoint.
- Drawers and modals slide up from the bottom on all screen sizes.
- Bottom navigation / cart bar stays above mobile browser chrome.

---

## Figma Deliverables

Please produce:

1. **Design system page:**
   - Color palette swatches with hex codes and usage labels
   - Typography scale specimens
   - Spacing tokens
   - Button variants (all states: default, hover, active, disabled)
   - Form controls (default, focus, error, disabled)
   - Status badges (all 8 statuses)
   - Card components and shadows
   - Icon set selection

2. **Customer-facing screens** (mobile 390×844, plus desktop 1440px frame):
   - Homepage (with and without promo banner; with and without closed-branch notice)
   - Category items view
   - Order Drawer (4 states: cart review, form fill, loading, OTP)
   - Payment success / order tracker (4 status states)
   - Order history
   - Customer profile
   - Review page (form state + expired/submitted states)
   - Auth modal (3 tabs)
   - Promo banner (with image + without image variants)
   - Branch selector
   - Coming soon page
   - Splash screen
   - PWA install banner

3. **Admin screens** (tablet 768px, desktop 1440px):
   - Login
   - Orders tab (with order list)
   - Order detail modal
   - Menu tab
   - Menu item create/edit modal
   - Promos tab
   - Branches tab
   - Staff tab
   - Reviews tab

4. **Component library** with:
   - Menu category card (with image, without image, hover state)
   - Menu item card (in-stock, out-of-stock, in-cart, closed/disabled)
   - Order card (all status variants)
   - Status badge (all 8 variants)
   - Cart floating bar
   - Quantity control row
   - Star rating component (all states)
   - Review card
   - Promo banner card

5. **Annotations** on each screen:
   - Which elements contain live data (DB-driven, do not hardcode)
   - Which interactions trigger navigation or state change
   - Which behaviors must remain unchanged

6. **Screen-to-file mapping:** A table in the Figma description listing each designed screen alongside its corresponding source file in the codebase.
