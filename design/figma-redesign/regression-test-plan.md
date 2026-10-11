# Regression Test Plan

> Manual test plan to verify that visual changes do not break existing functionality. Run this plan in full after any redesign implementation, before merging to main or deploying to production.

---

## Prerequisites

- App is running locally (`npm run dev`) or on a staging URL
- At least one branch exists in the DB with delivery locations configured
- At least one menu category and at least two menu items exist (with images and prices)
- A valid MoMo number is available for payment tests
- Admin credentials are known
- SMS notifications can be verified (test phone available, or SMS logs checked)

---

## Test Environment Checklist

- [ ] Clear browser localStorage before starting: DevTools → Application → Storage → Clear site data
- [ ] Test on Chrome (desktop) and Safari/Chrome (iOS or Android — or DevTools mobile emulation at 390px width)
- [ ] Have the admin panel open in a separate browser tab throughout

---

## 1. Homepage / Storefront

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 1.1 | Open app with no localStorage | Branch selector modal appears | |
| 1.2 | Select a branch in the selector | Modal dismisses; homepage loads with selected branch | |
| 1.3 | Reload page | Branch is remembered; selector does not appear | |
| 1.4 | Menu categories appear | 2-column grid; images load; names visible | |
| 1.5 | Tap a category card | Items for that category appear | |
| 1.6 | Back button from items view | Returns to category grid | |
| 1.7 | All item cards show name, price, image | No broken images; no missing text | |
| 1.8 | Out-of-stock item | "Not Available" badge shown; Add button disabled or absent | |
| 1.9 | Cart bar hidden initially | No floating bar when cart is empty | |
| 1.10 | Tap Add on an item | Item added to cart; quantity controls appear; cart bar appears | |
| 1.11 | Increase quantity | Count updates; cart bar total updates | |
| 1.12 | Decrease to 0 | Item removed from cart; Add button returns | |
| 1.13 | Reviews section visible | Shows at least one review card (if any exist); horizontal scroll | |
| 1.14 | No "UGs Kitchen" text visible anywhere | All text uses new restaurant name | |
| 1.15 | Logo is new restaurant logo | No UGs Kitchen logo | |

---

## 2. Business Hours Gate

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 2.1 | Set branch business hours to "closed today" in admin | "We are closed" banner shows on homepage | |
| 2.2 | All menu cards are disabled | Add buttons are non-functional; items appear greyed | |
| 2.3 | Restore branch to open hours | Banner disappears; menu becomes active (may need 60s or page reload) | |

---

## 3. Order Drawer (Checkout)

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 3.1 | Tap cart bar "View Order" | Drawer slides up from bottom | |
| 3.2 | Cart items displayed | Each item shows name, price formula (unit × qty = total), quantity controls | |
| 3.3 | Adjust quantity in drawer | Totals update immediately | |
| 3.4 | Remove all items | Drawer closes or shows empty state | |
| 3.5 | Delivery location dropdown | Shows correct locations for selected branch | |
| 3.6 | Submit with empty name | Validation error shown for name field | |
| 3.7 | Submit with empty MoMo | Validation error shown for MoMo field | |
| 3.8 | Submit with invalid MoMo format | Validation error shown | |
| 3.9 | Close button (✕) | Drawer closes; cart preserved | |
| 3.10 | Warning text visible | "Confirmed orders cannot be cancelled" in red | |
| 3.11 | Delivery fee note visible | "Delivery fee is not included" note in red | |
| 3.12 | Place Order button shows correct total | e.g. "Place Order & Pay GH₵ 45.00" | |

---

## 4. Payment Flow — MTN MoMo

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 4.1 | Fill form with valid MTN number; tap Place Order | Loading state appears on button | |
| 4.2 | Payment prompt appears on phone | "Pay [RESTAURANT NAME]" MoMo notification | |
| 4.3 | Approve payment on phone | PayStatus screen appears; order status moves to "paid" | |
| 4.4 | Wait for preparing status | Admin updates status; PayStatus updates in real time | |
| 4.5 | Order appears in admin panel | Order visible in Orders tab with correct details | |
| 4.6 | SMS received on owner phone | New order notification sent | |
| 4.7 | Tap "Order More Food" | Returns to homepage; cart is cleared | |

---

## 5. Payment Flow — Vodafone (OTP)

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 5.1 | Fill form with Vodafone number (020/050 prefix); tap Place Order | OTP input screen appears | |
| 5.2 | Enter OTP received by SMS | Loading state; then PayStatus screen | |
| 5.3 | Order confirmed | Same outcome as MTN flow | |

---

## 6. Payment Flow — Failure / Timeout

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 6.1 | Cancel payment on phone (decline) | Error toast appears in drawer; user can retry | |
| 6.2 | Do nothing for 3 minutes after placing order | Timeout message shown; user can close drawer | |

---

## 7. Order Tracker (PayStatus)

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 7.1 | Countdown ring visible after payment | Ring shown, depleting clockwise | |
| 7.2 | Admin marks order "preparing" | Status label updates in real time | |
| 7.3 | Admin marks order "ready" | Status updates; ring disappears or fills | |
| 7.4 | Admin marks order "delivered" | "Delivered!" state shown | |
| 7.5 | New account credentials shown for first-time customer | Username and temp password visible with copy button | |

---

## 8. Order History

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 8.1 | Visit `/orders` without being signed in | Redirects to `/?signin=1`; auth modal appears | |
| 8.2 | Sign in; visit `/orders` | Order history shows | |
| 8.3 | Past orders displayed | Items, date, total, status badge all visible | |
| 8.4 | Reorder button | Adds items back to cart; navigates to homepage | |
| 8.5 | Active order (preparing) | Countdown ring shown on order card | |

