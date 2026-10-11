# Pizza Restaurant — Brand & Design Brief

> Brand colors are derived directly from the client's logo (red circle + yellow V mark + green leaf). All other placeholders (name, tagline, photography) remain to be confirmed by the client.

---

## 1. Product Positioning

A premium, modern restaurant online ordering platform. The restaurant's menu centers on pizza but extends to a full range of food and drink categories. The digital experience should feel as appetizing and trustworthy as walking into a well-run restaurant — fast, clear, and confident.

---

## 2. Target Audience

- Primarily mobile users (smartphone ordering on the go)
- Age 18–45; urban or peri-urban
- Familiar with MoMo payments
- Expects speed and reliability; low tolerance for friction
- Values visual appeal and food photography

---

## 3. Brand Personality

| Attribute | Description |
|---|---|
| Premium | Feels considered and quality-focused, not generic |
| Warm | Inviting, food-forward; not cold or clinical |
| Confident | Clear hierarchy; decisive calls-to-action |
| Approachable | Not intimidating; easy to use for all ages |
| Ghanaian | Speaks to a local audience; acknowledges local food culture |

---

## 4. Color Palette — Derived from Client Logo

The three logo colors (red circle, yellow V mark, green leaf) form the foundation of the entire design system. Every color below is sourced directly from the logo or is a neutral supporting tone.

| Token | Hex | Source | Usage |
|---|---|---|---|
| `brand-primary` | `#C41C1C` | Logo red circle | CTA buttons, prices, active states, key accents |
| `brand-secondary` | `#F5C800` | Logo yellow V mark | "Popular" badge, countdown, highlights, promo accents |
| `brand-green` | `#27A327` | Logo green leaf | "Delivered" badge, success states, fresh-food accents |
| `brand-dark` | `#1A1A1A` | Neutral | Nav, footer, primary text |
| `brand-surface` | `#FFF9F5` | Neutral warm | Page background |
| `brand-muted` | `#F2EBE3` | Neutral warm | Card backgrounds, input fill, skeleton |
| `brand-cream` | `#FEF3E2` | Neutral warm | Section backgrounds, selected states |
| `brand-error` | `#A01515` | Primary darkened | Error states, cancelled badges |
| `brand-text-subtle` | `#6B6B6B` | Neutral | Secondary text, labels, placeholders |
| `brand-border` | `#E8DDD5` | Neutral warm | Input borders, dividers |
| White | `#FFFFFF` | — | Cards, modals, form backgrounds |

### Palette rationale
The logo uses a classic red-yellow-green trio — bold, high-contrast, and immediately recognisable. Red (`#C41C1C`) drives urgency and appetite on CTAs and prices. Yellow (`#F5C800`) adds warmth and draws the eye to badges and highlights. Green (`#27A327`) signals freshness and completes the brand story, used for "delivered" and success states. The warm neutral backgrounds (cream / muted) ensure the three logo colors pop without visual fatigue.

---

## 5. Typography

### Recommended Typefaces
| Role | Typeface | Fallback |
|---|---|---|
| Display / headings | **Sora** (Google Fonts) | `system-ui, sans-serif` |
| Body / UI | **Inter** (Google Fonts, already in project) | `system-ui, sans-serif` |
| Prices / numbers | **Inter** (tabular numerals) | — |

### Type Scale
| Name | Size | Weight | Line height | Usage |
|---|---|---|---|---|
| `display-xl` | 28px | 900 (Black) | 1.1 | Hero headline |
| `display-lg` | 22px | 800 (ExtraBold) | 1.2 | Section titles, modal headings |
| `display-md` | 18px | 700 (Bold) | 1.3 | Card titles, tab labels |
| `body-lg` | 16px | 600 (SemiBold) | 1.5 | Primary body, button labels |
| `body-md` | 14px | 500 (Medium) | 1.5 | Secondary body, descriptions |
| `body-sm` | 13px | 400 (Regular) | 1.4 | Labels, captions |
| `label-xs` | 11px | 700 (Bold) | 1.3 | Chips, badges, status tags |

