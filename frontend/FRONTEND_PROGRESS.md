# Frontend Progress

Last updated: 2026-06-11

## Working Agreement

Status markers:

- `[ ]` Not started
- `[~]` In progress
- `[x]` Completed and verified
- `[!]` Blocked by an external dependency

Owners:

- **Codex**: implementation, API integration, tests, documentation, and progress updates.
- **User**: service credentials, brand assets, final content, and product decisions.
- **Backend**: endpoints or contracts required to unblock a frontend task.

The product brand is **Shoppy**. The UI supports Vietnamese and English,
displays Vietnamese by default, and lets users switch language from the
navigation bar. The selected locale is persisted in local storage.
The production typography uses the free Inter family: Inter Display Light for
display headings and Inter Variable for UI/body text.

## Current Status

The frontend is an early React 19 + Vite 8 scaffold. Tailwind CSS v4 and the
Socket.IO client are installed. A typed order-status socket factory exists, but
it is not connected to application state or routes.

The target architecture in `AGENTS.md` is now established. Its foundation
dependencies are installed, the provider tree is wired, feature and route
boundaries are present, path aliases work, Vitest is configured, and the
application uses lazy React Router modules with pending, error, and not-found
states. `routes/` owns route configuration and lazy adapters, while `pages/`
contains named page components without router-specific exports. Business
features remain placeholders until their phases are implemented.

The API identity foundation now uses Clerk bearer tokens for signed-in users
and server-signed guest tokens for anonymous users. Guest sessions renew before
expiry. Guest carts merge once after sign-in, invalidate owner-scoped queries
after success, and preserve the guest identity while showing a localized
conflict dialog when stock prevents an atomic merge.

Phase 1 application chrome is complete. Tailwind v4 exposes the Shoppy
cinematic and transactional tokens, Inter Variable supplies display and UI
roles with Vietnamese/Latin subsets, controls meet the 44px mobile target, and
customer and actor placeholders render inside responsive, localized shells.

The implementation must follow the dual-track design system in `DESIGN.md`:

- Cinematic storefront surfaces use a black canvas, thin display typography,
  full-bleed photography, and white outline pill actions.
- Transactional and actor dashboards use white/cream canvases, black pill
  actions, and restrained aloe/pistachio accents.
- All buttons remain pill-shaped; display and transactional canvases are not
  blended within one page section.

Latest verification:

- [x] Lint passes.
- [x] TypeScript and production build pass.
- [x] Automated frontend tests pass (7 files, 17 tests).
- [x] Production build has no chunk-size warning. Initial preloaded JS and CSS
  total approximately 633.0 KiB raw / 182.7 KiB gzip; the largest chunk is
  190.4 KiB raw. The build manifest is enabled for ongoing bundle audits.
- [x] Responsive and accessibility foundation checks pass at 390px, 768px,
  and 1440px: no horizontal overflow, 44px interactive targets, semantic
  landmarks, localized accessible names, dialog focus trap, and focus
  restoration. Clerk's expected development-key warning is the only browser
  console warning.

## User Configuration

- [x] **User**: provide `VITE_API_URL`.
- [x] **User**: provide Clerk publishable key and configure allowed origins,
  sign-in URL, sign-up URL, and redirect URLs.
- [x] **User**: provide ImageKit public key and URL endpoint.
- [x] **User**: approve free Inter Display Light as the production display
  font instead of licensed Neue Haas Grotesk Display.
- [x] **User**: approve bilingual Vietnamese/English UI, with Vietnamese as
  the default and a VI/EN switch in the navigation bar.
- [~] **User**: provide Shoppy logo/wordmark, favicon, hero photography, and
  product placeholder assets.
- [~] **User**: approve final Vietnamese and English marketing copy before
  production release after the copy has been written.

## Phase 1: Application Foundation

### Tooling And Architecture

- [x] **Codex**: install dependencies incrementally for routing, server state,
  auth, HTTP, UI state, forms, validation, images, icons, notifications, i18n,
  testing, and class utilities.
- [x] **Codex**: enable strict, type-aware ESLint rules without weakening the
  existing TypeScript checks.
- [x] **Codex**: add the feature-oriented `routes/`, `pages/`, `features/`,
  `components/`, `lib/`, `store/`, `hooks/`, `types/`, and `utils/` structure from
  `AGENTS.md`.
