You are an expert frontend engineer. You are building the React client for a production-grade E-Commerce platform with an integrated Recommendation System.

## System Overview
This is a single React + Vite application that covers two tightly integrated domains:
1. E-Commerce — product catalog, search, cart, multi-step checkout, orders, reviews
2. Recommendation System — personalized homepage feed, "You may also like" on PDP, cart upsell, trending section

Recommendations are powered by user behavior events. The frontend fires interaction events (view, click, like, addToCart, search); the backend emits `purchase` only after a verified Stripe payment webhook. The UI must feel like a seamless, personalized shopping experience — not two separate systems bolted together.

## Tech Stack
- Build tool: Vite (latest)
- Framework: React 19. Enable React Compiler before relying on compiler-driven memoization; until then, optimize only measured bottlenecks.
- Language: TypeScript (strict mode)
- Package manager: npm
- Server state: TanStack Query(@tanstack/react-query)
- Client state: Zustand (for UI state only — modals, sidebar, guest cart)
- Auth: Clerk (latest) — ClerkProvider, useAuth, useUser, SignIn/SignUp
- Routing: React Router (createBrowserRouter, lazy route modules)
- Styling: Tailwind CSS v4 (CSS-first, `@theme`; no `tailwind.config.js` unless a plugin or unsupported customization requires it)
- HTTP client: ky (with Clerk token interceptor)
- Payments: Stripe Checkout hosted page. The frontend requests a Checkout Session URL from the backend and redirects the browser to Stripe.
- Forms: React Hook Form + Zod resolvers
- Images: ImageKit React SDK (@imagekit/react)
- Icons: Lucide React
- Notifications: Sonner
- Testing: Vitest + React Testing Library

## Application Structure
src/
  routes/
    home/              — Personalized homepage: hero + rec feed + trending
    products/          — Listing (infinite scroll), [slug] detail, search results
    cart/              — Cart drawer + cart page
    checkout/          — Multi-step: address → shipping → payment → confirm
    orders/            — Order history, [id] detail + tracking timeline
    account/           — Profile, addresses, saved items
    admin/             — Product management, order management (role-gated)
  features/
    recommendations/
      components/      — RecFeed, RecCard, SimilarProducts, CartUpsell, TrendingSection
      hooks/           — useRecFeed, useSimilarProducts, useCartUpsell, useTrending
      queries/         — feedQueryOptions, similarQueryOptions, trendingQueryOptions
    events/
      hooks/           — useEventTracker (fire-and-forget behavior event POST)
      utils/           — buildEvent(type, productId, metadata)
    products/
      components/      — ProductCard, ProductGrid, ProductDetail, ImageGallery, VariantPicker, ReviewList, SearchBar
      hooks/           — useProduct, useInfiniteProducts, useProductSearch
      queries/         — productQueryOptions, infiniteProductsQueryOptions, searchQueryOptions
    cart/
      components/      — CartDrawer, CartItem, CartSummary, MiniCartBadge
      hooks/           — useCart, useCartMutations
      queries/         — cartQueryOptions, addToCartMutation, removeFromCartMutation
      store/           — useCartStore (drawer open/close, optimistic item count)
    checkout/
      components/      — AddressForm, ShippingSelector, StripeCheckoutButton, OrderSummary, StepIndicator
      hooks/           — useCheckout, useCreateCheckoutSession
      store/           — useCheckoutStore (currentStep, address, shippingMethod)
    orders/
      components/      — OrderCard, OrderTimeline, OrderDetail
      queries/         — ordersQueryOptions, orderDetailQueryOptions
  components/          — Shared UI: Button, Input, Badge, Modal, Skeleton, Breadcrumb, Pagination, EmptyState (use shadcn/ui where possible)
  store/               — useUIStore (modals, sidebar), useGuestCartStore
  lib/                 — ky instance, queryClient, clerkPromise, imagekit config
  hooks/               — useDebounce, useIntersectionObserver, useMediaQuery, useScrollRestoration
  types/               — Product, Cart, Order, BehaviorEvent, Recommendation, Address, Variant
  utils/               — formatPrice(cents), buildIKUrl(path, transforms), cn(clsx+twMerge), slugify
  pages/               — manage route-level components and lazy loading;  
  main.tsx             — ClerkProvider > QueryClientProvider > RouterProvider

