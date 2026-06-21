# Shoppy Frontend

React 19 + Vite storefront and workspace client for Shoppy. The app covers
customer shopping, checkout, orders, reviews, account management, shop staff
operations, and admin decisions.

## Requirements

- Node.js 22
- npm
- Backend API reachable through `VITE_API_URL`

## Environment

Copy `.env.example` to `.env.local` and provide:

```bash
VITE_API_URL=http://localhost:4000/api/v1
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_IMAGEKIT_PUBLIC_KEY=public_...
VITE_IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/...
```

Only publishable browser values belong in `VITE_*`. Do not place Clerk secret
keys, Stripe secrets, ImageKit private keys, Resend keys, AWS credentials,
MongoDB URIs, Redis URLs, or guest-session secrets in the frontend environment.

## Development

```bash
npm ci
npm run dev
```

Useful commands:

```bash
npm run lint
npm run test
npm run build
npm run verify:bundle
npm run test:responsive
npm run test:lighthouse
npm run test:release
```

`test:responsive` expects a running preview server at
`http://127.0.0.1:4173` unless `SMOKE_BASE_URL` is set:

```bash
npm run build
npm run preview
npm run test:responsive
npm run test:lighthouse
npm run test:release
```

## Architecture

- `routes/` owns React Router lazy route adapters.
- `pages/` owns route page components.
- `features/` owns business modules, types, queries, and feature components.
- `components/` owns shared layout, providers, feedback, and UI primitives.
- `lib/` owns API, query, realtime, i18n, and environment utilities.
- `store/` owns UI-only Zustand state.

Server data is fetched through TanStack Query. Mutations preserve backend
authority for prices, stock, payment state, refunds, and role permissions.
Stripe Checkout is the only payment entry path.

## Release Checks

Before deploying:

```bash
npm run lint
npm run test
npm run build
npm run verify:bundle
```

Then preview the production build and run:

```bash
npm run preview
npm run test:responsive
```

Smoke-test guest shopping, signed-in cart merge, Stripe redirect, order
realtime, shop staff fulfillment, and admin payment/refund decisions against
the target backend. Confirm production Clerk origins/redirects, backend CORS,
Stripe success/cancel URLs, and `FRONTEND_ORDER_URL` all point to the deployed
frontend URL.
