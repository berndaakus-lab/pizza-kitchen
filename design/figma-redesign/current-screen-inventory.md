# Current Screen Inventory

> Every screen and significant UI state verified from the actual codebase. Desktop and mobile behavior are identical (mobile-first, max-w-lg centered layout).

---

## Customer-Facing Screens

---

### SCREEN 1 — Homepage / Storefront
**File:** `src/pages/index.jsx`
**Purpose:** Main entry point. Displays the menu and allows ordering.

**Functionality:**
- Branch selector auto-shows if branch not saved in localStorage
- Hero banner (gradient) shows branch name and address
- Promo banner (PromoBanner) shows active promotion with countdown
- Business hours check: if branch is closed, a "We are closed" banner appears and menu cards are disabled
- Menu categories display as a 2-column grid; selecting a category shows its items
- Cart floating button appears when items are in cart
- User account menu (top-right) shows name, links to orders/profile, logout
- Sign-in / Register modal accessible from account icon
- Reviews section (ReviewSection) shows last 10 approved reviews as horizontal scrollable strip

**Data displayed:**
- Branch name, address (from BranchContext / Supabase `branches`)
- Active promo (from Supabase `promos` where `is_active = true` and `ends_at > now()`)
- Menu categories (from Supabase `categories` where `is_active = true`)
- Menu items (from Supabase `menu_items` where `is_active = true`)
- Reviews (from Supabase `reviews` where `approved = true`, last 10)

**User actions:**
- Switch branch
- Browse categories → items
- Add/remove items to cart
- Open cart drawer
- Sign in / register
- View orders, profile, sign out

**API / DB:** Supabase reads on `branches`, `categories`, `menu_items`, `reviews`, `promos`

**Redesignable:** Hero banner, category grid cards, item cards, navigation bar, account menu, promo banner, reviews strip, footer, typography, colors, spacing

**Must not change:** Cart state, branch selection logic, menu data binding, business hours check, payment flow entry point

---

### SCREEN 2 — Branch Selector Modal
**File:** `src/components/BranchSelector.jsx`
**Purpose:** Full-screen overlay to select a branch before ordering.

**Functionality:**
- Shows on first visit (no saved branch) or when "Switch Branch" is clicked
- Dismissible only after a branch is selected
- Search input filters branches by name or address
- Selecting a branch saves to localStorage and dismisses the overlay

**Data displayed:** All active branches (name, address) from Supabase `branches`

**User actions:** Search, select branch, dismiss (if already selected)

**Redesignable:** Card layout, logo placement, typography, search bar, colors, animation

**Must not change:** Branch selection logic, localStorage persistence, auto-dismiss behavior

---

### SCREEN 3 — Order Drawer (Checkout)
**File:** `src/components/OrderDrawer.jsx`
**Purpose:** Slide-up drawer for reviewing cart and placing an order.

**States:** Cart review → Form fill → Loading (payment initiation) → OTP input (Vodafone) → Polling (payment confirmation)

**Functionality:**
- Shows cart items with quantity controls
- Customer name (auto-filled if logged in), MoMo number, delivery location, optional notes
- Optional GPS location sharing (appends Google Maps URL)
- Inline field validation with error messages
- Warning: "Confirmed orders cannot be cancelled"
- Note: "Delivery fee not included in this total"
- Paystack MoMo charge initiation on submit
- OTP input screen for Vodafone numbers
- Polling screen with spinner while awaiting payment confirmation
- 3-minute hard timeout

**Data displayed:** Cart items, branch delivery locations, customer name (from AuthContext)

**User actions:** Add/remove items, select location, enter name/MoMo/notes, share GPS, place order, submit OTP, close drawer

**API:** `POST /api/initiate-payment`, `POST /api/submit-otp`, `GET /api/verify-payment`; Supabase Realtime on `orders`

**Redesignable:** Drawer styling, item card appearance, form layout, button styles, warning labels, animations

**Must not change:** Cart logic, payment flow, OTP flow, polling logic, field validation rules, GPS logic

---

### SCREEN 4 — Payment Success / Order Tracker (PayStatus)
**File:** `src/components/PayStatus.jsx`
**Purpose:** Full-screen overlay shown after payment succeeds. Tracks live order status.

**States:** Confirming → Preparing (countdown ring) → Ready → Delivered / Cancelled

