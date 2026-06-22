# Mobile Progress

Last updated: 2026-06-22

## Product Scope

The Shoppy Expo application serves two roles:

- `customer`: browse products, manage cart, checkout, view orders, reviews, and
  account information.
- `shipper`: view assigned deliveries and perform delivery status actions.

Shop-staff and admin workflows belong exclusively to the web application.
The backend remains the authority for identity, roles, prices, stock, payment,
order ownership, and fulfillment transitions.

## Phase 1: Mobile Foundation

- [x] Configure Clerk authentication and backend bearer-token requests.
- [x] Add TanStack Query, API envelope/error handling, and secure local storage.
- [x] Replace the Expo starter screens with role-aware Expo Router groups.
- [x] Add Vietnamese/English localization and the Shoppy native design system.
  Customer and shipper workspaces use shared Shoppy styling, a persisted VI/EN
  runtime language switch, localized route titles, localized status labels,
  and localized customer/shipper workflow copy.
- [x] Add customer and shipper route guards.

## Phase 2: Customer Mobile

- [x] Build home recommendations, catalog, search, and product detail.
  Customer role guard, home feed with trending fallback, catalog search,
  category filters, public vouchers, product detail, and customer behavior
  events are implemented.
- [x] Build cart, checkout redirect, order history, and order detail.
  Cart read/update, add-to-cart from PDP, server-authoritative checkout quote,
  voucher entry, Stripe Checkout redirect, order history, and order detail are
  implemented.
- [x] Build reviews and customer account.
  Product review list/create/update and account profile, addresses, wishlist,
  and category preferences are implemented.
- [x] Connect order-status realtime updates.
  Customer order list and detail queries refresh from authenticated Socket.IO
  order-status events.

## Phase 3: Shipper Mobile

- [x] List only orders assigned to the authenticated shipper.
- [x] Show concise recipient, address, items, notes, and current status.
- [x] Support pickup, delivered, and delivery-failed transitions.
- [x] Require a failure note for unsuccessful delivery.
- [x] Add address copy and email deep-link actions. Phone actions remain hidden
  because the order contract does not expose a phone number.
- [x] Refresh assigned orders after realtime events and mutations.

## Acceptance

- [x] Customers cannot enter shipper routes.
- [x] Shippers cannot access customer checkout or account mutation flows.
- [x] Shipper transitions match backend state rules.
- [x] Critical actions use confirmation and large mobile touch targets.
- [x] Expo lint, TypeScript, automated tests, and web export pass.

## Verification

- `npm run lint`
- `npm run typecheck`
- `npm test` (4 tests)
- `npx expo export --platform web`