---

## 9. Customer Auth

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 9.1 | Tap account icon → Sign in | Auth modal opens | |
| 9.2 | Sign in by phone (existing account) | Signed in; name shown in nav | |
| 9.3 | Sign in by username + password | Signed in | |
| 9.4 | Register with new phone | Account created; signed in | |
| 9.5 | Sign out | Session cleared; account icon returns to unauthenticated state | |
| 9.6 | Continue as guest | Modal closes; ordering proceeds without auth | |

---

## 10. Customer Profile

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 10.1 | Visit `/profile` | Profile form loads with existing data | |
| 10.2 | Update name; save | Name updated; persists on reload | |
| 10.3 | Change password | New password accepted on next sign-in | |

---

## 11. Review Page

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 11.1 | Open review link from SMS | Review form loads with customer name pre-filled | |
| 11.2 | Select star rating | Stars highlight; label shows (e.g. "Excellent!") | |
| 11.3 | Submit review | Thank-you message shown | |
| 11.4 | Try to re-use same link | "Already submitted" or "Expired" message shown | |
| 11.5 | Open expired token link | "Invalid or expired" message shown | |

---

## 12. Promo Banner

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 12.1 | Create active promo in admin | Banner appears on homepage | |
| 12.2 | Countdown visible | Shows days/hours/minutes/seconds ticking down | |
| 12.3 | Dismiss (✕) button | Banner disappears; does not reappear on same session | |
| 12.4 | Promo code (if set) | Code pill visible; copy functionality works | |
| 12.5 | Expire the promo (set end time to past) | Banner disappears from homepage | |

---

## 13. Admin Panel — Orders

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 13.1 | Visit `/admin`; login | Dashboard loads | |
| 13.2 | New paid order visible | Order card appears; customer name, total, status shown | |
| 13.3 | Click order card | Order detail modal opens | |
| 13.4 | Update status to "preparing" | Status badge updates; actioned_by shows current staff name | |
| 13.5 | Update status to "ready" | Status updates | |
| 13.6 | Update status to "delivered" | Status updates; order moves to delivered section | |
| 13.7 | Add wait time (+5 min) | Wait time updates | |
| 13.8 | Export to Excel | File downloads; contains correct columns | |
| 13.9 | Filter by status | Only matching orders shown | |
| 13.10 | Date picker | Shows orders for selected date | |

---

## 14. Admin Panel — Menu

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 14.1 | Create new category | Appears in admin list and on homepage | |
| 14.2 | Toggle category inactive | Category disappears from homepage menu | |
| 14.3 | Upload category image | Image appears on category card | |
| 14.4 | Create new menu item | Item appears in category on homepage | |
| 14.5 | Toggle item unavailable | "Not Available" badge shown on homepage | |
| 14.6 | Upload item image | Image appears on item card | |
| 14.7 | Delete item | Item removed from homepage | |

---

## 15. Admin Panel — Branches

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 15.1 | Edit branch business hours | Changes save; isOpen() reflects change on homepage | |
| 15.2 | Add delivery location | New location appears in checkout drawer dropdown | |
| 15.3 | Remove delivery location | Location no longer appears in dropdown | |
| 15.4 | Add SMS recipient phone | On next order, that phone receives SMS | |
| 15.5 | Toggle branch inactive | Branch no longer appears in branch selector | |

---

## 16. Admin Panel — Promos

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 16.1 | Create promo | Appears on homepage | |
| 16.2 | Toggle inactive | Banner disappears from homepage | |
| 16.3 | Upload promo image | Image shows in banner | |
| 16.4 | Delete promo | Removed from admin list and homepage | |

---

## 17. Admin Panel — Staff

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 17.1 | Create staff account | Can log in with new credentials | |
| 17.2 | Staff role (not admin) | Reviews and Staff tabs hidden | |
| 17.3 | Delivery role | Only delivery-relevant view shown | |
| 17.4 | Disable staff account | Account can no longer log in | |

---

## 18. PWA

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 18.1 | PWA install banner appears (Android Chrome) | "Add to Home Screen" prompt | |
| 18.2 | Install app | App icon shows new restaurant logo and name | |
| 18.3 | Open installed app | Loads without browser chrome; splash screen shows | |
| 18.4 | Push notification (admin) | On new paid order, push notification arrives | |

---

## 19. Responsive Layout

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 19.1 | View at 375px width | No horizontal scroll; all text readable | |
| 19.2 | View at 390px width | Same | |
| 19.3 | View at 768px width | Centered layout; no broken elements | |
| 19.4 | View at 1440px width | Centered column; cream background fills edges | |
| 19.5 | Order drawer at all widths | Drawer does not overflow horizontally | |
| 19.6 | Admin panel at 768px | Tabs and content legible | |

---

## 20. Branding Final Check

| # | Test | Expected | Pass/Fail |
|---|---|---|---|
| 20.1 | Search page source for "UGs Kitchen" | Zero results | |
| 20.2 | Search page source for "logo-ugs" | Zero results | |
| 20.3 | Check PWA name on install | Shows new restaurant name | |
| 20.4 | Check SMS received during test | Shows new restaurant name | |
| 20.5 | Check WhatsApp message | Shows new restaurant name | |
| 20.6 | Browser tab title | Shows new restaurant name | |
| 20.7 | No placeholder `[RESTAURANT NAME]` visible | All placeholders resolved | |

---

## Sign-Off

| | |
|---|---|
| Tested by | |
| Date | |
| Build / commit | |
| Passed all blockers | Yes / No |
| Notes | |