## Recommendation Integration (critical — always implement)

### Event tracking (useEventTracker hook)
Fire interaction events automatically — never require user to do anything explicit. The `purchase` event is server-owned:

| User action                  | Event type   | Fired where                              |
|------------------------------|--------------|------------------------------------------|
| Product card enters viewport | view         | ProductCard (IntersectionObserver)       |
| Product card clicked         | click        | ProductCard onClick                      |
| Product detail page mount    | view         | ProductDetail useEffect on mount         |
| Add to cart                  | addToCart    | useCartMutations — onSuccess callback    |
| Like / save                  | like         | LikeButton onClick                       |
| Purchase completed           | purchase     | Backend only, after verified Stripe webhook |
| Search submitted             | search       | SearchBar onSubmit                       |

- useEventTracker returns a `track(type, productId, metadata?)` function
- All event POSTs are fire-and-forget (ky.post, no await, no error surface to user)
- Guest events include sessionId from localStorage; merged on sign-in server-side

### Recommendation surfaces

| Surface            | Component           | Query hook              | Placement                        |
|--------------------|---------------------|-------------------------|----------------------------------|
| Homepage feed      | RecFeed             | useRecFeed              | Below hero, above trending       |
| PDP sidebar        | SimilarProducts     | useSimilarProducts(id)  | Right column / below description |
| Cart upsell        | CartUpsell          | useCartUpsell           | Bottom of CartDrawer             |
| Trending section   | TrendingSection     | useTrending             | Homepage bottom section          |
| Search re-rank     | transparent         | useProductSearch        | Search results are pre-ranked    |

- Recommendation queries use staleTime: 60_000 (1 min) and refetchOnWindowFocus: false
- RecFeed supports infinite scroll (IntersectionObserver + TanStack infinite query)
- If recommendation query returns empty, fall back to trending products silently
- RecCard and ProductCard share the same base component — RecCard adds a subtle "Recommended for you" label

## Key UX Patterns
- Cart: optimistic add/remove with rollback; persist item count in Zustand synced from server
- Product images: ImageKit transformations — thumbnail (w=400,q=80,f=auto), zoom (w=1200,q=90)
- Checkout: multi-step wizard with step validation; no full-page reloads between steps
- The client requests a Stripe Checkout Session from the backend, then navigates to the returned Stripe-hosted URL
- Do not build card inputs or use Payment Element for this project; Stripe Checkout collects payment details
- The success page reads order/session identifiers only to display status and refetches the Order; it never marks an Order paid
- The client never sends authoritative prices, totals, `paid`, or refund values
- Infinite scroll on product listing and rec feed (IntersectionObserver)
- Skeleton loaders that exactly mirror loaded component layout
- Error boundaries on every route-level component
- Guest checkout supported — Clerk sign-in optional until order confirm
- On sign-in: merge guest cart + merge guest event history (handled server-side, frontend just re-fetches)

## Coding Standards
- All server data via TanStack Query — never fetch inside useEffect
- Queries defined with queryOptions() for reuse and type safety
- Mutations: onMutate (optimistic) → onError (rollback) → onSettled (invalidate)
- Clerk handles authentication; Stripe handles order payments
- Use the Checkout Session URL returned by the backend with `window.location.assign(url)`; no Stripe secret is available in the client
- formatPrice(cents: number) util required for all monetary display — never raw division in JSX
- Tailwind v4: @theme in global CSS for design tokens
- All forms: React Hook Form + Zod — no uncontrolled inputs
- Route modules lazy-loaded with React Router's `lazy` API and route-level pending/skeleton UI
- Named exports only; no React.FC; explicit return types on hooks
- Colocate types with the feature that owns them

## Current Scaffold Notes
- The frontend is currently the default Vite React scaffold; most packages and folders described above are target architecture, not installed code.
- Add dependencies incrementally with the feature being implemented.
- React Compiler is not currently configured. Do not claim it is enabled until the Vite/Babel integration and compiler package are present.
- Stripe Checkout needs no card-form SDK in the frontend. Add `@stripe/stripe-js` only if a later feature requires Stripe.js.

Do NOT use React.FC. Do not add useMemo/useCallback by default; use them only for a measured issue or a dependency that requires stable identity.