- [x] **Codex**: configure path aliases for `src` imports.
- [x] **Codex**: replace the empty `App` scaffold with a provider tree:
  ClerkProvider, QueryClientProvider, i18n provider, and RouterProvider.
- [x] **Codex**: configure `createBrowserRouter` with lazy route modules,
  route-level error boundaries, and route-specific pending skeletons.
- [x] **Codex**: enable React Compiler with the official Vite compiler preset;
  its package and Vite integration are installed and verified.

### API And Identity

- [x] **Codex**: define the standard backend envelope types for `data`, `meta`,
  and `error`.
- [x] **Codex**: create a ky client that adds a Clerk bearer token when signed
  in and otherwise sends the signed guest token as `x-session-id`.
- [x] **Codex**: preserve backend error codes and expose a typed API error for
  forms, toast messages, and route error boundaries.
- [x] **Codex**: generate and send `x-request-id` for important mutations and
  retain returned IDs for support/debug displays.
- [x] **Codex**: bootstrap a signed guest session from
  `POST /api/v1/auth/guest-session`, persist the token and expiry, and refresh
  it before use when expired.
- [x] **Codex**: after sign-in, call `POST /api/v1/auth/merge-guest-cart` once,
  then invalidate cart, recommendations, orders, and profile queries.
- [x] **Codex**: handle `CART_MERGE_STOCK_CONFLICT` without deleting the local
  guest identity until the user sees the conflict.

### Query And UI State

- [x] **Codex**: configure TanStack Query defaults, retry policy, query keys,
  mutation error handling, and development tools.
- [x] **Codex**: use TanStack Query for backend state; identity bootstrap and
  one-time cart merge remain explicit lifecycle operations, not cached server
  state, and no business data is fetched from `useEffect`.
- [x] **Codex**: create Zustand stores only for UI state such as cart drawer,
  mobile navigation, modal state, checkout draft, and optimistic cart badge.
- [x] **Codex**: keep query persistence disabled in Phase 1. A later opt-in
  allowlist may persist non-sensitive catalog data, but order responses remain
  excluded by default.

### Localization And Design System

- [x] **Codex**: configure Vietnamese and English translation resources.
- [x] **Codex**: default to Vietnamese and persist the selected locale in local
  storage.
- [x] **Codex**: add an accessible VI/EN language switch to desktop and mobile
  navigation.
- [x] **Codex**: localize all current Phase 1 navigation, status, error,
  placeholder, marketing, overlay, and accessibility copy. Feature-specific
  validation, checkout, and actor action copy remains colocated with later
  phases when those flows exist.
- [x] **Codex**: map `DESIGN.md` colors, spacing, typography, radii, shadows,
  and breakpoints into Tailwind v4 CSS-first `@theme` tokens.
- [x] **Codex**: configure Inter Display Light for display roles and Inter
  Variable for UI/body roles with non-blocking font loading and system
  fallbacks.
- [x] **Codex**: apply `font-feature-settings: "ss03"` globally.
- [x] **Codex**: install the shadcn open-code primitive foundation for forms,
  overlays, navigation, feedback, and dashboard data presentation.
- [x] **Codex**: implement shared Button, Input, Textarea, Select, Badge,
  Dialog, Sheet, Skeleton, Breadcrumb, EmptyState, ErrorState, Pagination,
  LanguageSwitch, and ConfirmDialog components.
- [x] **Codex**: build responsive light/dark application shells, navigation,
  mobile menu, footer, and role-aware dashboard navigation.
- [x] **Codex**: ensure interactive controls have visible focus states and a
  minimum 44px mobile touch target.

### Phase 1 Acceptance

- [x] **Codex**: anonymous and Clerk-authenticated API calls use the correct
  identity mechanism.
- [x] **Codex**: direct navigation, lazy loading, not-found, and route errors
  work without a blank screen.
- [x] **Codex**: design tokens render consistently across both canvas tracks.
- [x] **Codex**: lint, build, and foundation tests pass.

## Phase 2: Customer Storefront

### Homepage And Recommendations

- [ ] **Codex**: build the cinematic Shoppy homepage with hero photography,
  one primary CTA per band, editorial spacing, and responsive art direction.
- [ ] **Codex**: implement personalized recommendation feed, trending section,
  and exact-layout skeletons.
- [ ] **Codex**: use a 60-second recommendation stale time and disable window
  focus refetching.
- [ ] **Codex**: silently use trending products when the personalized feed is
  empty.
- [ ] **Codex**: implement feed pagination only if the backend exposes a
  cursor/page contract; until then, render the bounded `limit` response.