**Functionality:**
- SVG countdown ring showing estimated wait time
- Polls `GET /api/order-status` every 30 seconds for updated wait time
- Supabase Realtime patches live status changes
- "auto-ready" fires after countdown elapses via `POST /api/auto-ready`
- Shows new account credentials (username + temp password) if first-time customer
- Dismiss button returns to homepage with cart cleared

**Data displayed:** Order ID, customer name, status, wait time, new account credentials (if applicable)

**User actions:** Dismiss ("Order More Food"), view status

**Redesignable:** Status ring, status labels, card layout, typography, animations, credential card

**Must not change:** Realtime subscription, polling logic, auto-ready call, credential display logic

---

### SCREEN 5 — Order History
**File:** `src/pages/orders.jsx`
**Purpose:** Customer's past and active orders. Auth-guarded.

**Functionality:**
- Redirects to `/?signin=1` if not logged in
- Loads orders where `momo_number = customer.phone`
- Supabase Realtime patches live status for active orders
- Active orders show a countdown ring (same SVG component as PayStatus)
- Reorder button re-adds items to cart and navigates to homepage
- Order grouped by status; cancelled/failed shown at bottom

**Data displayed:** Order list (ID, date, items, total, status, wait time)

**User actions:** Reorder, view status

**API:** Supabase `orders` read; Realtime channel; `POST /api/auto-ready`

**Redesignable:** Order card layout, status badge styles, countdown ring, reorder button

**Must not change:** Auth guard, order filtering logic, Realtime subscription, reorder logic

---

### SCREEN 6 — Customer Profile
**File:** `src/pages/profile.jsx`
**Purpose:** Customer manages their account. Auth-guarded.

**Functionality (assumed from AuthContext):**
- Edit name, contact phone (separate from MoMo), avatar
- Change password
- Sign out

**Data displayed:** Customer name, phone, contact phone, username

**Redesignable:** Form layout, avatar upload, button styles

**Must not change:** Auth update logic, password update API call

---

### SCREEN 7 — Review Page
**File:** `src/pages/review.jsx`
**Purpose:** Token-gated, single-use review submission.

**States:** Loading → Valid (show form) → Invalid / Expired / Already Used → Submitted

**Functionality:**
- Reads `?token=` URL parameter
- `GET /api/review/validate` on mount
- Star rating (1–5) with hover labels
- Optional comment textarea
- `POST /api/review/submit` on submit
- Token valid 24 hours, single use

**Data displayed:** Customer name (from token), order ID reference

**User actions:** Select star rating, write comment, submit

**Redesignable:** Star rating component, form layout, state screens (expired/invalid/submitted), typography

**Must not change:** Token validation logic, submission API, expiry behavior

---

### SCREEN 8 — Auth Modal
**File:** `src/components/AuthModal.jsx`
**Purpose:** Sign-in / sign-up overlay accessible from homepage.

**States:** Phone sign-in → Credentials sign-in → Register

**Functionality:**
- Phone-based lookup (returns existing account)
- Username + password sign-in
- New account registration (name + phone)
- "Continue as guest" dismisses modal

**Redesignable:** Modal layout, input styles, tab styles, button styles

**Must not change:** Auth logic (signInByPhone, signInByCredentials, signUp from AuthContext)

---

### SCREEN 9 — Promo Banner
**File:** `src/components/PromoBanner.jsx`
**Purpose:** Dismissible promotional banner shown on homepage.

**States:** Loading (hidden) → Active (with countdown) → Expired (hidden) → Dismissed

**Functionality:**
- Fetches active promo from Supabase
- Live countdown to `ends_at`
- Shows image (full-width with gradient overlay) or decorative fallback
- Promo code pill (optional)
- Dismiss (✕) button

**Redesignable:** Banner layout, image presentation, countdown display, typography, animation, color scheme

**Must not change:** Countdown logic, dismiss behavior, DB fetch logic

---

### SCREEN 10 — Coming Soon
**File:** `src/components/ComingSoon.jsx`
**Purpose:** Replaces entire app when `NEXT_PUBLIC_COMING_SOON=true`.

**Redesignable:** Everything (placeholder screen)

---

### SCREEN 11 — Splash Screen
**File:** `src/components/SplashScreen.jsx`
**Purpose:** Brief branded screen on first app load.

**Redesignable:** Logo, colors, animation, duration

---

