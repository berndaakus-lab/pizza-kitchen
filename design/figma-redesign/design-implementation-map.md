# Design Implementation Map

> Maps each redesign decision to the exact source file and Tailwind class/token to change. Use this document when translating Figma frames into code.

---

## 1. Design Token Replacement

The existing Tailwind tokens in `tailwind.config.js` must be replaced with the new palette.

### File: `tailwind.config.js`

Colors sourced directly from the client logo (red circle `#C41C1C` · yellow V `#F5C800` · green leaf `#27A327`).

| Current token | Current hex | New token | New hex | Logo source |
|---|---|---|---|---|
| `brand-orange` | `#F38F1D` | `brand-primary` | `#C41C1C` | Red circle |
| `brand-brown` | `#663300` | `brand-secondary` | `#F5C800` | Yellow V mark |
| — | — | `brand-green` | `#27A327` | Green leaf |
| `brand-dark` | `#151212` | `brand-dark` | `#1A1A1A` | Neutral |
| `brand-cream` | `#FFF8F0` | `brand-surface` | `#FFF9F5` | Neutral |
| `brand-muted` | `#F5EDE0` | `brand-muted` | `#F2EBE3` | Neutral |
| — | — | `brand-cream` | `#FEF3E2` | Neutral |
| — | — | `brand-success` | `#27A327` | Green leaf (reused) |
| — | — | `brand-error` | `#A01515` | Primary darkened |
| — | — | `brand-text-subtle` | `#6B6B6B` | Neutral |
| — | — | `brand-border` | `#E8DDD5` | Neutral |

Add `fontFamily.sans` entry: `['Sora', 'Inter', 'system-ui', 'sans-serif']` for headings, keep `Inter` for body.

Add `borderRadius` tokens: `sm: '8px'`, `md: '12px'`, `lg: '16px'`, `xl: '20px'`, `2xl: '24px'`.

Add `boxShadow` tokens: `card: '0 1px 4px rgba(0,0,0,0.06)'`, `elevated: '0 4px 16px rgba(0,0,0,0.10)'`, `button: '0 2px 8px rgba(196,28,28,0.30)'`.

---

## 2. Global Styles

### File: `src/styles/globals.css`

- Add Google Fonts import for Sora: `@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800;900&family=Inter:wght@400;500;600;700&display=swap');`
- Update `body` background to `brand-surface`
- Update `body` color to `brand-dark`

---

## 3. Navigation Bar

### File: `src/pages/index.jsx` (top nav section)

| Element | Current | Target |
|---|---|---|
| Nav background | `bg-brand-dark` | Keep — update `brand-dark` token |
| Nav height | varies | `h-[60px]` |
| Logo image | `/logo-ugs.jpeg` | `[RESTAURANT LOGO]` |
| Restaurant name text | "UGs Kitchen" | `[RESTAURANT NAME]` |
| Cart badge color | `bg-brand-orange` | `bg-brand-primary` |
| Account icon | — | Keep behavior; restyle icon button |

---

## 4. Hero Banner

### File: `src/pages/index.jsx` (hero section)

| Element | Current | Target |
|---|---|---|
| Gradient | orange/brown tones | `from-brand-primary to-brand-secondary` or dark overlay |
| Border radius | varies | `rounded-[20px]` |
| Horizontal margin | full-width | `mx-4` |
| Branch name label | existing | small-caps label style |
| Headline font | Inter | Sora, `font-black` |
| Address font | Inter | Inter, white/80% opacity |

---

## 5. Category Cards (MenuGrid)

### File: `src/components/MenuGrid.jsx`

| Element | Current | Target |
|---|---|---|
| Grid | 2-column | Keep `grid-cols-2 gap-3` → `gap-3` stays |
| Card border radius | `rounded-2xl` | `rounded-[20px]` |
| Gradient overlay | existing | Bottom gradient, darker |
| Category name | existing | Sora `font-bold text-white` |
| Item count badge | — | Bottom-right `text-[11px] font-bold` |
| Press state | — | `active:scale-[0.97] transition-transform` |
| Aspect ratio | — | `aspect-[4/3]` |

---

## 6. Menu Item Cards (MenuGrid → MenuCard)

### File: `src/components/MenuGrid.jsx` (MenuCard component)

| Element | Current | Target |
|---|---|---|
| Card background | `bg-brand-muted` | `bg-white` with `shadow-card` |
| Card border radius | `rounded-2xl` | `rounded-[20px]` |
| Image aspect ratio | — | `aspect-[4/3]` |
| Name font | Inter bold | Sora `font-bold` |
| Price color | `text-brand-orange` | `text-brand-primary` |
| Add button | `bg-brand-orange` | `bg-brand-primary` + `shadow-button` |
| Add button border radius | — | `rounded-[16px]` |
| Out of stock badge | existing | Dark pill, `rounded-full` |
| Popular badge | existing | `bg-brand-secondary text-white rounded-full text-[11px] font-bold` |
| Wait time | existing | Clock icon + gray text, keep |
| Quantity controls (– / count / +) | existing | Restyle: `bg-brand-primary` for +/– |