### Catalog And Search

- [ ] **Codex**: implement category navigation and active voucher discovery.
- [ ] **Codex**: build product listing with infinite pagination, category,
  price range, sort, empty state, and URL-synchronized filters.
- [ ] **Codex**: build debounced search with a submit action, URL state, recent
  searches, and backend-personalized result ordering.
- [ ] **Codex**: use a shared ProductCard base for catalog and recommendation
  cards; recommendation cards add a restrained personalized label.
- [ ] **Codex**: display original/effective price, discount percentage, sale
  state, stock state, and variant availability using server-derived values.

### Product Detail

- [ ] **Codex**: build product detail with breadcrumbs, responsive ImageKit
  gallery, zoom image, description, price, stock, and add-to-cart controls.
- [ ] **Codex**: use ImageKit transformations for thumbnails
  `w=400,q=80,f=auto` and zoom images `w=1200,q=90`.
- [ ] **Codex**: require a valid active variant before adding a variant
  product to cart.
- [ ] **Codex**: render variant attributes, SKU, price, sale, and stock.
- [ ] **Codex**: implement the similar-products recommendation surface.

### Behavior Events

- [ ] **Codex**: implement a fire-and-forget `useEventTracker` that never
  blocks navigation or surfaces errors to the shopper.
- [ ] **Codex**: track one view event when a product card meaningfully enters
  the viewport, with deduplication per session/page impression.
- [ ] **Codex**: track product-card click and product-detail view events.
- [ ] **Codex**: track submitted searches and successful add-to-cart actions.
- [ ] **Codex**: track likes from the UI; never emit a client-side purchase
  event.
- [!] **Backend**: persisted saved items/wishlist require CRUD endpoints.
  Until available, the like control is an event signal only and must not imply
  durable storage.

### Phase 2 Acceptance

- [ ] **Codex**: storefront supports desktop, tablet, and mobile layouts.
- [ ] **Codex**: product pricing and availability always come from backend
  responses.
- [ ] **Codex**: recommendation failures degrade to catalog/trending content.
- [ ] **Codex**: catalog, PDP, search, and event-tracking tests pass.

## Phase 3: Cart, Checkout, And Orders

### Cart

- [ ] **Codex**: build cart drawer, cart page, mini-cart badge, line items,
  variant details, totals, and empty state.
- [ ] **Codex**: implement optimistic add, quantity update, remove, and clear
  mutations with snapshot rollback and settled invalidation.
- [ ] **Codex**: reconcile the optimistic badge with the server `itemCount`.
- [ ] **Codex**: handle variant-required, stock, deleted-product, and merge
  conflict errors with actionable localized messages.
- [ ] **Codex**: implement cart upsell recommendations excluding cart lines.

### Checkout

- [ ] **Codex**: implement a transactional multi-step checkout flow:
  contact/address, voucher and quote review, confirmation, and Stripe redirect.
- [ ] **Codex**: validate every step with React Hook Form and Zod.
- [ ] **Codex**: request server-authoritative quotes and display original
  subtotal, product sale discount, voucher discount, shipping, and total.
- [ ] **Codex**: generate a stable idempotency key for one checkout attempt,
  reuse it for retries, and create a new key only when the attempt is reset.
- [ ] **Codex**: call checkout with email, address, voucher, and the
  `Idempotency-Key` header, then use `window.location.assign(checkoutUrl)`.
- [ ] **Codex**: never send authoritative prices, totals, payment state, or
  refund values.
- [ ] **Codex**: treat shipping as the server quote's standard/free shipping
  result; do not present fake shipping choices.
- [!] **Backend**: multiple shipping-method selection requires a shipping
  methods/quote contract.

### Orders And Realtime

- [ ] **Codex**: build checkout success and cancel pages. Success reads
  identifiers for display/refetch only and never marks an order paid.
- [ ] **Codex**: build owned order history and order detail for Clerk users and
  signed guests.
- [ ] **Codex**: map every order/payment status and event reason to localized
  labels, descriptions, and timeline stages.
- [ ] **Codex**: connect the existing typed Socket.IO client with Clerk or
  signed guest credentials.
- [ ] **Codex**: patch or invalidate the matching order queries on
  `order:status`.
- [ ] **Codex**: refetch active order queries once on `orders:connected` after
  initial connect/reconnect; do not use interval polling.