### SCREEN 12 — PWA Install Banner
**File:** `src/components/InstallBanner.jsx`
**Purpose:** Prompts browser PWA install.

**Redesignable:** Banner layout, copy, button styles

---

## Admin Screens

**File:** `src/pages/admin.jsx` (all admin UI is in a single file; tabs switch views)

---

### ADMIN SCREEN 1 — Login
**Purpose:** PIN-based login for admin and staff.

**Functionality:** Username + PIN entry. Admin uses env credentials; staff uses DB lookup. Role determines which tabs are visible.

**Redesignable:** Form layout, branding, button styles

**Must not change:** Auth logic, role detection

---

### ADMIN SCREEN 2 — Dashboard / Orders Tab
**Purpose:** Main operational view. Shows today's orders.

**Functionality:**
- Stats row: revenue, order count, pending, failed
- Date picker to view past days
- Status filter tabs
- Order cards with customer name, location, items summary, total, status badge
- Click order → OrderModal (detail + status controls)
- Excel export (today / by date / all time / filtered)
- Live refresh (manual button)

**Redesignable:** Stats cards, order card layout, status badges, filter tabs, export button

**Must not change:** Order data fetching, status update flow, export logic

---

### ADMIN SCREEN 3 — Order Detail Modal
**Purpose:** Full order details + status management.

**Functionality:**
- Customer name, location (with Google Maps link), MoMo, timestamp, total
- Delivered by, actioned by (staff accountability)
- Special instructions (if any)
- Items list with prices
- Wait time extension buttons (+5/+10/+15 min)
- Status update grid (6 statuses)

**Redesignable:** Modal layout, info rows, status button grid, typography

**Must not change:** Status update API call, actioned_by logging, wait time logic

---

### ADMIN SCREEN 4 — Menu Tab
**Purpose:** Manage menu categories and items.

**Functionality:**
- Category list: toggle active, reorder, edit, delete, upload image
- Item list per category: toggle availability, edit, delete, upload image
- Create/edit modal for both categories and items
- Branch assignment for items

**Redesignable:** Category/item card layout, form modals, image upload UI

**Must not change:** CRUD operations, image upload API, availability toggle logic

---

### ADMIN SCREEN 5 — Promos Tab
**Purpose:** Manage promotional banners.

**Functionality:**
- Create/edit promo (title, subtitle, optional code, end date/time)
- Image upload after save
- Toggle active/inactive
- Delete promo

**Redesignable:** Promo card layout, form layout, image upload

**Must not change:** Save/delete logic, image upload API

---

### ADMIN SCREEN 6 — Branches Tab
**Purpose:** Manage restaurant branches.

**Functionality:**
- Full CRUD for branches (name, slug, address, phone, WhatsApp)
- Delivery locations tag list
- SMS recipients tag list
- Business hours per day (open/close/closed toggle)
- Active toggle, sort order

**Redesignable:** Branch card layout, form layout, tag inputs, business hours UI

**Must not change:** Save/delete logic, business hours data format

---

### ADMIN SCREEN 7 — Staff Tab (Admin only)
**Purpose:** Manage staff accounts.

**Functionality:**
- Create/edit staff (username, PIN, name, role, branch)
- Roles: admin, staff, delivery
- Toggle active/inactive
- Delete account

**Redesignable:** Staff card layout, form modal, role display

**Must not change:** Staff CRUD logic, role validation

---

### ADMIN SCREEN 8 — Reviews Tab (Admin only)
**Purpose:** Review moderation.

**Functionality:**
- List all reviews with rating, comment, customer name, date
- Approve / reject toggle
- Delete review

**Redesignable:** Review card layout, approval controls

**Must not change:** Approval update logic, delete logic

---

### ADMIN SCREEN 9 — Delivery View
**File:** `src/pages/delivery.jsx`
**Purpose:** Simplified view for delivery staff.

**Functionality:** Assumed to show ready-for-delivery orders. Exact implementation not fully audited — treat as separate screen requiring verification.

---

## Responsive Behavior

The application uses a mobile-first layout:
- All screens are designed for mobile (375px+) as the primary viewport
- Desktop simply centers the content at `max-w-lg` (512px) on a cream background
- No tablet-specific breakpoints are defined
- Modals and drawers slide up from the bottom on all screen sizes
- The admin panel uses the same mobile-first approach; it is intended to be used on a tablet or desktop but functions on mobile