---

## 7. Cart Floating Bar

### File: `src/components/CartBar.jsx` (or similar — verify filename)

| Element | Current | Target |
|---|---|---|
| Background | dark | `bg-brand-dark` |
| Count badge | `bg-brand-orange` | `bg-brand-primary` |
| Total amount | `text-brand-orange` | `text-brand-primary` |
| Height | — | `h-[56px]` |
| Border radius | — | `rounded-2xl` above bottom edge |

---

## 8. Order Drawer

### File: `src/components/OrderDrawer.jsx`

| Element | Current | Target |
|---|---|---|
| Drawer handle | existing | `bg-brand-muted rounded-full w-10 h-1.5 mx-auto mt-3` |
| Close button | existing | `bg-brand-muted rounded-full p-2` icon button |
| Header text | existing | Sora `font-bold text-xl` |
| Form inputs | existing | `h-[48px] border-2 border-brand-border rounded-[12px] focus:border-brand-primary` |
| Select dropdown | existing | Same style as inputs |
| Cart item row | existing | Name bold, price `text-brand-primary` |
| Warning text | `text-red-600 font-bold` | Keep — already correct |
| Note text | `text-red-500 font-semibold` | Keep — already correct |
| Place Order button | `bg-brand-brown` or similar | `bg-brand-primary shadow-button rounded-[16px] h-[52px]` |
| Loading state | spinner | Keep, ensure primary color |

---

## 9. Payment Success / Order Tracker

### File: `src/components/PayStatus.jsx`

| Element | Current | Target |
|---|---|---|
| Page background | existing | `bg-brand-surface` |
| Order ID badge | existing | `bg-brand-cream rounded-full text-brand-primary font-bold` |
| Status headline | existing | Sora `font-bold` |
| Countdown ring stroke | `#F38F1D` or similar | `#D62828` (brand-primary) |
| Ring text | existing | Sora tabular numerals |
| New account card | existing | `bg-brand-cream rounded-[16px]` |
| Dismiss button | existing | `bg-brand-muted rounded-[16px]` |

---

## 10. Order History

### File: `src/pages/orders.jsx`

| Element | Current | Target |
|---|---|---|
| Page header | existing | Sora bold, `bg-brand-dark text-white` sticky |
| Order card | existing | `bg-white rounded-[16px] shadow-card` |
| Order ID | existing | `font-bold text-brand-dark` |
| Total | existing | `text-brand-primary font-bold` |
| Status badges | see section 14 below | New palette |
| Reorder button | existing | Ghost variant: `border-2 border-brand-primary text-brand-primary rounded-[16px]` |

---

## 11. Auth Modal

### File: `src/components/AuthModal.jsx`

| Element | Current | Target |
|---|---|---|
| Modal background | `bg-white` | `bg-white rounded-t-[24px]` |
| Tab active | existing | `text-brand-primary border-b-2 border-brand-primary` |
| Tab inactive | existing | `text-brand-text-subtle` |
| Inputs | existing | Match form input standard (see section 8) |
| Primary button | existing | `bg-brand-primary rounded-[16px] h-[52px]` |
| Continue as guest | existing | `text-brand-text-subtle text-sm` link |

---

## 12. Branch Selector

### File: `src/components/BranchSelector.jsx`

| Element | Current | Target |
|---|---|---|
| Overlay | dark | `bg-brand-dark/80` |
| Card background | `bg-white` | `bg-white rounded-t-[24px]` |
| Logo | `/logo-ugs.jpeg` | `[RESTAURANT LOGO]` |
| Headline | "Welcome to UGs Kitchen!" | "Welcome to [RESTAURANT NAME]!" |
| Search input | existing | Match form input standard |
| Branch row | existing | `py-4 px-4` + location pin icon + chevron |
| Branch name | existing | `font-semibold` |
| Branch address | existing | `text-brand-text-subtle text-sm` |

---

## 13. Promo Banner

### File: `src/components/PromoBanner.jsx`

| Element | Current | Target |
|---|---|---|
| Card border radius | existing | `rounded-[20px]` |
| Background (no image) | existing | `from-brand-primary to-brand-secondary` gradient |
| Badge | existing | `bg-white/20 text-white rounded-full text-[11px] font-bold` |
| Title font | Inter | Sora `font-extrabold text-white` |
| Countdown | existing | `font-mono text-white/90` |
| Promo code pill | existing | `bg-brand-dark/60 text-white rounded-full` |
| Dismiss button | existing | `bg-white/20 rounded-full p-1.5` |

---

## 14. Status Badges