- [ ] **Codex**: notify users of meaningful status transitions without
  duplicating toasts after reconnect.

### Phase 3 Acceptance

- [ ] **Codex**: cart rollback preserves the previous UI after failed
  mutations.
- [ ] **Codex**: checkout retries reuse the same idempotency key.
- [ ] **Codex**: Stripe redirect is the only payment-entry path.
- [ ] **Codex**: order status updates appear live without polling.
- [ ] **Codex**: cart, checkout, order, and Socket.IO tests pass.

## Phase 4: Reviews And Customer Account

### Reviews

- [ ] **Codex**: build paginated review list with ratings, verified-purchase
  badge, images, loading state, and empty state.
- [ ] **Codex**: build authenticated create, update, and delete review flows.
- [ ] **Codex**: upload JPEG, PNG, WebP, or AVIF review images through
  multipart requests after the review exists.
- [ ] **Codex**: enforce a 5 MB client pre-check and six-image UI limit while
  treating backend validation as authoritative.
- [ ] **Codex**: support owned image deletion and gallery preview.

### Account

- [ ] **Codex**: build Clerk profile/account entry points and local
  `/auth/me` profile query.
- [ ] **Codex**: show the synchronized application role and role-specific
  navigation.
- [!] **Backend**: address-book CRUD endpoints are required before editable
  saved addresses can be shipped.
- [!] **Backend**: profile preference update endpoints are required before
  category/tag preference controls can be shipped.
- [!] **Backend**: saved-items/wishlist CRUD endpoints are required before a
  durable saved-items page can be shipped.

### Phase 4 Acceptance

- [ ] **Codex**: users can manage only their own review and review images.
- [ ] **Codex**: account screens clearly distinguish Clerk-managed identity
  fields from backend-managed commerce fields.
- [ ] **Codex**: review and account tests pass.

## Phase 5: Shop Staff Workspace

- [ ] **Codex**: create a role-gated transactional dashboard for
  `shop_staff` and `admin`.
- [ ] **Codex**: build the fulfillment queue from
  `GET /api/v1/shop-staff/orders`.
- [ ] **Codex**: support paid-to-processing and
  processing-to-ready-for-pickup transitions with confirmations.
- [ ] **Codex**: assign a shipper to ready orders.
- [ ] **Codex**: request refunds for eligible unshipped orders with a required
  reason.
- [ ] **Codex**: update staff order queries from realtime events.
- [ ] **Codex**: build product create/edit forms for base products, variants,
  attributes, stock, active state, scheduled sales, categories, and tags.
- [ ] **Codex**: build product ImageKit upload, preview, reorder presentation,
  and owned deletion UI within the backend's 12-image limit.
- [ ] **Codex**: build category and scoped voucher creation forms with
  localized validation.
- [!] **Backend**: staff catalog listing, including inactive products, is
  required for a complete product-management table and edit navigation.
- [!] **Backend**: active shipper listing/search is required for a usable
  assignment picker; entering an unknown Clerk ID is not an acceptable final
  UX.
- [!] **Backend**: category update/delete and voucher list/update/deactivate
  endpoints are required for complete management screens.

### Phase 5 Acceptance

- [ ] **Codex**: role guards prevent customer and shipper access.
- [ ] **Codex**: invalid order transitions and stock/sale validation are
  presented using backend error codes.
- [ ] **Codex**: staff workflows are usable on tablet and desktop.
- [ ] **Codex**: shop staff tests pass.

## Phase 6: Shipper Workspace

- [ ] **Codex**: create a role-gated, mobile-first shipper dashboard.
- [ ] **Codex**: list only orders assigned to the signed-in shipper.
- [ ] **Codex**: support pickup, delivered, and delivery-failed actions.
- [ ] **Codex**: require and validate a failure note for delivery failures.
- [ ] **Codex**: use large touch targets, concise order information, address
  copy action, and confirmation dialogs.
- [ ] **Codex**: refresh assigned orders after realtime status events and
  mutations.

### Phase 6 Acceptance

- [ ] **Codex**: shipper actions match backend transition rules.
- [ ] **Codex**: another actor cannot access shipper routes through navigation
  or direct URL entry.
- [ ] **Codex**: shipper workflow tests pass.

## Phase 7: Admin Workspace

- [ ] **Codex**: create an admin-only transactional dashboard.
- [ ] **Codex**: build payment-review queue with fulfill/refund decisions and
  required notes.
- [ ] **Codex**: build shop refund-request queue with approve/reject decisions
  and required notes.