---

## 6. Spacing System

Based on a 4px base unit.

| Token | Value | Usage |
|---|---|---|
| `space-1` | 4px | Micro gaps (icon to text) |
| `space-2` | 8px | Tight padding, internal gaps |
| `space-3` | 12px | Badge padding, small gaps |
| `space-4` | 16px | Standard content padding, card padding |
| `space-5` | 20px | Section padding (horizontal) |
| `space-6` | 24px | Card vertical padding, modal padding |
| `space-8` | 32px | Section separation |
| `space-12` | 48px | Large section gaps |

---

## 7. Layout Grid

- **Mobile (default):** Single column. 20px horizontal gutter. `max-width: 512px`, centered.
- **Tablet / Desktop:** Same single-column layout centered on screen. Background fills with `brand-surface`.
- **Grid for cards:** 2-column CSS grid with 12px gap on mobile.
- No complex multi-column layouts for customer-facing screens.
- Admin panel: single-column scrollable list with modals.

---

## 8. Border Radii

| Token | Value | Usage |
|---|---|---|
| `radius-sm` | 8px | Badges, chips, small elements |
| `radius-md` | 12px | Input fields, small cards |
| `radius-lg` | 16px | Standard cards, buttons |
| `radius-xl` | 20px | Menu item cards, modals |
| `radius-2xl` | 24px | Order drawer, branch selector |
| `radius-full` | 9999px | Pill badges, avatar circles, icon buttons |

---

## 9. Shadows

| Token | Value | Usage |
|---|---|---|
| `shadow-sm` | `0 1px 4px rgba(0,0,0,0.06)` | Cards at rest |
| `shadow-md` | `0 4px 16px rgba(0,0,0,0.10)` | Elevated cards, dropdowns |
| `shadow-drawer` | `0 -8px 40px rgba(0,0,0,0.18)` | Bottom drawer (keep existing) |
| `shadow-button` | `0 2px 8px rgba(214,40,40,0.30)` | Primary CTA button |

---

## 10. Button Styles

| Variant | Background | Text | Border | Usage |
|---|---|---|---|---|
| Primary | `brand-primary` | White | None | Place Order, Add to Cart, Save |
| Secondary | `brand-dark` | White | None | View Order (cart bar) |
| Ghost | Transparent | `brand-primary` | 2px `brand-primary` | Secondary actions |
| Muted | `brand-muted` | `brand-text` | None | Close, Cancel, back buttons |
| Danger | `brand-error` | White | None | Delete, cancel order |
| Disabled | `brand-muted` | `brand-text-subtle` | None | Out of stock, closed |

**Sizing:**
- Large: `height: 52px`, `font-size: 16px`, `border-radius: radius-lg`, full-width on mobile
- Medium: `height: 44px`, `font-size: 14px`, `border-radius: radius-md`
- Small: `height: 32px`, `font-size: 12px`, `border-radius: radius-sm`
- Icon: `width: 36px`, `height: 36px`, `border-radius: radius-full`

---

## 11. Form Controls

- **Text inputs:** `height: 48px`, `border: 2px solid brand-border`, `border-radius: radius-md`, focus state `border: 2px solid brand-primary`
- **Select dropdowns:** Same as text inputs; native `<select>` element
- **Checkboxes:** Custom styled with `brand-primary` accent
- **Time inputs (business hours):** Compact; `height: 36px`
- **Textarea:** Min-height `80px`; same border treatment as text inputs
- **Error state:** `border-color: brand-error`; inline error message below in `brand-error` color

---

## 12. Navigation

**Customer nav (top bar):**
- Dark background (`brand-dark`)
- Logo left-aligned
- Cart icon + count badge (right)
- Account icon (right)
- Height: `60px`
- Sticky on scroll

**Admin nav:**
- Tab row below page header
- Active tab: `brand-primary` underline or background
- Tabs: Orders, Menu, Promos, Branches, Staff, Reviews

---

## 13. Product Card Design