Status badge styles appear in both customer (`orders.jsx`) and admin (`admin.jsx`). Centralise in a shared utility or apply consistently wherever status is displayed.

| Status | Background | Text |
|---|---|---|
| `pending` | `bg-gray-100` | `text-gray-600` |
| `awaiting_payment` | `bg-blue-100` | `text-blue-700` |
| `paid` | `bg-amber-100` | `text-amber-700` |
| `preparing` | `bg-orange-100` | `text-orange-700` |
| `ready` | `bg-brand-primary/10` | `text-brand-primary` |
| `delivered` | `bg-green-100` | `text-green-800` |
| `cancelled` | `bg-red-100` | `text-red-700` |
| `failed` | `bg-gray-200` | `text-gray-700` |

---

## 15. Admin Panel

### File: `src/pages/admin.jsx`

| Element | Current | Target |
|---|---|---|
| Login form | existing | Centered card, `bg-white rounded-[20px] shadow-elevated` |
| Admin login logo | existing | `[RESTAURANT LOGO]` |
| Tab row | existing | Active tab: `border-b-2 border-brand-primary text-brand-primary` |
| Stats cards | existing | `bg-white rounded-[16px] shadow-card` |
| Order cards | existing | `bg-white rounded-[16px] shadow-card` |
| Order modal | existing | Slide-up, `rounded-t-[24px]` |
| Status buttons in modal | existing | Use status badge palette |
| Form modals | existing | `bg-white rounded-t-[24px]` slide-up |
| Save buttons | `bg-brand-orange` or `bg-brand-brown` | `bg-brand-primary rounded-[16px] h-[44px]` |
| Danger buttons (delete) | existing | `bg-brand-error text-white rounded-[16px]` |

---

## 16. Footer

### File: `src/components/Footer.jsx`

| Element | Current | Target |
|---|---|---|
| Background | `bg-brand-dark` | Keep |
| Logo | `/logo-ugs.jpeg` | `[RESTAURANT LOGO]` |
| Restaurant name | "UGs Kitchen" | `[RESTAURANT NAME]` |
| Tagline | "Homemade Ghanaian Food" | `[RESTAURANT TAGLINE]` |
| Attribution | "Built with ❤️ by BTS in Ghana" | Replace with new client attribution or remove |
| Social links | existing | Update handles per env vars |

---

## 17. SMS and WhatsApp Templates

### File: `src/lib/sms.js`

All occurrences of "UGs Kitchen" → `[RESTAURANT NAME]` (hardcode new name or use env var `NEXT_PUBLIC_APP_NAME`).

### File: `src/lib/whatsapp.js`

Same replacement. Also update review URL to new domain (`process.env.NEXT_PUBLIC_APP_URL`).

---

## 18. PWA Manifest and Icons

### File: `public/manifest.json`

| Field | Current | Target |
|---|---|---|
| `name` | "UGs Kitchen" | `[RESTAURANT NAME]` |
| `short_name` | "UGs Kitchen" | `[SHORT NAME]` |
| `description` | existing | New restaurant description |
| `background_color` | existing | `#D62828` |
| `theme_color` | existing | `#D62828` |

### Assets to replace:
- `public/logo-ugs.jpeg` → new logo file
- `public/icon-192.png` → new icon (192×192px, square, no padding)
- `public/icon-512.png` → new icon (512×512px)
- `public/color-code-ugs.jpeg` → delete

---

## 19. Splash Screen

### File: `src/components/SplashScreen.jsx`

| Element | Current | Target |
|---|---|---|
| Background | existing | `bg-brand-primary` |
| Logo image | existing | `[RESTAURANT LOGO]` white/light version |
| Animation | existing | Keep fade-out |

---

## 20. Coming Soon Page

### File: `src/components/ComingSoon.jsx`

Replace all brand text and logo. Background: `bg-brand-primary`. Text: white.

---

## Implementation Order (Recommended)

1. **tailwind.config.js** — update all tokens first; propagates through entire app immediately
2. **globals.css** — add Sora font import
3. **public/manifest.json** + icon files — PWA identity
4. **Footer.jsx** + **BranchSelector.jsx** — remove UGs Kitchen references
5. **sms.js** + **whatsapp.js** — remove UGs Kitchen from templates
6. **index.jsx** — nav bar, hero, category grid, business hours banner
7. **MenuGrid.jsx** — item cards, category cards, Add button, quantity controls
8. **OrderDrawer.jsx** — form styles, cart items, CTA button
9. **PayStatus.jsx** — countdown ring color, status text
10. **admin.jsx** — login, tabs, order cards, form modals
11. **SplashScreen.jsx** + **ComingSoon.jsx** — holding screens
12. All remaining minor pages: **orders.jsx**, **profile.jsx**, **review.jsx**, **AuthModal.jsx**, **PromoBanner.jsx**