- [ ] **Codex**: display stock-conflict, Stripe-unavailable, pending-refund,
  and completed decision states.
- [ ] **Codex**: build the role-update action once a selectable user list is
  available.
- [!] **Backend**: admin user list/search/pagination is required for practical
  role management; the current update-by-`clerkId` endpoint alone is
  insufficient.
- [!] **Backend**: general admin order search/filter is required for a complete
  operations dashboard beyond the two review queues.

### Phase 7 Acceptance

- [ ] **Codex**: admin decisions are confirmation-gated and invalidate all
  affected queues/details.
- [ ] **Codex**: only admins can access admin routes and actions.
- [ ] **Codex**: admin workflow tests pass.

## Phase 8: Quality, CI, And Release

### Automated Quality

- [ ] **Codex**: configure Vitest, React Testing Library, user-event, jsdom,
  and MSW.
- [x] **Codex**: test API envelope parsing, authentication headers, guest
  session renewal, and cart merge.
- [ ] **Codex**: test optimistic cart rollback and checkout idempotency key
  reuse.
- [ ] **Codex**: test recommendation fallback and behavior event
  deduplication.
- [ ] **Codex**: test route guards for customer, shop staff, shipper, and
  admin roles.
- [ ] **Codex**: test order Socket.IO cache updates and reconnect behavior.
- [ ] **Codex**: add CI checks for lint, TypeScript/build, and tests.

### UX And Performance

- [ ] **Codex**: audit keyboard navigation, focus restoration, dialog focus
  traps, form labels, landmarks, image alt text, and screen-reader status
  announcements.
- [ ] **Codex**: verify WCAG AA contrast across black, cream, aloe, and
  pistachio surfaces.
- [ ] **Codex**: test layouts at mobile, tablet, desktop, and wide breakpoints.
- [ ] **Codex**: verify route-level code splitting and avoid loading actor
  dashboard code in the customer storefront entry path.
- [ ] **Codex**: optimize responsive images, lazy loading, font loading, and
  cumulative layout shift.
- [ ] **Codex**: ensure skeletons mirror final layouts and every query surface
  has loading, empty, error, and retry behavior.
- [ ] **Codex**: run Lighthouse checks on home, product detail, cart, checkout,
  and one dashboard route.

### Release

- [ ] **User**: provide production frontend URL and final environment values.
- [ ] **User**: configure production Clerk origins and redirects.
- [ ] **User**: confirm backend CORS, Stripe success/cancel URLs, and
  `FRONTEND_ORDER_URL` match the deployed frontend.
- [ ] **Codex**: document local development, environment variables, build,
  test, and deployment commands.
- [ ] **Codex**: verify no private ImageKit, Clerk, Stripe, Resend, AWS, MongoDB,
  or Redis secrets are present in the client bundle.
- [ ] **Codex**: perform a production smoke test for guest shopping, signed-in
  cart merge, Stripe redirect, order realtime, and each actor dashboard.

## Backend Dependencies

These tasks remain in the frontend roadmap but cannot be marked complete until
the backend exposes the required contracts:

- [!] Address-book CRUD for authenticated customers.
- [!] Saved-items/wishlist CRUD.
- [!] Customer preference update for recommendation categories/tags.
- [!] Admin user listing, search, and pagination.
- [!] Shop-staff catalog listing including inactive products.
- [!] Active shipper listing/search for assignment.
- [!] Category update/delete.
- [!] Voucher listing, update, and deactivation.
- [!] General admin order search/filter.
- [!] Shipping-method quote/selection, only if multiple methods become a
  product requirement.

When a backend dependency is added, document its endpoint, request/response
types, authorization, error codes, and frontend tasks it unblocks before
starting the UI.

## Definition Of Done

A phase is complete only when:

- Its user-visible copy exists and is reviewed in Vietnamese and English.
- Its responsive layouts follow the selected cinematic or transactional track
  from `DESIGN.md`.
- Every API surface has loading, empty, error, retry, and unauthorized states.
- Backend-owned prices, totals, payment state, stock, and role permissions are
  never duplicated as client authority.
- Relevant route guards, forms, mutations, realtime behavior, and rollback
  paths are covered by automated tests.
- `npm run lint`, `npm run build`, and the frontend test command pass.
- Keyboard, focus, contrast, and mobile touch-target checks pass.
- This file records the latest verification date, test count, active blockers,
  and any scope change.