### Menu Category Cards
- 2-column grid
- Aspect ratio: `4:3` or square
- Category image (full bleed with gradient overlay)
- Category name: large bold text on image
- Item count badge (bottom-right)
- Active press state: `scale(0.97)`

### Menu Item Cards
- 2-column grid
- Aspect ratio: `4:3` image at top
- Below image: name (bold), description (2-line clamp, gray), wait time (clock icon), price (brand-primary, large bold)
- Add button (full-width, primary): "+ Add"
- When in cart: quantity controls (–, count, +) replace the Add button
- Out of stock: grayscale image, "Not Available" label
- Closed/disabled: same as out of stock styling

---

## 14. Menu Category Navigation

Two-level navigation (category grid → item grid):
1. Homepage shows category cards in a 2-column grid
2. Tapping a category navigates into that category's items
3. Back button at top returns to category grid
4. Category header shows category name and item count

This navigation pattern should remain identical in the redesign.

---

## 15. Cart & Checkout

**Cart floating bar (bottom of screen):**
- Dark background, full width
- Left: item count badge (primary color)
- Center: "View Order"
- Right: total amount (primary color)
- Appears when cart has items; disappears when empty

**Order Drawer:**
- Slide-up from bottom; `max-height: 92dvh`; scrollable
- Handle bar at top
- Close button (top right)
- Sections: cart items → form fields → warnings → CTA button
- Warning text (red): "Confirmed orders cannot be cancelled"
- Note (red): "Delivery fee not included in this total"
- CTA: full-width primary button "Place Order & Pay GH₵ X.XX"

---

## 16. Admin Interface Design

The admin should feel consistent with the storefront in its typography and color tokens, but optimized for dense information display:
- Lighter backgrounds with clear table/card layouts
- Status badges use the full brand color set
- Larger tap targets for mobile admin use
- Form modals use the same drawer-slide-up pattern as the customer facing UI

---

## 17. Food Photography Guidelines

- Always use real food photography; avoid illustrations as primary imagery
- Photos should be warm-lit, close-up, and appetite-forward
- Consistent aspect ratio across all menu item cards (`4:3`)
- Category images may use a gradient overlay for text legibility
- Minimum resolution: `800 × 600px`
- No watermarks or stock photo watermarks
- For the initial launch: use high-quality food stock photography as placeholders; replace with actual restaurant photos

---

## 18. Responsive Design

- Mobile-first at all times (primary customer surface is a phone)
- Test at 375px, 390px (iPhone 14), 430px (iPhone 14 Plus)
- Admin panel tested at 768px (tablet landscape) as secondary surface
- No horizontal scroll at any breakpoint
- Drawer/modal height uses `dvh` (dynamic viewport height) to account for mobile browser chrome

---

## 19. Accessibility

- Minimum touch target: `44 × 44px`
- Color contrast: minimum 4.5:1 for body text, 3:1 for large text against background
- All interactive elements have visible focus states
- Images have `alt` text
- Form fields have labels (visible or aria-label)
- Error messages are inline and associated with their field

---

## 20. Placeholder Branding Requirements

The following placeholders must be resolved before launch:

| Placeholder | Location | Notes |
|---|---|---|
| `[RESTAURANT NAME]` | Nav, footer, manifest, SMS, WhatsApp templates | Replace "UGs Kitchen" everywhere |
| `[RESTAURANT LOGO]` | Nav, branch selector, footer, manifest icons, splash | New logo file needed |
| `[RESTAURANT TAGLINE]` | Footer, hero banner | e.g. "Fresh Pizza, Fast Delivered" |
| `[RESTAURANT PHONE]` | Footer, SMS templates | New contact number |
| `[RESTAURANT ADDRESS]` | Footer, branch record | New branch addresses |
| `[DELIVERY INFORMATION]` | Branch delivery locations | New service zones |
| `[SOCIAL MEDIA LINKS]` | Footer (Instagram, Facebook, TikTok) | New handles or remove |
| `[APP URL]` | SMS and WhatsApp templates, review links | New domain |
| `[BRAND COLORS]` | `tailwind.config.js` | Replace with official hex codes when available |
