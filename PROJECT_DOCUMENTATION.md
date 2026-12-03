# VyaparSetu / Dream — Technical Project Documentation

> Generated from repository inspection on 2026-11-29. This document describes code and configuration evidence. It is not a claim of line-by-line review of every source file. The repository contains thousands of files and a large archive of historical audit notes; coverage limitations are explicit in §40.

## 1. Project Overview

VyaparSetu (also branded “Vyapara Setu” in the mobile app) is a JavaScript/TypeScript monorepo for a commerce, delivery, and operations platform. It contains a React/Vite web application, an Expo/React Native mobile application, an Express/TypeScript API, shared packages, automated QA tooling, and deployment configuration. The visible product workflows include customer shopping, admin operations, and delivery partner workflows. “Android app” in this repository means the Expo React Native customer app with generated/native Android project files; the source of the UI is TypeScript/React Native, not a separately authored Kotlin application.

The root manifest calls the workspace `vyaparsetu-monorepo`; backend and web packages retain older CPS Store naming. `MASTER_PRD.md` and `PROJECT_MODULES.md` are repository-authored reverse-engineering documents and useful indexes, but their status claims are time-bound and were not treated as current runtime proof.

## 2. Project Goals and Business Purpose

Code evidence indicates an India-focused quick-commerce/e-commerce product: the data model includes pincodes, UPI and GST-related configuration; the clients expose catalog, cart, checkout, order tracking, and delivery workflows. Customer, admin, and delivery roles are present. This purpose is inferred from implementation identifiers and configuration, not a separate product brief verified in this pass.

## 3. Technology Stack

| Area | Verified stack | Evidence / notes |
|---|---|---|
| Workspace | npm workspaces, TypeScript / JavaScript | Root `package.json`; workspaces `packages/*`, `apps/*`, `backend`, `frontend`. |
| Web | React 19, Vite 6, React Router 6, Redux Toolkit / RTK Query, Axios, Tailwind CSS, Socket.IO client | `frontend/package.json`, `frontend/src`. |
| Mobile | Expo SDK 55, React Native 0.83, React Navigation 7, Redux Toolkit, redux-persist, Firebase, Expo notifications/location, Razorpay native module | `apps/customer-app/package.json`, app config and source. The mobile project config declares Android/iOS; web is not included in `platforms`. |
| API | Node.js, Express 4, TypeScript, Mongoose 8, Socket.IO, BullMQ | `backend/package.json`, `backend/src`. |
| Persistence/cache/jobs | MongoDB/Mongoose; Redis/ioredis; BullMQ | MongoDB replica-set Compose config supports transaction use. |
| Search/media/payments | Algolia, Qdrant client, Cloudinary, Razorpay, Google Maps, SMS/email providers | Dependencies and environment variable names show integrations; provider availability/config validity is environment-dependent. |
| Shared code | `@vyaparsetu/shared-utils`, `@vyaparsetu/i18n`, `@vyaparsetu/types`, `@vyaparsetu/api-client` | `packages/`. `shared-utils` exports delivery, pincode, timeline, and payment surfaces. |
| QA / observability | Jest, Vitest, Playwright, k6, Newman/Schemathesis scripts, Sentry | Manifests and test folders; tests were not executed for this documentation task. |
| Infrastructure | Docker Compose, Dockerfiles, Nginx, Railway/EAS config, GitHub Actions | Root and application deployment files. |

## 4. Repository Structure

| Path | Role |
|---|---|
| `.` | Root workspace manifests, Compose files, engineering reports and docs. |
| `backend/src` | Express API implementation: app setup, routes, domains, models, services, jobs, queues, scripts. |
| `backend/tests, backend/test` | API/backend tests including unit, integration, security, contract, property, chaos, load and generated tests. |
| `frontend/src` | Browser app, pages, components, Redux/RTK Query, contexts, services, and tests. |
| `apps/customer-app/src` | Expo mobile app: screens, navigation, services, state, hooks, utilities, tests. |
| `apps/customer-app/android, ios` | Native project shells and generated/build integration artifacts for React Native. |
| `packages/*` | Local shared libraries: API client, i18n, shared business utilities, types. |
| `services/embedding-service` | Python embedding-service source and requirements. |
| `qa/` | Custom Playwright/AI-driven QA runner, agents, flows, reports, result snapshots. |
| `scripts/` | Development, smoke, crawl, setup, validation, deployment helper scripts. |
| `release/, ops/, docs/` | Release/operations checklists and module notes; some release files are generated artifacts. |
| `nginx/, docker-compose*.yml, Dockerfiles` | Local and deployment container/proxy setup. |
| `android/` | Root-level native Android project also exists; likely legacy/alternate/native build setup. Relationship to `apps/customer-app/android` needs separate build provenance inspection. |

### Generated, vendored, or runtime-only areas

The inventory in §40 omits directories that are tool output or third-party install/build content: `.git`, `node_modules`, `dist`, `build`, `coverage`, `.expo`, `.gradle`, `Pods`, `.cxx`, Playwright test output, Python virtual environments and bytecode, and MongoDB binaries. These are excluded from source-level interpretation because they are derived, vendored, or runtime artifacts. Native project source/configuration outside generated build directories remains in the inventory. `frontend/dist/index.html` was already modified in the checkout before this documentation task and is not used as canonical source.

## 5. System Architecture

```mermaid
flowchart LR
  WEB[React/Vite Web: customer, admin, delivery] -->|HTTP / Socket.IO| API[Express TypeScript API]
  MOB[Expo / React Native app] -->|HTTP / Socket.IO| API
  API --> DB[(MongoDB / Mongoose)]
  API --> REDIS[(Redis)]
  API --> Q[BullMQ queues / workers]
  API --> EXT[External services: Razorpay, Cloudinary, Maps, SMS/email, Algolia/Qdrant, Sentry]
  Q --> REDIS
  SH[Shared workspace packages] -. imports .-> WEB
  SH -. imports .-> MOB
```

Both clients are designed to call the API. The API composes an `/api` router in `backend/src/createApp.ts`, while `backend/src/index.ts` configures runtime concerns and listens on `0.0.0.0`. Socket.IO is created in the server bootstrap and client integrations exist in web/mobile. Exact event names and all client-to-server call relationships were not exhaustively traced here.

## 6. Website Architecture

`frontend/src/main.tsx` initializes Sentry, service-worker behavior, runtime API origin hints, and React rendering. `frontend/src/App.tsx` composes Redux, React Router, global contexts, auth/cart initialization, error boundaries, and lazy-loaded pages. Customer, admin, and delivery route groups live in a single router tree with auth/role guards. The source folder contains `pages`, `components`, `admin`, `hooks`, `store`, `contexts`, `config`, `utils`, `payments`, and tests. RTK Query endpoints are centralized primarily in `frontend/src/store/api.ts`; direct Axios instances are in config/API modules.

Local development currently uses Vite. `frontend/src/config/runtime.ts` derives the API origin and supports relative `/api` URLs. Vite config proxies `/api` and `/socket.io`; the Docker development stack mounts source and exposes the browser app at port 5173. The current Compose setup points Vite proxy traffic at the `backend` service.

### Main web page/route inventory

The route definitions are in `frontend/src/App.tsx`. Public/customer routes include `/`, login/signup, product listing/search/detail, category/menu, cart/checkout/order success/order list/detail/tracking, profile/account/address/settings/notification preferences, informational/help pages. Admin routes include dashboard, product CRUD, users, orders/details, route planning/preview/recent/detail/map, delivery partners, analytics, notification analytics, finance, payment logs/recovery, reports, support, settings/profile. Delivery routes include signup/login/dashboard/profile/earnings/referral/support/messages/settings/selfie/emergency/help. Additional routes cover refer-and-earn, message center, OTP test and debug surfaces. Several footer routes map to `ComingSoonPage`; route existence does not imply implemented business functionality. A full list of `.tsx` page paths appears in §40 inventory.

## 7. Android / Mobile Application Architecture

The mobile client is Expo/React Native (not native Android UI source). Entry: `apps/customer-app/index.ts` registers Expo root component and a background location task; `apps/customer-app/App.tsx` wraps Redux persistence, safe area, error boundary and `RootNavigator`, initializes connectivity/auth bootstrap, sockets, feature flags, push notification registration, and Sentry when configured. Android and iOS native projects are present. Expo config currently lists only `android` and `ios`, so `expo start --web` refuses to run without changing project config.

`RootNavigator.tsx` selects loading, onboarding, admin, delivery, customer, or unauthenticated navigation based on auth state and user role. Customer tabs are Home, Categories, Cart, Orders, Account. Additional stack screens cover search, product detail/reviews, checkout, addresses, order success/detail/tracking, profile, notifications, settings, referral and informational screens. `AdminNavigator.tsx` registers admin operations screens. `DeliveryNavigator.tsx` registers delivery dashboard, profile, emergency, selfie, settings, help, KYC, and route screens, and activates location tracking based on online availability.

The application also contains offline/network hooks, local persistence, push and socket services, API modules and test suites. Exact behavior of every screen and hook is not asserted beyond inspected navigation/entry wiring; screen source paths are inventoried in §40.

## 8. Backend Architecture

`backend/src/index.ts` loads environment configuration, validates required configuration, initializes database/cache/server dependencies, installs Socket.IO, registers runtime jobs/workers, and listens. `createApp.ts` constructs Express middleware and the route tree; controllers, services, repositories/models, queues/workers, and domain folders provide behavior. Both domain-oriented modules and legacy root route/controller/service/model trees coexist. This means architecture is mixed/partially modular rather than uniformly layered.

Domain folders found: `cart`, `catalog`, `communication`, `delivery`, `events`, `finance`, `identity`, `invoice`, `media`, `notifications`, `operations`, `orders`, `payments`, `products`, `routes`, `search`, `security`, `tracking`, `upi`, `uploads`, and `user`. Cross-domain imports and legacy counterparts exist; the authority rules in `ARCHITECTURE_AUTHORITY.md` and `ARCHITECTURE_OVERVIEW.md` describe intended boundaries, not proof that all files obey them.

### API route groups mounted by `createApp.ts`

| API prefix | Router/module | Notes |
|---|---|---|
| `/auth` | `domains/identity/routes/auth` | Conditional on `enableAuth`. |
| `/user` | `domains/identity/routes/user` | Profile/account/address. |
| `/users` | `domains/security/routes/mobileVerifyRoutes` | Mobile verification. |
| `/products/:productId/reviews` | `routes/reviews` | Nested review router mounted before products. |
| `/products` | `domains/catalog/routes/products` | Catalog. |
| `/cart` | `routes/cart` | Cart. |
| `/orders` | `routes/orders; orderTracking; invoice` | Orders, tracking and invoice routes share prefix. |
| `/delivery-fee` | `routes/deliveryFee` | Legacy delivery fee. |
| `/delivery-fee-v2` | `routes/enhancedDeliveryFeeRoutes` | Enhanced fee. |
| `/delivery-personnel` | `routes/deliveryPersonnel` | Personnel. |
| `/delivery` | `routes/deliveryAuth` | Delivery partner auth/lifecycle. |
| `/support` | `routes/support` | Support. |
| `/pincode` | `routes/pincodeRoutes` | Serviceability. |
| `/location` | `routes/locationRoutes` | Location. |
| `/admin` | `routes/admin` | Admin. |
| `/admin/ops` | `routes/adminOps` | Ops. |
| `/otp` | `domains/security/routes/otpRoutes` | OTP. |
| `/notifications` | `domains/communication/routes/notifications` | Notifications. |
| `/admin/notifications/bulk` | `domains/communication/routes/bulkNotifications` | Bulk notifications. |
| `/uploads` | `domains/uploads/routes/uploads` | Uploads. |
| `/upi` | `routes/upi` | UPI. |
| `/payment` | `domains/finance/routes/paymentRoutes` | Legacy finance payment path coexists with new payment domain. |
| `/payment-intents` | `domains/payments/routes/paymentIntents.routes` | Payment intent flow. |
| `/payment-status` | `domains/payments/routes/paymentStatus.routes` | Payment status. |
| `/payments` | `domains/payments/routes/payments.routes` | Payments. |
| `/webhooks` | `domains/payments/routes/webhooks.routes` | Webhook handlers. |
| `/admin/tracking*` | `admin tracking route groups` | Tracking, learning, on-call and escalation. |
| `/internal/*` | `internal tracking/payment/finance/refund/notification/metrics routers` | Internal endpoints; inspect router middleware before exposing. |
| `/coupons` | `routes/coupons` | Coupons. |
| `/` | `routes/featureFlagsApi` | Feature flags. |

Queue-enabled optional mount groups include voice, voice corrections/metrics, semantic search, queue admin/metrics, experiments and metrics. Development-only mounts include `/dev/notifications` and `/debug`; `createApp.ts` explicitly excludes debug routes in production. The mounted path is `/api` plus the listed prefix plus the router-local path.

### Endpoint declaration inventory

Static scan found 327 Express-style route declarations across 64 backend route/domain files (excluding test folders). The following is an inventory of route-local method/path declarations, not a fully normalized OpenAPI contract: mount prefixes are in the preceding table, aliases and middleware may affect effective behavior, and dynamic route construction may not be captured.

| Method | Router-local path | Source file |
|---|---|---|
| `GET` | `/` | `backend/src/domains/catalog/routes/products.ts` |
| `POST` | `/` | `backend/src/domains/catalog/routes/products.ts` |
| `DELETE` | `/:id` | `backend/src/domains/catalog/routes/products.ts` |
| `GET` | `/:id` | `backend/src/domains/catalog/routes/products.ts` |
| `PUT` | `/:id` | `backend/src/domains/catalog/routes/products.ts` |
| `GET` | `/:id/similar` | `backend/src/domains/catalog/routes/products.ts` |
| `GET` | `/categories` | `backend/src/domains/catalog/routes/products.ts` |
| `GET` | `/search/suggestions` | `backend/src/domains/catalog/routes/products.ts` |
| `GET` | `/` | `backend/src/domains/catalog/routes/search.ts` |
| `GET` | `/suggestions` | `backend/src/domains/catalog/routes/search.ts` |
| `POST` | `/` | `backend/src/domains/communication/routes/bulkNotifications.ts` |
| `GET` | `/:jobId` | `backend/src/domains/communication/routes/bulkNotifications.ts` |
| `POST` | `/:jobId/cancel` | `backend/src/domains/communication/routes/bulkNotifications.ts` |
| `POST` | `/demo` | `backend/src/domains/communication/routes/devNotifications.ts` |
| `POST` | `/emit` | `backend/src/domains/communication/routes/devNotifications.ts` |
| `POST` | `/test` | `backend/src/domains/communication/routes/devNotifications.ts` |
| `GET` | `/` | `backend/src/domains/communication/routes/notifications.ts` |
| `DELETE` | `/:notificationId` | `backend/src/domains/communication/routes/notifications.ts` |
| `PUT` | `/:notificationId/read` | `backend/src/domains/communication/routes/notifications.ts` |
| `POST` | `/:notificationId/track` | `backend/src/domains/communication/routes/notifications.ts` |
| `GET` | `/metrics` | `backend/src/domains/communication/routes/notifications.ts` |
| `PUT` | `/read-all` | `backend/src/domains/communication/routes/notifications.ts` |
| `GET` | `/unread/count` | `backend/src/domains/communication/routes/notifications.ts` |
| `GET` | `/v2` | `backend/src/domains/communication/routes/notifications.ts` |
| `GET` | `io` | `backend/src/domains/communication/services/socketEmitter.ts` |
| `GET` | `all` | `backend/src/domains/communication/templates/notificationTemplates.ts` |
| `GET` | `User-Agent` | `backend/src/domains/finance/controllers/upiController.ts` |
| `GET` | `/` | `backend/src/domains/finance/routes/paymentRoutes.ts` |
| `POST` | `/callback` | `backend/src/domains/finance/routes/paymentRoutes.ts` |
| `POST` | `/create-order` | `backend/src/domains/finance/routes/paymentRoutes.ts` |
| `GET` | `/details/:payment_id` | `backend/src/domains/finance/routes/paymentRoutes.ts` |
| `GET` | `/stats/overview` | `backend/src/domains/finance/routes/paymentRoutes.ts` |
| `POST` | `/verify` | `backend/src/domains/finance/routes/paymentRoutes.ts` |
| `GET` | `blacklist:refresh:${refreshToken}` | `backend/src/domains/identity/controllers/authController.ts` |
| `POST` | `/change-password` | `backend/src/domains/identity/routes/auth.ts` |
| `POST` | `/check-phone` | `backend/src/domains/identity/routes/auth.ts` |
| `POST` | `/complete-onboarding` | `backend/src/domains/identity/routes/auth.ts` |
| `POST` | `/complete-profile` | `backend/src/domains/identity/routes/auth.ts` |
| `PUT` | `/complete-profile` | `backend/src/domains/identity/routes/auth.ts` |
| `DELETE` | `/delete-account` | `backend/src/domains/identity/routes/auth.ts` |
| `GET` | `/google` | `backend/src/domains/identity/routes/auth.ts` |
| `POST` | `/google-mobile` | `backend/src/domains/identity/routes/auth.ts` |
| `GET` | `/google/callback` | `backend/src/domains/identity/routes/auth.ts` |
| `POST` | `/login` | `backend/src/domains/identity/routes/auth.ts` |
| `POST` | `/logout` | `backend/src/domains/identity/routes/auth.ts` |
| `GET` | `/me` | `backend/src/domains/identity/routes/auth.ts` |
| `POST` | `/oauth` | `backend/src/domains/identity/routes/auth.ts` |
| `POST` | `/refresh` | `backend/src/domains/identity/routes/auth.ts` |
| `POST` | `/send-otp` | `backend/src/domains/identity/routes/auth.ts` |
| `POST` | `/signup` | `backend/src/domains/identity/routes/auth.ts` |
| `POST` | `/verify-onboarding-otp` | `backend/src/domains/identity/routes/auth.ts` |
| `POST` | `/verify-otp` | `backend/src/domains/identity/routes/auth.ts` |
| `GET` | `/addresses` | `backend/src/domains/identity/routes/user.ts` |
| `POST` | `/addresses` | `backend/src/domains/identity/routes/user.ts` |
| `DELETE` | `/addresses/:addressId` | `backend/src/domains/identity/routes/user.ts` |
| `PUT` | `/addresses/:addressId` | `backend/src/domains/identity/routes/user.ts` |
| `PATCH` | `/addresses/:addressId/default` | `backend/src/domains/identity/routes/user.ts` |
| `DELETE` | `/delete-account` | `backend/src/domains/identity/routes/user.ts` |
| `GET` | `/notification-preferences` | `backend/src/domains/identity/routes/user.ts` |
| `PUT` | `/notification-preferences` | `backend/src/domains/identity/routes/user.ts` |
| `GET` | `/profile` | `backend/src/domains/identity/routes/user.ts` |
| `PUT` | `/profile` | `backend/src/domains/identity/routes/user.ts` |
| `DELETE` | `/push-token` | `backend/src/domains/identity/routes/user.ts` |
| `POST` | `/push-token` | `backend/src/domains/identity/routes/user.ts` |
| `GET` | `/referral` | `backend/src/domains/identity/routes/user.ts` |
| `GET` | `/referral/stats` | `backend/src/domains/identity/routes/user.ts` |
| `POST` | `/verify-mobile` | `backend/src/domains/identity/routes/user.ts` |
| `GET` | `/:id/invoice` | `backend/src/domains/invoice/routes/invoice.routes.ts` |
| `POST` | `/:id/invoice/generate` | `backend/src/domains/invoice/routes/invoice.routes.ts` |
| `GET` | `/:id/invoice/preview` | `backend/src/domains/invoice/routes/invoice.routes.ts` |
| `GET` | `/:id/packing-slip` | `backend/src/domains/invoice/routes/invoice.routes.ts` |
| `GET` | `io` | `backend/src/domains/operations/controllers/deliveryOrderController.ts` |
| `GET` | `io` | `backend/src/domains/operations/controllers/deliveryOrderController.ts` |
| `GET` | `io` | `backend/src/domains/operations/controllers/deliveryOrderController.ts` |
| `GET` | `io` | `backend/src/domains/operations/controllers/deliveryOrderController.ts` |
| `GET` | `io` | `backend/src/domains/operations/controllers/deliveryOrderController.ts` |
| `GET` | `io` | `backend/src/domains/operations/controllers/deliveryOrderController.ts` |
| `GET` | `io` | `backend/src/domains/operations/controllers/deliveryOrderController.ts` |
| `GET` | `io` | `backend/src/domains/operations/controllers/deliveryOrderController.ts` |
| `GET` | `/verify` | `backend/src/domains/payments/routes/internalPaymentsVerification.ts` |
| `POST` | `/` | `backend/src/domains/payments/routes/paymentIntents.routes.ts` |
| `POST` | `/verify` | `backend/src/domains/payments/routes/paymentIntents.routes.ts` |
| `GET` | `/:orderId` | `backend/src/domains/payments/routes/paymentStatus.routes.ts` |
| `GET` | `/metrics` | `backend/src/domains/payments/routes/payments.routes.ts` |
| `POST` | `/metrics/reset` | `backend/src/domains/payments/routes/payments.routes.ts` |
| `GET` | `/verify/:orderId` | `backend/src/domains/payments/routes/payments.routes.ts` |
| `POST` | `/razorpay` | `backend/src/domains/payments/routes/webhooks.routes.ts` |
| `POST` | `/verify-mobile` | `backend/src/domains/security/routes/mobileVerifyRoutes.ts` |
| `POST` | `/payment/generate` | `backend/src/domains/security/routes/otpRoutes.ts` |
| `POST` | `/payment/resend` | `backend/src/domains/security/routes/otpRoutes.ts` |
| `POST` | `/payment/verify` | `backend/src/domains/security/routes/otpRoutes.ts` |
| `POST` | `/verification/generate` | `backend/src/domains/security/routes/otpRoutes.ts` |
| `GET` | `tracking:escalations:last_status` | `backend/src/domains/tracking/phase7/offlineRunner.ts` |
| `POST` | `/cloudinary` | `backend/src/domains/uploads/routes/uploads.ts` |
| `POST` | `/images` | `backend/src/domains/uploads/routes/uploads.ts` |
| `POST` | `/video` | `backend/src/domains/uploads/routes/uploads.ts` |
| `GET` | `/analytics` | `backend/src/routes/admin.ts` |
| `GET` | `/analytics` | `backend/src/routes/admin.ts` |
| `POST` | `/assign-deliveries` | `backend/src/routes/admin.ts` |
| `GET` | `/dashboard` | `backend/src/routes/admin.ts` |
| `GET` | `/dashboard` | `backend/src/routes/admin.ts` |
| `GET` | `/dashboard-stats` | `backend/src/routes/admin.ts` |
| `GET` | `/delivery-boys` | `backend/src/routes/admin.ts` |
| `GET` | `/delivery-boys-list` | `backend/src/routes/admin.ts` |
| `POST` | `/delivery-boys/:deliveryBoyId/kyc/review` | `backend/src/routes/admin.ts` |
| `PUT` | `/delivery-boys/:id/approve` | `backend/src/routes/admin.ts` |
| `PUT` | `/delivery-boys/:id/suspend` | `backend/src/routes/admin.ts` |
| `GET` | `/delivery-partners/available` | `backend/src/routes/admin.ts` |
| `GET` | `/gst-report` | `backend/src/routes/admin.ts` |
| `GET` | `/notifications/analytics` | `backend/src/routes/admin.ts` |
| `GET` | `/orders` | `backend/src/routes/admin.ts` |
| `POST` | `/orders/:id/confirm` | `backend/src/routes/admin.ts` |
| `POST` | `/orders/:id/pack` | `backend/src/routes/admin.ts` |
| `POST` | `/orders/:id/return` | `backend/src/routes/admin.ts` |
| `PATCH` | `/orders/:orderId` | `backend/src/routes/admin.ts` |
| `POST` | `/orders/:orderId/accept` | `backend/src/routes/admin.ts` |
| `PATCH` | `/orders/:orderId/assign` | `backend/src/routes/admin.ts` |
| `POST` | `/orders/:orderId/assign-admin` | `backend/src/routes/admin.ts` |
| `GET` | `/orders/:orderId/attempt` | `backend/src/routes/admin.ts` |
| `GET` | `/orders/:orderId/cod-collection` | `backend/src/routes/admin.ts` |
| `POST` | `/orders/:orderId/decline` | `backend/src/routes/admin.ts` |
| `GET` | `/orders/export` | `backend/src/routes/admin.ts` |
| `POST` | `/orders/purge` | `backend/src/routes/admin.ts` |
| `GET` | `/products` | `backend/src/routes/admin.ts` |
| `POST` | `/products` | `backend/src/routes/admin.ts` |
| `DELETE` | `/products/:id` | `backend/src/routes/admin.ts` |
| `PATCH` | `/products/:id` | `backend/src/routes/admin.ts` |
| `PUT` | `/products/:id` | `backend/src/routes/admin.ts` |
| `POST` | `/products/:id/publish` | `backend/src/routes/admin.ts` |
| `GET` | `/products/:id/versions` | `backend/src/routes/admin.ts` |
| `POST` | `/products/bulk` | `backend/src/routes/admin.ts` |
| `GET` | `/profile` | `backend/src/routes/admin.ts` |
| `GET` | `/routes` | `backend/src/routes/admin.ts` |
| `POST` | `/routes/:routeId/assign` | `backend/src/routes/admin.ts` |
| `GET` | `/routes/:routeId/detail` | `backend/src/routes/admin.ts` |
| `GET` | `/routes/:routeId/status` | `backend/src/routes/admin.ts` |
| `POST` | `/routes/assign` | `backend/src/routes/admin.ts` |
| `POST` | `/routes/compute` | `backend/src/routes/admin.ts` |
| `GET` | `/routes/overview` | `backend/src/routes/admin.ts` |
| `GET` | `/routes/recent` | `backend/src/routes/admin.ts` |
| `GET` | `/settings` | `backend/src/routes/admin.ts` |
| `PUT` | `/settings` | `backend/src/routes/admin.ts` |
| `GET` | `/stats` | `backend/src/routes/admin.ts` |
| `GET` | `/support-requests` | `backend/src/routes/admin.ts` |
| `POST` | `/support-requests/:id/resolve` | `backend/src/routes/admin.ts` |
| `POST` | `/upload/video` | `backend/src/routes/admin.ts` |
| `GET` | `/users` | `backend/src/routes/admin.ts` |
| `DELETE` | `/users/:id` | `backend/src/routes/admin.ts` |
| `PUT` | `/users/:id/make-delivery` | `backend/src/routes/admin.ts` |
| `GET` | `io` | `backend/src/routes/admin.ts` |
| `GET` | `io` | `backend/src/routes/admin.ts` |
| `GET` | `io` | `backend/src/routes/admin.ts` |
| `GET` | `/inventory/drift` | `backend/src/routes/adminOps.ts` |
| `GET` | `/metrics` | `backend/src/routes/adminOps.ts` |
| `GET` | `/outbox/failures` | `backend/src/routes/adminOps.ts` |
| `GET` | `/reservations/stuck` | `backend/src/routes/adminOps.ts` |
| `GET` | `/tracking/killswitch` | `backend/src/routes/adminOps.ts` |
| `POST` | `/tracking/killswitch` | `backend/src/routes/adminOps.ts` |
| `GET` | `${OPS_ROLE_KEY_PREFIX}${userId}` | `backend/src/routes/adminTracking.ts` |
| `GET` | `/active` | `backend/src/routes/adminTracking.ts` |
| `GET` | `/incidents` | `backend/src/routes/adminTracking.ts` |
| `GET` | `/incidents/:id` | `backend/src/routes/adminTracking.ts` |
| `POST` | `/incidents/:id/ack` | `backend/src/routes/adminTracking.ts` |
| `POST` | `/incidents/:id/close` | `backend/src/routes/adminTracking.ts` |
| `POST` | `/incidents/run-detection` | `backend/src/routes/adminTracking.ts` |
| `GET` | `/killswitch` | `backend/src/routes/adminTracking.ts` |
| `POST` | `/killswitch` | `backend/src/routes/adminTracking.ts` |
| `GET` | `/orders/:orderId` | `backend/src/routes/adminTracking.ts` |
| `GET` | `/overview` | `backend/src/routes/adminTracking.ts` |
| `GET` | `/riders/:riderId` | `backend/src/routes/adminTracking.ts` |
| `GET` | `/risk` | `backend/src/routes/adminTracking.ts` |
| `GET` | `${OPS_ROLE_KEY_PREFIX}${userId}` | `backend/src/routes/adminTrackingEscalations.ts` |
| `POST` | `/run` | `backend/src/routes/adminTrackingEscalations.ts` |
| `GET` | `/status` | `backend/src/routes/adminTrackingEscalations.ts` |
| `GET` | `${OPS_ROLE_KEY_PREFIX}${userId}` | `backend/src/routes/adminTrackingLearning.ts` |
| `GET` | `/escalations` | `backend/src/routes/adminTrackingLearning.ts` |
| `GET` | `/eta` | `backend/src/routes/adminTrackingLearning.ts` |
| `GET` | `/incidents` | `backend/src/routes/adminTrackingLearning.ts` |
| `GET` | `/killswitch` | `backend/src/routes/adminTrackingLearning.ts` |
| `GET` | `${OPS_ROLE_KEY_PREFIX}${userId}` | `backend/src/routes/adminTrackingOncall.ts` |
| `POST` | `/incidents/:id/notes` | `backend/src/routes/adminTrackingOncall.ts` |
| `GET` | `/incidents/:id/timeline` | `backend/src/routes/adminTrackingOncall.ts` |
| `GET` | `/policies` | `backend/src/routes/adminTrackingOncall.ts` |
| `POST` | `/policies` | `backend/src/routes/adminTrackingOncall.ts` |
| `GET` | `/schedules` | `backend/src/routes/adminTrackingOncall.ts` |
| `POST` | `/schedules` | `backend/src/routes/adminTrackingOncall.ts` |
| `GET` | `/` | `backend/src/routes/cart.ts` |
| `POST` | `/` | `backend/src/routes/cart.ts` |
| `PUT` | `/` | `backend/src/routes/cart.ts` |
| `DELETE` | `/:productId` | `backend/src/routes/cart.ts` |
| `POST` | `/add` | `backend/src/routes/cart.ts` |
| `DELETE` | `/clear` | `backend/src/routes/cart.ts` |
| `DELETE` | `/remove` | `backend/src/routes/cart.ts` |
| `GET` | `/test` | `backend/src/routes/cart.ts` |
| `PUT` | `/update` | `backend/src/routes/cart.ts` |
| `GET` | `/` | `backend/src/routes/coupons.ts` |
| `GET` | `/smart` | `backend/src/routes/coupons.ts` |
| `POST` | `/validate` | `backend/src/routes/coupons.ts` |
| `GET` | `/db-test` | `backend/src/routes/debugDbTest.ts` |
| `GET` | `/debug-user/:userId` | `backend/src/routes/debugDbTest.ts` |
| `POST` | `/auth/login` | `backend/src/routes/deliveryAuth.ts` |
| `GET` | `/auth/profile` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/auth/signup` | `backend/src/routes/deliveryAuth.ts` |
| `GET` | `/earnings` | `backend/src/routes/deliveryAuth.ts` |
| `GET` | `/info` | `backend/src/routes/deliveryAuth.ts` |
| `GET` | `/kyc/status` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/kyc/submit` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/kyc/upload` | `backend/src/routes/deliveryAuth.ts` |
| `PUT` | `/location` | `backend/src/routes/deliveryAuth.ts` |
| `GET` | `/messages` | `backend/src/routes/deliveryAuth.ts` |
| `GET` | `/orders` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/orders/:orderId/accept` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/orders/:orderId/arrived` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/orders/:orderId/attempt` | `backend/src/routes/deliveryAuth.ts` |
| `GET` | `/orders/:orderId/cod-collection` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/orders/:orderId/cod-collection` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/orders/:orderId/complete` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/orders/:orderId/deliver` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/orders/:orderId/fail` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/orders/:orderId/pickup` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/orders/:orderId/reject` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/orders/:orderId/resend-otp` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/orders/:orderId/start-delivery` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/orders/:orderId/verify-otp` | `backend/src/routes/deliveryAuth.ts` |
| `GET` | `/profile` | `backend/src/routes/deliveryAuth.ts` |
| `PUT` | `/profile` | `backend/src/routes/deliveryAuth.ts` |
| `GET` | `/referral` | `backend/src/routes/deliveryAuth.ts` |
| `GET` | `/routes/current` | `backend/src/routes/deliveryAuth.ts` |
| `GET` | `/selfie-url` | `backend/src/routes/deliveryAuth.ts` |
| `PUT` | `/status` | `backend/src/routes/deliveryAuth.ts` |
| `PUT` | `/update-selfie` | `backend/src/routes/deliveryAuth.ts` |
| `POST` | `/calculate-fee` | `backend/src/routes/deliveryFee.ts` |
| `GET` | `/` | `backend/src/routes/deliveryPersonnel.ts` |
| `POST` | `/` | `backend/src/routes/deliveryPersonnel.ts` |
| `DELETE` | `/:id` | `backend/src/routes/deliveryPersonnel.ts` |
| `PUT` | `/:id` | `backend/src/routes/deliveryPersonnel.ts` |
| `PUT` | `/:id/location` | `backend/src/routes/deliveryPersonnel.ts` |
| `DELETE` | `/:id/route` | `backend/src/routes/deliveryPersonnel.ts` |
| `GET` | `/:id/route` | `backend/src/routes/deliveryPersonnel.ts` |
| `GET` | `/calculate` | `backend/src/routes/enhancedDeliveryFeeRoutes.ts` |
| `POST` | `/calculate-for-address` | `backend/src/routes/enhancedDeliveryFeeRoutes.ts` |
| `POST` | `/clear-cache` | `backend/src/routes/enhancedDeliveryFeeRoutes.ts` |
| `GET` | `/config` | `backend/src/routes/enhancedDeliveryFeeRoutes.ts` |
| `POST` | `/estimate` | `backend/src/routes/enhancedDeliveryFeeRoutes.ts` |
| `GET` | `/config` | `backend/src/routes/experimentPublicRoutes.ts` |
| `GET` | `/` | `backend/src/routes/experimentRoutes.ts` |
| `POST` | `/` | `backend/src/routes/experimentRoutes.ts` |
| `GET` | `/:name/results` | `backend/src/routes/experimentRoutes.ts` |
| `PATCH` | `/:name/rollout` | `backend/src/routes/experimentRoutes.ts` |
| `POST` | `/:name/stop` | `backend/src/routes/experimentRoutes.ts` |
| `PUT` | `/admin/feature-flags` | `backend/src/routes/featureFlagsApi.ts` |
| `GET` | `/config/feature-flags` | `backend/src/routes/featureFlagsApi.ts` |
| `GET` | `/gateway-performance` | `backend/src/routes/internalFinanceReports.ts` |
| `GET` | `/gateway-performance.csv` | `backend/src/routes/internalFinanceReports.ts` |
| `GET` | `/health` | `backend/src/routes/internalFinanceReports.ts` |
| `GET` | `/net-revenue` | `backend/src/routes/internalFinanceReports.ts` |
| `GET` | `/net-revenue.csv` | `backend/src/routes/internalFinanceReports.ts` |
| `GET` | `/refund-ledger` | `backend/src/routes/internalFinanceReports.ts` |
| `GET` | `/refund-ledger.csv` | `backend/src/routes/internalFinanceReports.ts` |
| `GET` | `/revenue-ledger` | `backend/src/routes/internalFinanceReports.ts` |
| `GET` | `/revenue-ledger.csv` | `backend/src/routes/internalFinanceReports.ts` |
| `GET` | `/notification-health` | `backend/src/routes/internalNotificationHealth.ts` |
| `GET` | `/notification-health/history` | `backend/src/routes/internalNotificationHealth.ts` |
| `GET` | `/notification-readiness` | `backend/src/routes/internalNotificationHealth.ts` |
| `GET` | `/payment-health` | `backend/src/routes/internalPaymentHealth.ts` |
| `GET` | `/payment-readiness` | `backend/src/routes/internalPaymentHealth.ts` |
| `POST` | `/recovery-execute/:paymentIntentId` | `backend/src/routes/internalPaymentRecoveryExecute.ts` |
| `GET` | `/recovery-suggestion` | `backend/src/routes/internalPaymentRecoverySuggestion.ts` |
| `GET` | `/reconciliation` | `backend/src/routes/internalPaymentsReconciliation.ts` |
| `GET` | `/reconciliation.csv` | `backend/src/routes/internalPaymentsReconciliation.ts` |
| `POST` | `/recovery/:paymentIntentId/action` | `backend/src/routes/internalPaymentsRecovery.ts` |
| `POST` | `/refunds` | `backend/src/routes/internalRefunds.ts` |
| `GET` | `/refunds/:orderId` | `backend/src/routes/internalRefunds.ts` |
| `POST` | `/refunds/execute` | `backend/src/routes/internalRefunds.ts` |
| `POST` | `/location` | `backend/src/routes/internalTracking.ts` |
| `GET` | `/current` | `backend/src/routes/locationRoutes.ts` |
| `GET` | `/reverse-geocode` | `backend/src/routes/locationRoutes.ts` |
| `GET` | `/metrics` | `backend/src/routes/metricsApi.ts` |
| `GET` | `/dashboard` | `backend/src/routes/metricsRoutes.ts` |
| `GET` | `/voice` | `backend/src/routes/metricsRoutes.ts` |
| `GET` | `/voice/breakdown` | `backend/src/routes/metricsRoutes.ts` |
| `GET` | `/voice/effectiveness` | `backend/src/routes/metricsRoutes.ts` |
| `GET` | `/voice/failures` | `backend/src/routes/metricsRoutes.ts` |
| `GET` | `/voice/performance` | `backend/src/routes/metricsRoutes.ts` |
| `GET` | `/:orderId/tracking` | `backend/src/routes/orderTracking.ts` |
| `GET` | `/` | `backend/src/routes/orders.ts` |
| `POST` | `/` | `backend/src/routes/orders.ts` |
| `GET` | `/:id` | `backend/src/routes/orders.ts` |
| `PUT` | `/:id/cancel` | `backend/src/routes/orders.ts` |
| `GET` | `/:id/tracking` | `backend/src/routes/orders.ts` |
| `DELETE` | `/:orderId/assign` | `backend/src/routes/orders.ts` |
| `POST` | `/:orderId/assign` | `backend/src/routes/orders.ts` |
| `GET` | `/:orderId/optimal-delivery-boy` | `backend/src/routes/orders.ts` |
| `POST` | `/:orderId/payment-callback` | `backend/src/routes/orders.ts` |
| `POST` | `/:orderId/payment-intent` | `backend/src/routes/orders.ts` |
| `GET` | `/:orderId/payment-status` | `backend/src/routes/orders.ts` |
| `PUT` | `/:orderId/payment-status` | `backend/src/routes/orders.ts` |
| `POST` | `/cod` | `backend/src/routes/orders.ts` |
| `POST` | `/create` | `backend/src/routes/orders.ts` |
| `POST` | `/personalized` | `backend/src/routes/personalizedSearchRoutes.ts` |
| `GET` | `/check/:pincode` | `backend/src/routes/pincodeRoutes.ts` |
| `GET` | `/ranges` | `backend/src/routes/pincodeRoutes.ts` |
| `POST` | `/validate` | `backend/src/routes/pincodeRoutes.ts` |
| `POST` | `/validate-bulk` | `backend/src/routes/pincodeRoutes.ts` |
| `POST` | `/auto-retry` | `backend/src/routes/queueAdmin.ts` |
| `GET` | `/failed/:queueName` | `backend/src/routes/queueAdmin.ts` |
| `POST` | `/retry/:queueName/:jobId` | `backend/src/routes/queueAdmin.ts` |
| `GET` | `/queues` | `backend/src/routes/queueMetrics.ts` |
| `GET` | `/queues/:queueName` | `backend/src/routes/queueMetrics.ts` |
| `GET` | `/queues/prometheus` | `backend/src/routes/queueMetrics.ts` |
| `GET` | `/` | `backend/src/routes/reviews.ts` |
| `POST` | `/` | `backend/src/routes/reviews.ts` |
| `DELETE` | `/:reviewId` | `backend/src/routes/reviews.ts` |
| `GET` | `/:reviewId` | `backend/src/routes/reviews.ts` |
| `PUT` | `/:reviewId` | `backend/src/routes/reviews.ts` |
| `GET` | `/stats` | `backend/src/routes/reviews.ts` |
| `POST` | `/hybrid` | `backend/src/routes/semanticSearchRoutes.ts` |
| `POST` | `/semantic` | `backend/src/routes/semanticSearchRoutes.ts` |
| `POST` | `/requests` | `backend/src/routes/support.ts` |
| `POST` | `/verify` | `backend/src/routes/upi.ts` |
| `POST` | `/correct` | `backend/src/routes/voiceCorrectionRoutes.ts` |
| `POST` | `/log-search` | `backend/src/routes/voiceMetricsLog.ts` |
| `POST` | `/click` | `backend/src/routes/voiceRoutes.ts` |
| `GET` | `/correction` | `backend/src/routes/voiceRoutes.ts` |
| `POST` | `/correction` | `backend/src/routes/voiceRoutes.ts` |
| `GET` | `/popular` | `backend/src/routes/voiceRoutes.ts` |
| `POST` | `/sync` | `backend/src/routes/voiceRoutes.ts` |

## 9. Database Architecture

MongoDB is accessed with Mongoose. The model inventory in `backend/src/models` includes 46 non-test `.ts` schema files (47 `.ts` files including the tests directory entry counted in the earlier broad count). Major named collections include `User`, `UserSession`, `PendingUser`, `Otp`, `Product`, `ProductVersion`, `Cart`, `Order`, `Payment`, `Coupon`, `Pincode`, `DeliveryBoy`, `Route`, `InventoryReservation`, `InventoryAdjustment`, `Notification`, `DeviceToken`, `Review`, `InvoiceCounter`, `OutboxEvent`, and event/analytics/finance/support/voice models. Exact schema fields, indexes and relations vary by model; do not rely on this name index as a schema contract.

`docker-compose.yml` runs MongoDB 7 as a single-node `rs0` replica set and a one-shot initializer. Local development backend URI is overridden to the Compose service `mongodb`, database name defaults to `cps-store`, and Redis points to `redis:6379`. Compose volumes persist database and Redis data. `backend/src/config/database.ts` and `utils/database.ts` are configuration/connection entry points. Migration and seed scripts live primarily under `backend/src/scripts` and `backend/scripts`; verify each script before running because several mutate/delete data.

| Data group | Representative models |
|---|---|
| Identity/session | User, PendingUser, PendingDeletion, Otp, UserSession, UserDeviceToken, DeviceToken |
| Catalog/search | Product, ProductVersion, ProductClick, UserPreference, UserCategoryPreference |
| Commerce | Cart, Order, Payment, Coupon, InventoryReservation, InventoryAdjustment, WalletTransaction |
| Fulfillment | DeliveryBoy, DeliveryAttempt, DeliveryEarning, Route, CodCollection, RiderWallet, SettlementHistory |
| Messaging/platform | Notification, NotificationAudit, NotificationHealthSnapshot, BulkNotificationJob, PushReceipt, PushRetry, OutboxEvent, ProcessedEvent, DeliverySocketEvent |
| Other | AuditLog, Pincode, Review, SupportRequest, TemporaryUpload, VideoRegistry, VoiceCorrection, VoiceMetrics, Experiment, InvoiceCounter, LowStockNotification |

### Model source inventory

- `backend/src/models/AuditLog.ts`
- `backend/src/models/BulkNotificationJob.ts`
- `backend/src/models/Cart.ts`
- `backend/src/models/CodCollection.ts`
- `backend/src/models/Coupon.ts`
- `backend/src/models/DeliveryAttempt.ts`
- `backend/src/models/DeliveryBoy.ts`
- `backend/src/models/DeliveryEarning.ts`
- `backend/src/models/DeliverySocketEvent.ts`
- `backend/src/models/DeviceToken.ts`
- `backend/src/models/Experiment.ts`
- `backend/src/models/InventoryAdjustment.ts`
- `backend/src/models/InventoryReservation.ts`
- `backend/src/models/InvoiceCounter.ts`
- `backend/src/models/LowStockNotification.ts`
- `backend/src/models/Notification.ts`
- `backend/src/models/NotificationAudit.ts`
- `backend/src/models/NotificationHealthSnapshot.ts`
- `backend/src/models/Order.ts`
- `backend/src/models/OrderEvent.ts`
- `backend/src/models/Otp.ts`
- `backend/src/models/OutboxEvent.ts`
- `backend/src/models/Payment.ts`
- `backend/src/models/PendingDeletion.ts`
- `backend/src/models/PendingUser.ts`
- `backend/src/models/Pincode.ts`
- `backend/src/models/ProcessedEvent.ts`
- `backend/src/models/Product.ts`
- `backend/src/models/ProductClick.ts`
- `backend/src/models/ProductVersion.ts`
- `backend/src/models/PushReceipt.ts`
- `backend/src/models/PushRetry.ts`
- `backend/src/models/Review.ts`
- `backend/src/models/RiderWallet.ts`
- `backend/src/models/Route.ts`
- `backend/src/models/SettlementHistory.ts`
- `backend/src/models/SupportRequest.ts`
- `backend/src/models/TemporaryUpload.ts`
- `backend/src/models/User.ts`
- `backend/src/models/UserCategoryPreference.ts`
- `backend/src/models/UserDeviceToken.ts`
- `backend/src/models/UserPreference.ts`
- `backend/src/models/UserSession.ts`
- `backend/src/models/VideoRegistry.ts`
- `backend/src/models/VoiceCorrection.ts`
- `backend/src/models/VoiceMetrics.ts`
- `backend/src/models/WalletTransaction.ts`

## 10. Module-by-Module Documentation

### Identity and auth

Signup/login, OTP, OAuth/mobile verification, profile/session/address/account paths. Main code: `backend/src/domains/identity`, `backend/src/domains/security`, `backend/src/models/User.ts`, `UserSession.ts`, `Otp.ts`; clients: web auth pages/state, mobile `screens/auth`, auth hooks/store. JWT secrets are required by backend startup validation. Exact route-level policies must be verified in each router/middleware.

### Catalog and product

Product/category reads and admin CRUD; media and search integrations. Backend: `domains/catalog`, `domains/products`, `models/Product.ts`, legacy `routes/products`-adjacent modules; clients: web product pages/components and mobile `screens/products`. Catalog predicates and product publication rules are in the model/routes/services and may vary.

### Cart and checkout

Web/mobile cart state and API operations, checkout address/payment selection. Backend cart domain plus legacy cart routes/services; mobile `screens/cart`, `screens/checkout`; web `CartPage`, `CheckoutPage`, API slice. Validate cart totals and inventory on server paths; exact transaction semantics require reading order/payment services.

### Orders and inventory

Order lifecycle, status/events, reservation/adjustments. Backend `domains/orders`, order routes, `Order`, `OrderEvent`, `InventoryReservation`, `InventoryAdjustment`; clients order list/detail/success/tracking screens and admin order pages.

### Payments and refunds

Razorpay and UPI configuration, payment intents/status/webhooks, legacy finance payment routes and internal reconciliation/recovery/refund routes coexist. Payment authority/transition CI guard scripts are in `backend/scripts/ci`. Dual route architecture is a concrete maintenance risk; use canonical payment-status/finalizer rules enforced by guards.

### Delivery and routing

Delivery onboarding/auth, assignment, execution, route planning, location, earnings and COD paths. Backend delivery/operations/routes/tracking modules plus `DeliveryBoy`, `Route`, earnings/wallet models; web delivery and admin route pages; mobile delivery navigator/screens/hooks. Mobile location tracking is conditional on online availability in navigator.

### Serviceability and fee

Pincode and location routes, warehouse configuration, legacy `/delivery-fee` and enhanced `/delivery-fee-v2`. Shared pincode utilities are in packages/shared-utils. Web/mobile forms consume availability and fees.

### Notifications and communication

Notification APIs, bulk jobs, device token/push receipt/retry models, mobile Expo push setup, email/SMS integrations. Push delivery depends on native setup and external credentials; repository reports flag incomplete/stub areas, which need runtime/provider validation.

### Search and recommendations

Database/Algolia suggestions and Qdrant/embedding semantic search plus personalized search modules. Queue-enabled conditional route mounts affect availability. Embedding service also exists in `services/embedding-service`.

### Media/uploads/video

Upload routes, media domain/Cloudinary provider, temp upload and video registry models, frontend media components. Credentials are read from environment; no values documented here.

### Admin and operations

Admin dashboard across customer/product/order/user/finance/route/payment/support/settings; mobile has admin navigator/screens. Backend admin, adminOps and internal monitoring/recovery route groups. Authorization is middleware/route-specific.

### Reviews/support/referrals

Product reviews are mounted under `/products/:productId/reviews`; support route/pages, message center and referral/refer-and-earn are also present. Some UI routes map to coming-soon components; presence does not establish end-to-end completion.

### Internationalization

Shared `packages/i18n`, mobile i18next setup and web language context; build scripts include translation checks.

### QA/monitoring

Backend Jest suites/scripts, frontend Vitest/Playwright, root QA workflow engine, screenshots/reports, Sentry setup and metrics/health endpoints. Existing reports are historical results rather than proof of current passing tests.

## 11. File-by-File Documentation and Module References

The inventory in §40 is exhaustive for non-generated files found by the filesystem walk at generation time. Functional description is grouped by directory/module above rather than inventing a unique responsibility for every file based only on its name. The following entry points are specifically inspected:

- `package.json` — Workspace boundaries, top-level scripts and shared dependencies.
- `backend/package.json` — Backend scripts, dependencies, CI and test commands.
- `backend/src/index.ts` — Runtime bootstrap, environment validation and server listen.
- `backend/src/createApp.ts` — Express middleware, health/OpenAPI setup, route mounting and error handlers.
- `backend/src/config/database.ts` — Database configuration connection code; inspect for current connection lifecycle.
- `backend/src/models/Product.ts` — Product Mongoose schema, product validation and fields.
- `frontend/src/main.tsx` — Web entry and telemetry/service-worker setup.
- `frontend/src/App.tsx` — Web provider composition, lazy page imports and route tree.
- `frontend/src/store/api.ts` — RTK Query/axios base query and endpoint registry.
- `frontend/src/config/runtime.ts` — API origin selection.
- `frontend/vite.config.ts` — Vite dev server/proxies/build config.
- `apps/customer-app/index.ts` — Expo root component registration and background task import.
- `apps/customer-app/App.tsx` — Mobile root providers, bootstrapping, connectivity, sockets, notifications.
- `apps/customer-app/src/navigation/RootNavigator.tsx` — Role/auth state root navigation and customer stack/tabs.
- `apps/customer-app/src/navigation/AdminNavigator.tsx` — Admin stack registration.
- `apps/customer-app/src/navigation/DeliveryNavigator.tsx` — Delivery stack and online location lifecycle.
- `docker-compose.yml` — MongoDB replica set, Redis, backend and frontend local services.
- `frontend/Dockerfile.dev` — Monorepo workspace install and Vite web dev container.
- `backend/Dockerfile.dev` — Backend development image.
- `apps/customer-app/app.json` — Expo targets, native package IDs, permissions and plugins.
- `apps/customer-app/eas.json` — EAS development/preview/production profiles.

## 12. Business Logic and End-to-End Workflows

### Customer catalog and purchase (verified at a structural level)

```mermaid
sequenceDiagram
  actor C as Customer
  participant UI as Web/Mobile UI
  participant API as Express API
  participant S as Domain service/controller
  participant DB as MongoDB
  C->>UI: Browse catalog / add to cart
  UI->>API: Product/cart request
  API->>S: Route middleware and controller
  S->>DB: Read/write product/cart/order data
  DB-->>S: Result
  S-->>UI: JSON response
  UI->>API: Checkout/payment initiation
  API->>DB: Order/payment/inventory updates (exact order depends on payment path)
```

The exact production purchase ordering differs between COD, UPI and Razorpay and the overlapping legacy/new payment paths. The codebase contains reservation, idempotency, webhook, finalization and payment transition safeguards; the authoritative order/payment orchestration must be traced in the matching service before making changes. This document does not assert a single universal transaction sequence.

### Authentication (structural)

Web and mobile initialize auth state and call auth/user APIs; backend auth is mounted at `/api/auth` when enabled, with separate OTP/mobile verification and delivery auth routes. Backend startup requires MongoDB URI plus JWT and refresh secret values of minimum length (per `index.ts`). Token storage differs by client and should be reviewed in the respective auth slices/hooks before changing security-sensitive behavior.

### Delivery tracking (structural)

Admin route planning/assignment and delivery app route/dashboard/location screens connect through delivery/location/tracking APIs and Socket.IO. The mobile delivery navigator calls `useDashboardData` and enables `useDeliveryLocation(isOnline, true)`. Exact event names, retry/foreground/background behavior and location retention are beyond the inspected paths; see tracking and delivery tests/source inventories.

## 13. Database Schema Documentation

See §9 for the model list and functional groupings. All identified models are Mongoose schemas in backend source. Detailed field-level schemas must be read from individual model source files; §40 lists those paths. Avoid treating generated audit descriptions as schema authority. Product schema evidence confirms required name, description, category, numeric price/stock/weight, images and tags, plus optional localized content, pricing, status, video and embedding fields.

## 14. Website Page and Component Documentation

The filesystem inventory contains 69 `.tsx` page files under `frontend/src/pages`; many nested feature-specific pages live under `frontend/src/admin` and `frontend/src/components`. Route registration is enumerated in §6; exact per-page child components/API arguments are in source and not all inspected in this pass. Shared page-level concerns include layout, auth gate, cart/auth initializers, contexts, Redux, lazy imports and global error boundary.

## 15. Android Screen Documentation

The mobile screen source tree contains 70 `.tsx` files outside test subdirectories (including support/debug/dashboard screens). Customer/admin/delivery navigator relationships are verified in §7. Detailed screen-specific API and state dependencies are not claimed for every screen; use §40 paths as direct entry points.

## 16. Authentication and Authorization

- JWT-based auth is evidenced by backend dependencies, environment validation and auth/socket code.
- Role branches include `admin`, `delivery`, and customer/default in `RootNavigator.tsx` and web role-protected route trees.
- Route-level authorization uses backend middleware; verify each route because mount presence alone does not prove protection.
- OTP, Google OAuth/sign-in and mobile verification code are present; third-party operation needs external config.
- Do not place secrets in docs. Environment variable names are listed in §26 only.

## 17. External Integrations

| Integration | Evidence / use | Configuration names (names only) |
|---|---|---|
| Razorpay | Node and native mobile SDK dependencies; payment routes. | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `EXPO_PUBLIC_RAZORPAY_KEY_ID` |
| UPI | UPI routes and merchant VPA handling. | `MERCHANT_UPI_VPA`, `EXPO_PUBLIC_MERCHANT_UPI_VPA` |
| Cloudinary | Media/image services and upload domain. | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Google Maps | Geocoding/routing and native maps. | `GOOGLE_MAPS_API_KEY`, `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` |
| Algolia | Search integration. | `ALGOLIA_APP_ID`, `ALGOLIA_ADMIN_API_KEY`, `ALGOLIA_INDEX_NAME` |
| Qdrant / embeddings | Semantic search; Qdrant JS and Python embedding service. | Qdrant/embedding service settings are environment-specific; inspect config modules. |
| SMS | Fast2SMS, Textlocal and Twilio references. | `FAST2SMS_*`, `TEXTLOCAL_*`, `TWILIO_*` |
| Email | Resend and Gmail fallback references. | `RESEND_API_KEY`, `GMAIL_USER`, `GMAIL_APP_PASSWORD` |
| Firebase / Expo push | React Native Firebase and Expo notifications. | Native Firebase files/config, notification setup and runtime token state. |
| Sentry | Backend/web/mobile error reporting. | `SENTRY_DSN`, `EXPO_PUBLIC_SENTRY_DSN` |

The presence of an SDK/provider configuration does not verify that production credentials are valid or that external service calls succeed.

## 18. State Management

- Web: Redux Toolkit store, RTK Query API cache, auth/cart slices, React contexts for language/OTP/currency and component-local state.
- Mobile: Redux Toolkit and redux-persist are dependencies; store/slices are under `apps/customer-app/src/store`; sockets and offline queue/service utilities are present.
- Backend: MongoDB is persistent source; Redis supports queues/cache and some coordination; Socket.IO provides realtime transport.

## 19. Error Handling and Observability

Backend app applies request ID/observability, security headers, input sanitation, rate limiting, Sentry integration and a final Express error handler. Health paths include `/health` and `/api/health`; OpenAPI JSON is exposed at `/openapi.json`. Web uses a global error boundary and loading/error states. Mobile wraps the navigation tree in an error boundary and displays connectivity/offline/backend banners. Sentry setup is conditional on DSN and environment. Exact failure coverage varies by feature.

## 20. Security

- Backend startup validates secret presence/length and selected production invoice/GST settings; see `backend/src/index.ts` (never copy actual values into documentation).
- Express middleware includes Helmet/security headers, CORS, rate limiting, sanitation, request IDs and error handling.
- Web/mobile clients attach auth tokens through dedicated API clients; mobile secure storage and persistence utilities exist.
- Payment/webhook safety checks run as backend build/CI preconditions through scripts in `backend/scripts/ci`.
- Dev-only debug routes are conditionally mounted outside production, but debug/dev surfaces should still be disabled in shared environments.
- Potential review area: multiple payment route implementations coexist; enforce canonical finalization/status transitions.
- This is a source-level observation only, not a formal security audit.

## 21. Testing

| Area | Framework / commands | Location |
|---|---|---|
| Backend | Jest; unit/integration/security/abuse/chaos/property/contracts; API Newman; k6 load; scripts for Schemathesis/ZAP | `backend/tests`, `backend/test`, `backend/src/**/__tests__`; backend package scripts. |
| Web | Vitest logic/unit; Playwright E2E/crawl/visual flows | `frontend/src/test`, `frontend/tests`; frontend package scripts. |
| Mobile | Jest + jest-expo, Testing Library, fast-check and direct lifecycle scripts | `apps/customer-app/src/**/__tests__`, app tests/scripts. |
| QA runner | Node Playwright/AI workflow engine | `qa/` with reports/results/screenshots. |

Tests were not run during this documentation task. Historical test reports are not proof that current code passes. Root commands include `npm test`, build, lint, QA tasks; consult package manifests for exact commands and CI behavior.

## 22. Deployment and Infrastructure

- Local Compose stack: MongoDB 7 replica-set single node, mongo-init, Redis 7, backend development container, web Vite development container.
- Local browser URLs from current Compose config: web `http://localhost:5173`, backend `http://localhost:5002`; MongoDB 27017, Redis 6379 are exposed for development.
- Backend uses `backend/Dockerfile` for production-style container and `Dockerfile.dev` for hot reload. Frontend has production and development Dockerfiles plus Nginx config. Root Nginx config exists for deployment/proxying.
- Railway config files and Compose variants exist; mobile has EAS profiles with development, preview, production. The production mobile API URL and build variables are configuration evidence, not a validation that deployed endpoints are live.
- CI workflows are under `.github/workflows`. Deployment files include `docker-compose.prod.yml`, `.railway.yml`, and service-specific Railway configs.

## 23. Environment Configuration

Environment values are deliberately omitted. `backend/.env` exists locally and must remain private. The following names were discovered in backend environment references/configuration; values are not included:

`ACCESS_TOKEN_EXPIRY`, `ALGOLIA_ADMIN_API_KEY`, `ALGOLIA_APP_ID`, `ALGOLIA_INDEX_NAME`, `BULL_BOARD_ADMIN_SECRET`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_CLOUD_NAME`, `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FAST2SMS_API_KEY`, `FAST2SMS_ROUTE`, `FAST2SMS_SENDER_ID`, `FRONTEND_URL`, `GMAIL_APP_PASSWORD`, `GMAIL_USER`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_MAPS_API_KEY`, `JWT_REFRESH_SECRET`, `JWT_SECRET`, `MERCHANT_UPI_VPA`, `MOCK_OTP`, `MONGODB_URI`, `NODE_ENV`, `NOTIFICATION_ORCHESTRATOR_ENABLED`, `PORT`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `REFRESH_TOKEN_EXPIRY`, `RESEND_API_KEY`, `SEARCH_DEFAULT_LIMIT`, `SEARCH_MAX_SUGGESTIONS`, `SEARCH_USE_ALGOLIA`, `TEXTLOCAL_ACCOUNT_SID`, `TEXTLOCAL_SENDER_ID`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, `WAREHOUSE_LAT`, `WAREHOUSE_LNG`, `WAREHOUSE_PINCODE`.

Mobile variables include `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`, `EXPO_PUBLIC_MERCHANT_NAME`, `EXPO_PUBLIC_MERCHANT_UPI_VPA`, `EXPO_PUBLIC_RAZORPAY_KEY_ID`, and `EXPO_PUBLIC_SENTRY_DSN`. Frontend variables include `VITE_API_URL`, `VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_MAPS_API_KEY`, `VITE_RAZORPAY_KEY_ID`, `VITE_SENTRY_DSN`, and `VITE_CDN_URL`. Check the relevant `.env.example`, runtime config and EAS profile before provisioning.

## 24. Project Dependencies

`package.json` files are authoritative for declared dependencies. The workspace uses React 19 and Expo/RN in root/mobile, and has an existing package-lock at root. The frontend package has no local lockfile in the observed checkout; its Docker dev build was adjusted earlier in this session to install through root workspace lock resolution and `--legacy-peer-deps`. Do not infer that all transitive dependencies are compatible solely from manifest declarations.

## 25. Implementation Status and Known Limitations

Confirmed from source/configuration: full web/mobile/API structures exist; domain folders and route mounts cover commerce, identity, payment, delivery, search, media and operations; database schemas and large test suites exist; local Docker stack has a web+API+MongoDB+Redis configuration. Current browser smoke checks from the preceding work showed the local API returning six local demonstration catalog records and the web home rendering them.

Not established here: all features working end-to-end; payment provider readiness; production push delivery; complete test pass status; all routes’ auth policy; database migration safety; screen behavior for every native screen; all feature flags; operational launch readiness. The repo contains several historical reports describing partial modules, duplicate payment/delivery-fee paths, stubs and discrepancies; treat reports as dated evidence and recheck implementation.

Potential technical debt observed: monolithic legacy route/service trees alongside domain modules; more than one payment path; duplicate delivery fee versions; many historical `FINAL`/`COMPLETE` reports; generated output checked into or present alongside source; broad screen/page/test surface; root Android project and Expo app Android folder both present. These are review observations, not asserted defects without deeper tracing.

## 26. Important Architectural Decisions / Invariants

- `ARCHITECTURE_OVERVIEW.md` describes intended domain dependency boundaries: controllers delegate to services, services to repositories, media owns image behavior, and cross-domain repositories should not be imported.
- Backend payment CI scripts check canonical status/finalizer authority, paid writes, reserved stock underflow, payment-intent transitions, webhook safety, VPA logging and UPI verification safety. They encode important invariants.
- Mongo runs as a replica set locally to allow transaction-capable behavior.
- Web dev uses a same-origin Vite proxy in Compose so browser requests use `/api` and `/socket.io`; backend DNS name remains internal to Compose.

## 27. Developer Setup Instructions

1. Install Node/npm versions compatible with repository manifests (current mobile dependencies specify a modern Node 20+ ecosystem; check package engine constraints).
2. Install workspace dependencies from repository root with `npm install` (or repository-approved lockfile workflow).
3. Configure private environment values without committing `.env` files. Ensure JWT secrets, Mongo URI, and provider credentials satisfy backend startup validation.
4. Start local web/API/database/cache with `docker compose up --build -d` from repository root. This stack binds 5173/5002/27017/6379.
5. For native app, configure `EXPO_PUBLIC_API_URL` to a host-reachable API address. Device/emulator networking must use the host bridge address rather than the container service name or device localhost.

The mobile app requires an Android emulator/device or iOS simulator for native UI. Expo web is not currently enabled in `app.json`; a failed `expo start --web` should not be interpreted as a mobile build failure.

## 28. How to Run the Website

- Docker: `docker compose up --build -d`; open `http://localhost:5173`.
- Host dev server: root `npm run dev:frontend` or `cd frontend && npm run dev`; inspect `frontend/vite.config.ts` for default port/proxy target. In Docker the app is explicitly set to 5173.

## 29. How to Run the Backend

- Docker: Compose starts it on 5002 and connects to Compose Mongo/Redis services.
- Host: configure `backend/.env`, then `cd backend && npm run dev`; startup requires a Mongo URI and validated JWT secrets. `npm start` runs compiled `dist/index.js` after build.

## 30. How to Run the Android Application

- Start the API and set mobile API URL reachable from the device/emulator.
- From root: `npm run dev:mobile`, or `cd apps/customer-app && npx expo start`; use `npm run android` / root `npm run dev:android` for native Android run.
- EAS build profiles are in `apps/customer-app/eas.json`; production builds target Android App Bundle and internal profiles APK.
- In this inspected desktop environment `xcrun simctl` was unavailable, and Expo config excludes web platform. The mobile UI was therefore not opened in a simulator/browser during this pass.

## 31. How to Run Tests

- Backend unit: `cd backend && npm run test:unit`; broader configured suites are exposed by `test:all`/`test:ci` and individual scripts.
- Web unit: `cd frontend && npm run test:run`; E2E: `npm run test:e2e` (Playwright/browser prerequisites apply).
- Mobile: `cd apps/customer-app && npm test`; custom test scripts are documented in that package manifest.
- Root includes aggregate `npm test`, builds, lint and custom `npm run qa:*` commands. No test suite was run for this documentation task.

## 32. Complete Module Dependency Map

```mermaid
flowchart TD
  Auth[Identity/security] --> User[(User/session/OTP models)]
  Catalog[Catalog/products] --> Product[(Product models)]
  Catalog --> Media[Media service]
  Catalog --> Search[Search / Algolia / Qdrant]
  Cart[Cart] --> Catalog
  Checkout[Checkout/orders] --> Cart
  Checkout --> Payment[Payments / UPI / Razorpay]
  Checkout --> Inventory[Inventory reservations]
  Orders[Order lifecycle] --> Delivery[Delivery assignment/execution]
  Delivery --> Tracking[Location / Socket.IO]
  Delivery --> Finance[COD / earnings / settlement]
  Orders --> Notify[Notifications / outbox]
  Admin[Admin / Ops] --> Orders
  Admin --> Catalog
  Admin --> Payment
  Web[React web] --> API[Express API]
  Mobile[Expo app] --> API
  API --> Mongo[(MongoDB)]
  API --> Redis[(Redis / BullMQ)]
```

The chart is a code-structure map, not a guarantee that every edge is directly imported or that every workflow is active.

## 33. Important Files Every Developer Should Know

- `package.json`
- `ARCHITECTURE_OVERVIEW.md`
- `MASTER_PRD.md`
- `PROJECT_MODULES.md`
- `backend/src/index.ts`
- `backend/src/createApp.ts`
- `backend/src/domains/identity/routes/auth.ts`
- `backend/src/domains/catalog/routes/products.ts`
- `backend/src/routes/orders.ts`
- `backend/src/domains/payments/routes/paymentIntents.routes.ts`
- `backend/src/domains/payments/routes/webhooks.routes.ts`
- `backend/src/models/Order.ts`
- `backend/src/models/Product.ts`
- `frontend/src/main.tsx`
- `frontend/src/App.tsx`
- `frontend/src/store/api.ts`
- `apps/customer-app/index.ts`
- `apps/customer-app/App.tsx`
- `apps/customer-app/src/navigation/RootNavigator.tsx`
- `docker-compose.yml`
- `apps/customer-app/eas.json`

## 34. Future Development Considerations

- Pick one canonical payment orchestration and preserve the build-enforced transition/idempotency invariants.
- Reconcile legacy route/service files with domain ownership and intended dependency direction.
- Verify current route authorization and public/internal access boundaries with automated route inventory/tests.
- Separate generated output, historical reports and screenshots from source control/workspace navigation where feasible.
- Add a supported mobile preview path (device/emulator instructions or intentional web support) without assuming Expo web compatibility for native modules.
- Maintain documentation from source inventories/route metadata where possible; mark generated timestamps and validate runtime claims separately.

## 35. Documentation Coverage and Inspection Report

### Inventory snapshot

| Area | Files discovered | Source files (.ts/.tsx/.js/.jsx/.py) |
|---|---:|---:|
| `backend/src` | 605 | 584 |
| `frontend/src` | 254 | 247 |
| `apps/customer-app/src` | 325 | 314 |
| `packages` | 18 | 11 |
| Backend model files (`backend/src/models/*.ts`) | 47 | — |
| Web page TSX files (`frontend/src/pages`) | 69 | — |
| Mobile screen TSX files (excluding tests) | 70 | — |
| Static backend route declarations discovered | 327 | — |
| Non-generated files represented in inventory below | 2870 | — |

Counts reflect a filesystem inventory excluding the generated/third-party directories listed in §4 and bytecode/object/lock files. They are not Git-tracked file counts and may include ignored local evidence or user files in project folders. The inventory was produced at documentation generation time; files may change afterward.

### What was inspected in detail in this pass

- Root/workspace manifests and service manifests relevant to stack/setup.
- Backend app composition and mounted route families (`createApp.ts`), backend boot/environment checks (`index.ts`), and sampled model/schema/config files.
- Web bootstrap, router/page wiring, API runtime configuration, Vite proxy config, product query/error presentation, and Docker setup.
- Expo entry, root providers/boot behavior, root/admin/delivery navigation declarations and Expo/EAS config.
- Domain directory inventory, all model file names, web route declarations, mobile screen paths, and static backend Express route declarations.
- Architecture overview, module inventory and selected source-of-truth PRD statements as context; treated dated statuses as historical claims.

### Files inventoried but not individually analyzed line-by-line

At least 2870 non-generated files are included by exact path below. A substantial portion were inventoried by path and categorized but not read in full. This documentation therefore does NOT claim every relevant source file was individually understood, every endpoint contract was fully normalized, or every screen/module workflow was traced. The generated route declaration table is a static scan and may omit computed routes, effective mount middleware, request/response schema, and authorization details.

### Known incomplete understanding

- Per-endpoint request/response contracts, auth scopes and DB writes across all 327 static route declarations.
- Field-by-field schema documentation for every model and indexes/relations/migration effects.
- Per-file dependency graph across all client/backend code and package import cycles.
- Every page/component and all 70 mobile screens’ event/API/state behavior.
- Runtime external service integration status and production credentials/configuration validity.
- Current test outcomes, deployment correctness, security posture and production readiness.
- Relationship between root `android/` project and Expo-generated `apps/customer-app/android/` build artifacts.

### Secret scan policy

Documentation includes environment variable names only and never copies `.env` values, API keys, credentials, tokens, passwords, signing keys, or private certificates.

## 40. Complete Non-Generated File Inventory

Paths below were enumerated from the working folder. They are a discovery index, not a claim of detailed review. Generated, vendored, caches, build outputs, bytecode and dependency folders are intentionally excluded as explained in §4. Some binary assets are listed by path only.

<details><summary><code>LAUNCH_READINESS/</code> — 1 files</summary>

- `LAUNCH_READINESS/AUDIT_AND_PLAN_2026-08.md`

</details>

<details><summary><code>WORKFLOWS/</code> — 4 files</summary>

- `WORKFLOWS/00_INDEX.md`
- `WORKFLOWS/01_AUTH.md`
- `WORKFLOWS/02_DELIVERY_RIDER.md`
- `WORKFLOWS/03_SOCKET_AND_RECONNECT.md`

</details>

<details><summary><code>WORKFLOW_DISCOVERY/</code> — 6 files</summary>

- `WORKFLOW_DISCOVERY/BUG_P0_IDEMPOTENCY_KEY_FORMAT_MISMATCH.md`
- `WORKFLOW_DISCOVERY/BUG_P0_SERVICEABLE_PINCODES.md`
- `WORKFLOW_DISCOVERY/api-map.json`
- `WORKFLOW_DISCOVERY/entity-map.json`
- `WORKFLOW_DISCOVERY/route-map.json`
- `WORKFLOW_DISCOVERY/socket-map.json`

</details>

<details><summary><code>[root]/</code> — 276 files</summary>

- `ADMIN_DASHBOARD_AUDIT_COMPLETE.md`
- `ADMIN_DASHBOARD_FIX_COMPLETE.md`
- `ADMIN_PRODUCT_SYSTEM_COMPLETE.md`
- `ALL_BUGS.md`
- `API_COMPATIBILITY_VERIFICATION_REPORT.md`
- `API_URL_FIX_COMPLETE.md`
- `ARCHITECTURE_AUTHORITY.md`
- `ARCHITECTURE_OVERVIEW.md`
- `AUDIT_COMPLETE.md`
- `AUTO_FIX_PROMPT_FOR_FAILING_TESTS.md`
- `BACKEND_CORRECTION_INTEGRATED.md`
- `BACKEND_SYSTEM_AUDIT_REPORT.json`
- `BACKUP_RESTORE_RUNBOOK.md`
- `CART_ERROR_FIX.md`
- `CART_FUNCTIONALITY_GUIDE.md`
- `CATEGORY_AUDIT_FIXES_APPLIED.md`
- `CATEGORY_CLEANUP_COMPLETE.md`
- `CATEGORY_CLEANUP_GUIDE.md`
- `CATEGORY_CLEANUP_MASTER_PROMPT.md`
- `CATEGORY_CLEANUP_QUICK_START.md`
- `CATEGORY_MIGRATION_GUIDE.md`
- `CATEGORY_STANDARDIZATION_COMPLETE.md`
- `CATEGORY_SYSTEM_AND_CLEANUP_FINAL.md`
- `CATEGORY_SYSTEM_DEPLOYMENT_CHECKLIST.md`
- `CATEGORY_SYSTEM_ELITE_UPGRADES.md`
- `CATEGORY_SYSTEM_FINAL_SUMMARY.md`
- `CATEGORY_SYSTEM_PRODUCTION_SIGNOFF.md`
- `CODE_REUSE_REPORT.md`
- `COMMIT_SUMMARY.md`
- `CONSOLE_CLEANUP.md`
- `CRASH_FIX_SUMMARY.md`
- `CRITICAL_SECURITY_AUDIT_2026.md`
- `CRITICAL_SECURITY_GAPS.md`
- `CURRENT_STATUS.md`
- `DEAD_CODE.md`
- `DEBUG_503_INSTRUCTIONS.md`
- `DEBUG_CRASH_GUIDE.md`
- `DELETE_ALL_PRODUCTS_GUIDE.md`
- `DELIVERY_DASHBOARD_UX_AUDIT.md`
- `DELIVERY_DASHBOARD_UX_IMPLEMENTATION_SUMMARY.md`
- `DELIVERY_FEE_FIX_IMPLEMENTATION.md`
- `DELIVERY_FEE_FIX_VERIFICATION.md`
- `DELIVERY_FIX_REPORT.md`
- `DELIVERY_LAUNCH_READINESS.md`
- `DELIVERY_LIFECYCLE_RESULTS.md`
- `DELIVERY_PARTNER_PRD.md`
- `DEPLOYMENT_GUIDE.md`
- `DEPLOYMENT_PROMPT.md`
- `DEPLOYMENT_READINESS.md`
- `DIAGNOSE_VIDEO_ISSUE.md`
- `DS_Store`
- `DYNAMIC_VOICE_CORRECTION.md`
- `EMAIL_AUDIT_SUMMARY.md`
- `EMAIL_HARDENING_COMPLETE.md`
- `EMAIL_REMOVAL_CHECKLIST.md`
- `EMAIL_REMOVAL_COMPLETE_SUMMARY.md`
- `EMAIL_REMOVAL_PLAN_CORRECTED.md`
- `EMAIL_REMOVAL_SAFETY_AUDIT_COMPLETE.md`
- `EMAIL_REMOVAL_SUMMARY.md`
- `EMAIL_USAGE_AUDIT.json`
- `ENVIRONMENT_SECURITY.md`
- `EXECUTION_COMPLETE.md`
- `EXECUTION_ROADMAP.md`
- `EXECUTIVE_SUMMARY.md`
- `EXECUTIVE_TEST_SUMMARY.md`
- `FEATURE_FLAG_PROMPT.md`
- `FEATURE_PARITY_AUDIT_REPORT.md`
- `FINAL_COMPREHENSIVE_AUDIT.md`
- `FINAL_FIX_SUMMARY.md`
- `FINAL_GATE_REVIEW.md`
- `FINAL_IMAGE_FIX.md`
- `FINAL_INTEGRATION_SUMMARY.md`
- `FINAL_PATCH_6_TESTS.md`
- `FINAL_PATCH_APPLIED.md`
- `FINAL_POLISH_PLAN.md`
- `FINAL_PRODUCTION_AUDIT.md`
- `FINAL_PRODUCTION_REVIEW.md`
- `FINAL_PRODUCTION_VERIFICATION.md`
- `FINAL_TESTING_REPORT.md`
- `FINAL_TEST_RESULTS.md`
- `FINAL_VERIFICATION_SUMMARY.md`
- `FIX_NETWORK_ISSUE.md`
- `FLIPKART_CAROUSEL_COMPLETE.md`
- `FORENSIC_AUDIT_2026.md`
- `FREEZE_AND_DANGER_LIST.md`
- `GIT_COMMIT_READY.md`
- `HOTSPOT_NETWORK_FIX_COMPLETE.md`
- `HTTP_STATUS_TESTS_FIX_SUMMARY.md`
- `I18N_AUDIT_REPORT.md`
- `I18N_BEFORE_AFTER.md`
- `I18N_COMPLETE_AUDIT_REPORT.md`
- `I18N_CRITICAL_PATCH_APPLIED.md`
- `I18N_EXECUTIVE_SUMMARY.md`
- `I18N_FINAL_CHECKLIST.md`
- `I18N_FINAL_STATUS.md`
- `I18N_IMPLEMENTATION_SUMMARY.md`
- `I18N_INDEX.md`
- `I18N_MIGRATION_GUIDE.md`
- `I18N_QUICK_REFERENCE.md`
- `I18N_VALIDATION_RESULTS.md`
- `IDEMPOTENCY_KEY_FIX_COMPLETE.md`
- `IMAGE_LOADING_FIX.md`
- `IMPLEMENTATION_COMPLETE.md`
- `KIRO_AUTOMATION_WORKFLOW.md`
- `LAUNCH_BOARD.md`
- `LAUNCH_CHECKLIST.md`
- `LEARNING_SYSTEM_COMPLETE.md`
- `LEARNING_SYSTEM_QUICK_START.md`
- `LEVEL_1_VS_LEVEL_2.md`
- `LOGIN_FIX.html`
- `MASTER_AUDIT_RESPONSE_2026.md`
- `MASTER_PRD.md`
- `MASTER_PROMPT_EMAIL_TO_PHONE_MIGRATION.md`
- `MASTER_PROMPT_REFINED.md`
- `MCP_INTEGRATION.md`
- `MEDIA_FIT_FIX_COMPLETE.md`
- `METRICS_GAPS_FIXED.md`
- `MIGRATION_SCOREBOARD.md`
- `MOBILE_VIDEO_FIX_COMPLETE.md`
- `MODULE_SCORECARD.md`
- `MODULE_TESTING_ARCHITECTURE.md`
- `MONGODB_CONNECTION_FIX.md`
- `MONITORING_ALERTS_PROMPT.md`
- `NEW_AUTH_FLOW.md`
- `ONBOARDING_NAVIGATION_FIX_CHECKPOINT.md`
- `OTP_DISPLAY_GUIDE.md`
- `OTP_SECURITY_FIXES.md`
- `OTP_TESTING_READY.md`
- `PAYMENTS_CONSOLIDATION_PROPOSAL.md`
- `PERSISTENT_NAVIGATE_BUTTON_IMPLEMENTATION.md`
- `PHASE1_HARDENING_COMPLETE.md`
- `PHASE2_METRICS_COMPLETE.md`
- `PHASE2_MONITORING_COMPLETE.md`
- `PHASE3_AB_TESTING_COMPLETE.md`
- `PHASE3_COMPLETE_SUMMARY.md`
- `PHASE3_FINAL_HARDENING.md`
- `PHASE3_FINAL_VALIDATION_CHECKLIST.md`
- `PHASE3_HARDENING_COMPLETE.md`
- `PHASE42_QDRANT_INTEGRATION.md`
- `PHASE4_COMPLETE_SUMMARY.md`
- `PHASE4_FINAL_AUDIT_COMPLETE.md`
- `PHASE4_PRODUCTION_HARDENING.md`
- `PHASE4_QUICKSTART.md`
- `PHASE4_SEMANTIC_AI_IMPLEMENTATION.md`
- `PHASE4_VALIDATION_COMPLETE.md`
- `PHASE5_ELITE_IMPROVEMENTS.md`
- `PHASE5_FINAL_SUMMARY.md`
- `PHASE5_PERSONALIZATION_COMPLETE.md`
- `PHASE5_QUICKSTART.md`
- `PHASE_1_CODE_VERIFICATION_COMPLETE.md`
- `PHASE_1_COMPLETE.md`
- `PHASE_1_EXECUTION_GUIDE.md`
- `PHASE_1_FINAL_2_PERCENT_FIXES.md`
- `PHASE_1_STEP_1_COMPLETE.md`
- `PHASE_1_STEP_1_REFINED.md`
- `PHASE_1_STEP_2_COMPLETE.md`
- `PHASE_1_STEP_3_COMPLETE.md`
- `PHASE_1_VERIFICATION_CHECKLIST.md`
- `PHASE_2_3_VERIFICATION.md`
- `PHASE_2_BACKEND_COMPLETE.md`
- `PHASE_2_COMPLETE.md`
- `PHASE_2_GAPS_FIXED.md`
- `PHASE_3_COMPLETE.md`
- `PHASE_3_TESTS_COMPLETE.md`
- `PHASE_4_COMPLETE.md`
- `PHASE_4_FINAL_VERIFICATION_RESULTS.md`
- `PINCODE_SYSTEM_COMPLETE.md`
- `PLAY_STORE_LISTING.md`
- `PREMIUM_UI_COMPLETE.md`
- `PRODUCTION_DEPLOYMENT_CHECKLIST.md`
- `PRODUCTION_INTEGRATION_COMPLETE.md`
- `PRODUCTION_PARITY_FIXES.md`
- `PRODUCTION_READY_CLEANUP_APPLIED.md`
- `PRODUCTION_READY_SUMMARY.md`
- `PRODUCTION_SYSTEM_COMPLETE.md`
- `PRODUCTION_UI_COMPLETE.md`
- `PRODUCT_MEDIA_PIPELINE_SUMMARY.md`
- `PRODUCT_VIDEO_AUDIT_REPORT.md`
- `PRODUCT_VIDEO_FIX_COMPLETE.md`
- `PROJECT_MODULES.md`
- `QUICK_DELETE_USERS.md`
- `QUICK_DEPLOYMENT_GUIDE.md`
- `QUICK_REFERENCE.md`
- `QUICK_START.md`
- `QUICK_TEST_GUIDE.md`
- `RAILWAY_DEPLOYMENT_CHECKLIST.md`
- `REACT_NATIVE_MAP_CRASH_FIX.md`
- `REALTIME_SYNC_TEST_REPORT.md`
- `ROLLBACK_GUIDE.md`
- `SECURITY_AUDIT_EXECUTION_REPORT.md`
- `SECURITY_FIX_GUIDE.md`
- `SECURITY_VERIFICATION_REPORT.md`
- `SHIP_IT.md`
- `SIGNUP_REMOVAL_IMPLEMENTATION.md`
- `SPEC_COMPLETE_PRODUCTION_READY.md`
- `START_DELIVERY_BUTTON_FIX.md`
- `STRESS_TEST_COMPLETE.md`
- `STRESS_TEST_GUIDE.md`
- `STRESS_TEST_QUICK_REF.md`
- `TASK12_VALIDATION_COMPLETE.md`
- `TASK_18_COMPLETION_SUMMARY.md`
- `TASK_3_ATOMIC_FINALIZATION_COMPLETE.md`
- `TECHNICAL_AUDIT_2026.md`
- `TEST_AUDIT_COMPLETE.md`
- `TEST_AUDIT_SUMMARY.md`
- `TEST_AUTOMATION_COMPLETE.md`
- `TEST_CASES_ADDRESS_MANAGEMENT.md`
- `TEST_CASES_SUMMARY.md`
- `TEST_ENVIRONMENT_FIX_SUMMARY.md`
- `TEST_EXECUTION_GUIDE.md`
- `TEST_EXECUTION_PHASE2_REPORT.md`
- `TEST_EXECUTION_REPORT.md`
- `TEST_FAILURE_ANALYSIS.md`
- `TEST_FAILURE_ANALYSIS_PHASE3_REPORT.md`
- `TEST_FAILURE_ANALYSIS_PHASE4_REPORT.md`
- `TEST_FAILURE_ANALYSIS_REPORT.md`
- `TEST_FIXES_PROGRESS_SUMMARY.md`
- `TEST_FIX_SUMMARY.md`
- `TEST_INFRASTRUCTURE_FIX_PLAN.md`
- `TRACKING_FIX_PATCH_APPLIED.md`
- `USER_DELETE_FIX_COMPLETE.md`
- `USER_DELETION_COMPLETE.md`
- `USER_DELETION_GUIDE.md`
- `VIDEO_FEATURE_COMPLETE.md`
- `VIDEO_FIX_COMPLETE.md`
- `VIDEO_FIX_FINAL.md`
- `VIDEO_FIX_SUMMARY.md`
- `VOICE_AI_QUICK_REF.md`
- `VOICE_AI_SCALE_ROADMAP.md`
- `VOICE_CART_ARCHITECTURE.md`
- `VOICE_CART_DEBUG_GUIDE.md`
- `VOICE_CART_IMAGE_FIX.md`
- `VOICE_CART_INTEGRATION_EXAMPLE.tsx`
- `VOICE_CART_QUICKSTART.md`
- `VOICE_CART_SUMMARY.md`
- `VOICE_CART_TESTING_GUIDE.md`
- `VOICE_CORRECTION_SYSTEM.md`
- `VOICE_SEARCH_COMPLETE.md`
- `VOICE_SYSTEM_UPGRADE.md`
- `VOICE_TO_CART_UPGRADE.md`
- `WEB_APP_COMPLETE_AUDIT.md`
- `WEEK_1_MONITORING_GUIDE.md`
- `all-pages-test-report.json`
- `app.json`
- `auth_audit_report.json`
- `diagnose-network.sh`
- `docker-compose.dev.yml`
- `docker-compose.override.yml`
- `docker-compose.prod.yml`
- `docker-compose.railway.yml`
- `docker-compose.yml`
- `dream.code-workspace`
- `dump.rdb`
- `eas.json`
- `easignore`
- `env.template`
- `features.md`
- `gitignore`
- `loc_report_git_tracked.txt`
- `mcp-pages-manifest.json`
- `mobile-admin-current-analysis.md`
- `mock-backend.js`
- `modules.md`
- `ngrok.log`
- `ngrok.yml`
- `package-lock.json`
- `package.json`
- `qa-test-cases.csv`
- `test-auth.html`
- `test-complete-flow.sh`
- `test-delivery-fix.js`
- `test-output.log`
- `tsconfig.json`
- `vercel.json`
- `verify-servers.js`
- `web-admin-reference-analysis.md`

</details>

<details><summary><code>android/</code> — 36 files</summary>

- `android/.gitignore`
- `android/app/build.gradle`
- `android/app/debug.keystore`
- `android/app/proguard-rules.pro`
- `android/app/src/debug/AndroidManifest.xml`
- `android/app/src/debugOptimized/AndroidManifest.xml`
- `android/app/src/main/AndroidManifest.xml`
- `android/app/src/main/java/com/vyaparsetu/MainActivity.kt`
- `android/app/src/main/java/com/vyaparsetu/MainApplication.kt`
- `android/app/src/main/res/drawable-hdpi/splashscreen_logo.png`
- `android/app/src/main/res/drawable-mdpi/splashscreen_logo.png`
- `android/app/src/main/res/drawable-xhdpi/splashscreen_logo.png`
- `android/app/src/main/res/drawable-xxhdpi/splashscreen_logo.png`
- `android/app/src/main/res/drawable-xxxhdpi/splashscreen_logo.png`
- `android/app/src/main/res/drawable/ic_launcher_background.xml`
- `android/app/src/main/res/drawable/rn_edit_text_material.xml`
- `android/app/src/main/res/mipmap-hdpi/ic_launcher.webp`
- `android/app/src/main/res/mipmap-hdpi/ic_launcher_round.webp`
- `android/app/src/main/res/mipmap-mdpi/ic_launcher.webp`
- `android/app/src/main/res/mipmap-mdpi/ic_launcher_round.webp`
- `android/app/src/main/res/mipmap-xhdpi/ic_launcher.webp`
- `android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.webp`
- `android/app/src/main/res/mipmap-xxhdpi/ic_launcher.webp`
- `android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.webp`
- `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.webp`
- `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.webp`
- `android/app/src/main/res/values/colors.xml`
- `android/app/src/main/res/values/strings.xml`
- `android/app/src/main/res/values/styles.xml`
- `android/build.gradle`
- `android/gradle.properties`
- `android/gradle/wrapper/gradle-wrapper.jar`
- `android/gradle/wrapper/gradle-wrapper.properties`
- `android/gradlew`
- `android/gradlew.bat`
- `android/settings.gradle`

</details>

<details><summary><code>apps/</code> — 447 files</summary>

- `apps/customer-app/.easignore`
- `apps/customer-app/.env`
- `apps/customer-app/.env.example`
- `apps/customer-app/.gitignore`
- `apps/customer-app/App.tsx`
- `apps/customer-app/FULL_LIFECYCLE_TEST_REPORT.md`
- `apps/customer-app/PINCODE_FIX_SUMMARY.md`
- `apps/customer-app/REALTIME_SYNC_TEST_REPORT.md`
- `apps/customer-app/TASK_12.1_IMPLEMENTATION_SUMMARY.md`
- `apps/customer-app/TASK_15.2_IMPLEMENTATION_SUMMARY.md`
- `apps/customer-app/TASK_1_IMPLEMENTATION_SUMMARY.md`
- `apps/customer-app/TASK_8.1_TEST_REPORT.md`
- `apps/customer-app/TASK_8.2_TEST_REPORT.md`
- `apps/customer-app/TASK_8.3_TEST_REPORT.md`
- `apps/customer-app/TASK_8.5_TEST_REPORT.md`
- `apps/customer-app/TESTING_QUICK_START.md`
- `apps/customer-app/TEST_SYSTEM_SUMMARY.md`
- `apps/customer-app/__mocks__/expo-location.ts`
- `apps/customer-app/__mocks__/fileMock.js`
- `apps/customer-app/android/.gitignore`
- `apps/customer-app/android/app/build.gradle`
- `apps/customer-app/android/app/debug.keystore`
- `apps/customer-app/android/app/google-services.json`
- `apps/customer-app/android/app/proguard-rules.pro`
- `apps/customer-app/android/app/src/debug/AndroidManifest.xml`
- `apps/customer-app/android/app/src/debugOptimized/AndroidManifest.xml`
- `apps/customer-app/android/app/src/main/AndroidManifest.xml`
- `apps/customer-app/android/app/src/main/java/com/vyaparsetu/customer/MainActivity.kt`
- `apps/customer-app/android/app/src/main/java/com/vyaparsetu/customer/MainApplication.kt`
- `apps/customer-app/android/app/src/main/res/drawable-hdpi/notification_icon.png`
- `apps/customer-app/android/app/src/main/res/drawable-hdpi/splashscreen_logo.png`
- `apps/customer-app/android/app/src/main/res/drawable-mdpi/notification_icon.png`
- `apps/customer-app/android/app/src/main/res/drawable-mdpi/splashscreen_logo.png`
- `apps/customer-app/android/app/src/main/res/drawable-xhdpi/notification_icon.png`
- `apps/customer-app/android/app/src/main/res/drawable-xhdpi/splashscreen_logo.png`
- `apps/customer-app/android/app/src/main/res/drawable-xxhdpi/notification_icon.png`
- `apps/customer-app/android/app/src/main/res/drawable-xxhdpi/splashscreen_logo.png`
- `apps/customer-app/android/app/src/main/res/drawable-xxxhdpi/notification_icon.png`
- `apps/customer-app/android/app/src/main/res/drawable-xxxhdpi/splashscreen_logo.png`
- `apps/customer-app/android/app/src/main/res/drawable/ic_launcher_background.xml`
- `apps/customer-app/android/app/src/main/res/drawable/rn_edit_text_material.xml`
- `apps/customer-app/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml`
- `apps/customer-app/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml`
- `apps/customer-app/android/app/src/main/res/mipmap-hdpi/ic_launcher.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-hdpi/ic_launcher_foreground.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-hdpi/ic_launcher_round.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-mdpi/ic_launcher.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-mdpi/ic_launcher_round.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-xhdpi/ic_launcher.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-xxhdpi/ic_launcher.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.webp`
- `apps/customer-app/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.webp`
- `apps/customer-app/android/app/src/main/res/values-night/colors.xml`
- `apps/customer-app/android/app/src/main/res/values/colors.xml`
- `apps/customer-app/android/app/src/main/res/values/strings.xml`
- `apps/customer-app/android/app/src/main/res/values/styles.xml`
- `apps/customer-app/android/app/src/main/res/xml/network_security_config.xml`
- `apps/customer-app/android/build.gradle`
- `apps/customer-app/android/gradle.properties`
- `apps/customer-app/android/gradle/wrapper/gradle-wrapper.jar`
- `apps/customer-app/android/gradle/wrapper/gradle-wrapper.properties`
- `apps/customer-app/android/gradlew`
- `apps/customer-app/android/gradlew.bat`
- `apps/customer-app/android/settings.gradle`
- `apps/customer-app/app.json`
- `apps/customer-app/assets/adaptive-icon.png`
- `apps/customer-app/assets/android-icon-background.png`
- `apps/customer-app/assets/android-icon-foreground.png`
- `apps/customer-app/assets/android-icon-monochrome.png`
- `apps/customer-app/assets/chocolate.jpg`
- `apps/customer-app/assets/favicon.png`
- `apps/customer-app/assets/icon.png`
- `apps/customer-app/assets/splash-icon.png`
- `apps/customer-app/delivery-screens-manifest.json`
- `apps/customer-app/eas.json`
- `apps/customer-app/google-services.json`
- `apps/customer-app/index.ts`
- `apps/customer-app/ios/.gitignore`
- `apps/customer-app/ios/.xcode.env`
- `apps/customer-app/ios/.xcode.env.local`
- `apps/customer-app/ios/Podfile`
- `apps/customer-app/ios/Podfile.properties.json`
- `apps/customer-app/ios/VyaparSetu.xcodeproj/project.pbxproj`
- `apps/customer-app/ios/VyaparSetu.xcodeproj/project.xcworkspace/contents.xcworkspacedata`
- `apps/customer-app/ios/VyaparSetu.xcodeproj/project.xcworkspace/xcshareddata/IDEWorkspaceChecks.plist`
- `apps/customer-app/ios/VyaparSetu.xcodeproj/xcshareddata/xcschemes/VyaparSetu.xcscheme`
- `apps/customer-app/ios/VyaparSetu/AppDelegate.swift`
- `apps/customer-app/ios/VyaparSetu/Images.xcassets/AppIcon.appiconset/App-Icon-1024x1024@1x.png`
- `apps/customer-app/ios/VyaparSetu/Images.xcassets/AppIcon.appiconset/Contents.json`
- `apps/customer-app/ios/VyaparSetu/Images.xcassets/Contents.json`
- `apps/customer-app/ios/VyaparSetu/Images.xcassets/SplashScreenBackground.colorset/Contents.json`
- `apps/customer-app/ios/VyaparSetu/Info.plist`
- `apps/customer-app/ios/VyaparSetu/SplashScreen.storyboard`
- `apps/customer-app/ios/VyaparSetu/Supporting/Expo.plist`
- `apps/customer-app/ios/VyaparSetu/VyaparSetu-Bridging-Header.h`
- `apps/customer-app/ios/VyaparSetu/VyaparSetu.entitlements`
- `apps/customer-app/jest.config.js`
- `apps/customer-app/jest.setup.js`
- `apps/customer-app/metro.config.js`
- `apps/customer-app/package.json`
- `apps/customer-app/restart-expo.sh`
- `apps/customer-app/scripts/stressTest.ts`
- `apps/customer-app/scripts/task8.1-webConfirmMobileTest-simple.js`
- `apps/customer-app/scripts/task8.1-webConfirmMobileTest.ts`
- `apps/customer-app/scripts/testConcurrentActionsEdgeCases.js`
- `apps/customer-app/scripts/testFullLifecycle.js`
- `apps/customer-app/scripts/testMobileAssignWebSync.js`
- `apps/customer-app/scripts/testMobileAssignWebSync.ts`
- `apps/customer-app/scripts/testRealTimeSync.ts`
- `apps/customer-app/scripts/testTask8.2-mobilePack.js`
- `apps/customer-app/scripts/testTask8.2-mobilePack.ts`
- `apps/customer-app/scripts/validateTask8.4.js`
- `apps/customer-app/scripts/verifyTask8.2.js`
- `apps/customer-app/src/__tests__/AppKillRecovery.test.md`
- `apps/customer-app/src/__tests__/AppKillRecovery.test.tsx`
- `apps/customer-app/src/__tests__/CheckoutScreen.timeoutModal.test.tsx`
- `apps/customer-app/src/__tests__/PaymentFlowIntegration.test.tsx`
- `apps/customer-app/src/__tests__/SingleOrderCard.strips.test.tsx`
- `apps/customer-app/src/__tests__/SingleOrderCard.syncingSkeleton.test.tsx`
- `apps/customer-app/src/__tests__/androidPhysicalDeviceNetwork.bugCondition.test.ts`
- `apps/customer-app/src/__tests__/androidPhysicalDeviceNetwork.preservation.test.ts`
- `apps/customer-app/src/__tests__/backendNetworkConnectivity.bugCondition.test.js`
- `apps/customer-app/src/__tests__/backendNetworkConnectivity.preservation.test.js`
- `apps/customer-app/src/__tests__/concurrentActionsEdgeCases.test.ts`
- `apps/customer-app/src/__tests__/mobileAssignWebSync.integration.test.tsx`
- `apps/customer-app/src/__tests__/mobileAssignWebSync.simple.test.ts`
- `apps/customer-app/src/__tests__/mobileAssignWebSync.test.tsx`
- `apps/customer-app/src/__tests__/mobileClusterOrderFlow.bugCondition.test.tsx`
- `apps/customer-app/src/__tests__/mobileClusterOrderFlow.preservation.test.tsx`
- `apps/customer-app/src/__tests__/onboardingNavigationCrash.bugCondition.test.tsx`
- `apps/customer-app/src/__tests__/onboardingNavigationCrash.preservation.test.tsx`
- `apps/customer-app/src/__tests__/realTimeSynchronization.integration.test.tsx`
- `apps/customer-app/src/__tests__/realTimeSynchronization.property.test.tsx`
- `apps/customer-app/src/__tests__/realTimeSynchronization.test.tsx`
- `apps/customer-app/src/__tests__/retryFlow.integration.test.ts`
- `apps/customer-app/src/__tests__/routeAlgorithm.property.test.ts`
- `apps/customer-app/src/__tests__/routeArrangement.simulation.test.ts`
- `apps/customer-app/src/__tests__/routeSimulation.e2e.test.ts`
- `apps/customer-app/src/__tests__/task8.1-webConfirmMobileUpdate.test.tsx`
- `apps/customer-app/src/__tests__/upiPaymentFlow.integration.test.tsx`
- `apps/customer-app/src/__tests__/userSessionDataLeakage.bugCondition.test.tsx`
- `apps/customer-app/src/__tests__/userSessionDataLeakage.preservation.test.tsx`
- `apps/customer-app/src/__tests__/videoPlayerSharedObjectCrash.bugCondition.test.js`
- `apps/customer-app/src/__tests__/videoPlayerSharedObjectCrash.integration.test.js`
- `apps/customer-app/src/__tests__/videoPlayerSharedObjectCrash.preservation.test.js`
- `apps/customer-app/src/api/__mocks__/addressesApi.ts`
- `apps/customer-app/src/api/__tests__/escalateOrder.test.ts`
- `apps/customer-app/src/api/__tests__/ordersApi.test.ts`
- `apps/customer-app/src/api/addressesApi.ts`
- `apps/customer-app/src/api/adminApi.ts`
- `apps/customer-app/src/api/authApi.ts`
- `apps/customer-app/src/api/axiosBaseQuery.ts`
- `apps/customer-app/src/api/baseApi.ts`
- `apps/customer-app/src/api/cartApi.ts`
- `apps/customer-app/src/api/couponsApi.ts`
- `apps/customer-app/src/api/deliveryApi.ts`
- `apps/customer-app/src/api/deliveryAuthApi.ts`
- `apps/customer-app/src/api/experimentApi.ts`
- `apps/customer-app/src/api/notificationsApi.ts`
- `apps/customer-app/src/api/ordersApi.ts`
- `apps/customer-app/src/api/pincodeApi.ts`
- `apps/customer-app/src/api/productsApi.ts`
- `apps/customer-app/src/api/profileApi.ts`
- `apps/customer-app/src/api/referralApi.ts`
- `apps/customer-app/src/api/reviewsApi.ts`
- `apps/customer-app/src/api/settingsApi.ts`
- `apps/customer-app/src/api/voiceApi.ts`
- `apps/customer-app/src/assets/images/.!35960!1-item.png`
- `apps/customer-app/src/assets/images/.DS_Store`
- `apps/customer-app/src/assets/payment-icons/bhim.jpg`
- `apps/customer-app/src/assets/payment-icons/gpay.jpg`
- `apps/customer-app/src/assets/payment-icons/paytm.jpg`
- `apps/customer-app/src/assets/payment-icons/phonepe.jpg`
- `apps/customer-app/src/components/CategoryGrid.tsx`
- `apps/customer-app/src/components/FilterBottomSheet.tsx`
- `apps/customer-app/src/components/FreeDeliveryBanner.tsx`
- `apps/customer-app/src/components/GoogleSignInButton.tsx`
- `apps/customer-app/src/components/HomeSearchBar.tsx`
- `apps/customer-app/src/components/NotificationBell.tsx`
- `apps/customer-app/src/components/ProductCard.tsx`
- `apps/customer-app/src/components/ScreenHeader.tsx`
- `apps/customer-app/src/components/SmartImage.tsx`
- `apps/customer-app/src/components/VoiceCartConfirmation.tsx`
- `apps/customer-app/src/components/VoiceListeningModal.tsx`
- `apps/customer-app/src/components/__tests__/NotificationBell.test.tsx`
- `apps/customer-app/src/components/admin/AdminHeader.tsx`
- `apps/customer-app/src/components/admin/CancelOrderModal.tsx`
- `apps/customer-app/src/components/admin/CodCollectionCard.tsx`
- `apps/customer-app/src/components/admin/DeliveryPartnerSelectionModal.tsx`
- `apps/customer-app/src/components/admin/StatCard.tsx`
- `apps/customer-app/src/components/admin/StatusBadge.tsx`
- `apps/customer-app/src/components/common/BackendStatusBanner.tsx`
- `apps/customer-app/src/components/common/ConnectivityErrorScreen.tsx`
- `apps/customer-app/src/components/common/EmptyState.tsx`
- `apps/customer-app/src/components/common/ErrorBoundary.tsx`
- `apps/customer-app/src/components/common/ErrorState.tsx`
- `apps/customer-app/src/components/common/LoadingScreen.tsx`
- `apps/customer-app/src/components/common/LoadingState.tsx`
- `apps/customer-app/src/components/common/OfflineBanner.tsx`
- `apps/customer-app/src/components/common/PendingPaymentTracker.tsx`
- `apps/customer-app/src/components/common/Toast.tsx`
- `apps/customer-app/src/components/delivery/ActionButton.tsx`
- `apps/customer-app/src/components/delivery/ActionButton/ActionButton.tsx`
- `apps/customer-app/src/components/delivery/AppHeader/AppHeader.tsx`
- `apps/customer-app/src/components/delivery/AttemptBadge/AttemptBadge.tsx`
- `apps/customer-app/src/components/delivery/AttemptBadge/__tests__/AttemptBadge.properties.test.tsx`
- `apps/customer-app/src/components/delivery/AttemptBadge/__tests__/AttemptBadge.test.tsx`
- `apps/customer-app/src/components/delivery/AttemptBadge/index.ts`
- `apps/customer-app/src/components/delivery/ConnectionBanner/ConnectionBanner.tsx`
- `apps/customer-app/src/components/delivery/ControlBar/ControlBar.tsx`
- `apps/customer-app/src/components/delivery/GlobalConnectivityBanner/GlobalConnectivityBanner.tsx`
- `apps/customer-app/src/components/delivery/GlobalConnectivityBanner/__tests__/GlobalConnectivityBanner.test.tsx`
- `apps/customer-app/src/components/delivery/GlobalConnectivityBanner/index.ts`
- `apps/customer-app/src/components/delivery/MapPreview/MapPreview.tsx`
- `apps/customer-app/src/components/delivery/PerformancePanel/PerformancePanel.tsx`
- `apps/customer-app/src/components/delivery/QuickActions/QuickActions.tsx`
- `apps/customer-app/src/components/delivery/RetryLockExplanation.tsx`
- `apps/customer-app/src/components/delivery/RouteProgressHeader/RouteProgressHeader.tsx`
- `apps/customer-app/src/components/delivery/RouteProgressHeader/index.ts`
- `apps/customer-app/src/components/delivery/StateCard/ActiveOrderCard.tsx`
- `apps/customer-app/src/components/delivery/StateCard/IdleCard.tsx`
- `apps/customer-app/src/components/delivery/StateCard/NewOrderCard.tsx`
- `apps/customer-app/src/components/delivery/StateCard/OfflineCard.tsx`
- `apps/customer-app/src/components/delivery/StateCard/StateCard.tsx`
- `apps/customer-app/src/components/delivery/StateCard/__tests__/ActiveOrderCard.attemptBadge.test.tsx`
- `apps/customer-app/src/components/delivery/StateCard/__tests__/FailureModal.test.tsx`
- `apps/customer-app/src/components/delivery/StateCard/__tests__/SyncingSkeleton.test.ts`
- `apps/customer-app/src/components/delivery/StateCard/__tests__/failureNotes.property.test.ts`
- `apps/customer-app/src/components/delivery/StateCard/__tests__/syncingSkeleton.elapsedTime.property.test.ts`
- `apps/customer-app/src/components/delivery/StateCard/__tests__/syncingSkeleton.property.test.ts`
- `apps/customer-app/src/components/delivery/StateCard/__tests__/touchBlocking.test.ts`
- `apps/customer-app/src/components/delivery/StickyCurrentOrderPanel.tsx`
- `apps/customer-app/src/components/delivery/StickyCurrentOrderPanel/StickyCurrentOrderPanel.tsx`
- `apps/customer-app/src/config/featureFlags.ts`
- `apps/customer-app/src/constants/__tests__/categoriesConfig.test.ts`
- `apps/customer-app/src/constants/__tests__/deliveryConfig.test.ts`
- `apps/customer-app/src/constants/businessRules.ts`
- `apps/customer-app/src/constants/categories.ts`
- `apps/customer-app/src/constants/categoriesConfig.ts`
- `apps/customer-app/src/constants/colors.ts`
- `apps/customer-app/src/constants/deliveryConfig.ts`
- `apps/customer-app/src/constants/deliveryTheme.ts`
- `apps/customer-app/src/constants/paymentIcons.ts`
- `apps/customer-app/src/delivery/constants/UXDesignSystem.ts`
- `apps/customer-app/src/delivery/constants/__tests__/UXDesignSystem.test.ts`
- `apps/customer-app/src/delivery/utils/errorMessages.ts`
- `apps/customer-app/src/dev/DebugPanel.tsx`
- `apps/customer-app/src/hooks/__tests__/useConnectivityCheck.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useActionFeedback.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useActionQueue.actionGuard.property.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useActionQueue.lifecycle.property.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useActionQueue.offlineEscalation.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useAttemptTracker.cleanup.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useAttemptTracker.properties.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useAttemptTracker.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useConnectivityState.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useDeliverySocket.property.test.js`
- `apps/customer-app/src/hooks/delivery/__tests__/useDistanceEta.formatting.property.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useDistanceEta.property.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useDistanceEta.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useDynamicFontSize.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useRouteArrangement.asyncstorage.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useRouteArrangement.failureTransition.property.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useRouteArrangement.ghostOrder.property.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useRouteArrangement.property.test.ts`
- `apps/customer-app/src/hooks/delivery/__tests__/useRouteArrangement.routeFreeze.property.test.ts`
- `apps/customer-app/src/hooks/delivery/useActionFeedback.ts`
- `apps/customer-app/src/hooks/delivery/useActionGuard.ts`
- `apps/customer-app/src/hooks/delivery/useActionQueue.ts`
- `apps/customer-app/src/hooks/delivery/useAttemptTracker.ts`
- `apps/customer-app/src/hooks/delivery/useConnectivityState.ts`
- `apps/customer-app/src/hooks/delivery/useDashboardData.ts`
- `apps/customer-app/src/hooks/delivery/useDeliverySocket.ts`
- `apps/customer-app/src/hooks/delivery/useDeliveryState.ts`
- `apps/customer-app/src/hooks/delivery/useDistanceEta.ts`
- `apps/customer-app/src/hooks/delivery/useDynamicFontSize.ts`
- `apps/customer-app/src/hooks/delivery/useHighContrastMode.ts`
- `apps/customer-app/src/hooks/delivery/useNetworkStatus.ts`
- `apps/customer-app/src/hooks/delivery/useOrders.ts`
- `apps/customer-app/src/hooks/delivery/useRouteArrangement.ts`
- `apps/customer-app/src/hooks/useAuthBootstrap.ts`
- `apps/customer-app/src/hooks/useConnectivityCheck.ts`
- `apps/customer-app/src/hooks/useDeliveryLocation.ts`
- `apps/customer-app/src/hooks/useOfflineQueueReplay.ts`
- `apps/customer-app/src/hooks/useOrderTrackingSocket.ts`
- `apps/customer-app/src/hooks/useProductSocket.ts`
- `apps/customer-app/src/hooks/useVoiceSearch.ts`
- `apps/customer-app/src/i18n/index.ts`
- `apps/customer-app/src/navigation/AdminNavigator.tsx`
- `apps/customer-app/src/navigation/AuthNavigator.tsx`
- `apps/customer-app/src/navigation/CartNavigator.tsx`
- `apps/customer-app/src/navigation/CategoriesNavigator.tsx`
- `apps/customer-app/src/navigation/DeliveryNavigator.tsx`
- `apps/customer-app/src/navigation/HomeNavigator.tsx`
- `apps/customer-app/src/navigation/MainNavigator.tsx`
- `apps/customer-app/src/navigation/OrdersNavigator.tsx`
- `apps/customer-app/src/navigation/ProfileNavigator.tsx`
- `apps/customer-app/src/navigation/RootNavigator.tsx`
- `apps/customer-app/src/navigation/types.ts`
- `apps/customer-app/src/screens/address/AddAddressScreen.tsx`
- `apps/customer-app/src/screens/address/AddressesScreen.tsx`
- `apps/customer-app/src/screens/address/__tests__/AddAddressScreen.test.tsx`
- `apps/customer-app/src/screens/address/__tests__/AddAddressScreen.test.tsx.bak`
- `apps/customer-app/src/screens/address/__tests__/LocationStress.test.tsx`
- `apps/customer-app/src/screens/address/__tests__/README.md`
- `apps/customer-app/src/screens/address/__tests__/testData/indiaLocations.ts`
- `apps/customer-app/src/screens/admin/AdminAnalyticsScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminCreateProductScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminDashboardScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminDeliveryBoysScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminEditProductScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminFinanceScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminOpsScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminOrderDetailScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminOrdersScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminPaymentsScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminProductVersionHistoryScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminProductsScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminProfileScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminRecentRoutesScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminRouteDetailScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminRouteMapScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminRoutesPreviewScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminRoutesScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminSettingsScreen.tsx`
- `apps/customer-app/src/screens/admin/AdminUsersScreen.tsx`
- `apps/customer-app/src/screens/admin/ClusterOrdersScreen.tsx`
- `apps/customer-app/src/screens/admin/SelectDeliveryPartnerScreen.tsx`
- `apps/customer-app/src/screens/auth/DeliveryLoginScreen.tsx`
- `apps/customer-app/src/screens/auth/DeliverySignupScreen.tsx`
- `apps/customer-app/src/screens/auth/LoginScreen.tsx`
- `apps/customer-app/src/screens/auth/OTPScreen.tsx`
- `apps/customer-app/src/screens/auth/OnboardingScreen.tsx`
- `apps/customer-app/src/screens/auth/SignupScreen.tsx`
- `apps/customer-app/src/screens/cart/CartScreen.tsx`
- `apps/customer-app/src/screens/checkout/CheckoutScreen.tsx`
- `apps/customer-app/src/screens/checkout/__tests__/CheckoutScreen.bugCondition.test.tsx`
- `apps/customer-app/src/screens/checkout/__tests__/CheckoutScreen.pendingOrder.test.tsx`
- `apps/customer-app/src/screens/checkout/__tests__/CheckoutScreen.preservation.test.tsx`
- `apps/customer-app/src/screens/checkout/__tests__/CheckoutScreen.razorpay.test.tsx`
- `apps/customer-app/src/screens/checkout/__tests__/README.md`
- `apps/customer-app/src/screens/checkout/__tests__/TASK_10.3_SUMMARY.md`
- `apps/customer-app/src/screens/common/LoadingScreen.tsx`
- `apps/customer-app/src/screens/debug/NetworkDiagnostic.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryDashboardScreen.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryEarningsTab.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryEmergencyScreen.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryHelpCenterScreen.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryHomeTab.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryKYCScreen.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryMoreTab.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryProfileScreen.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryRouteScreen.tsx`
- `apps/customer-app/src/screens/delivery/DeliverySelfieScreen.tsx`
- `apps/customer-app/src/screens/delivery/DeliverySettingsScreen.tsx`
- `apps/customer-app/src/screens/delivery/__tests__/DeliveryHomeTab.bugCondition.test.tsx`
- `apps/customer-app/src/screens/delivery/__tests__/DeliveryHomeTab.failureFlow.properties.test.ts`
- `apps/customer-app/src/screens/delivery/__tests__/DeliveryHomeTab.failureFlow.test.ts`
- `apps/customer-app/src/screens/delivery/__tests__/DeliveryHomeTab.mutations.test.js`
- `apps/customer-app/src/screens/delivery/__tests__/DeliveryHomeTab.preservation.test.tsx`
- `apps/customer-app/src/screens/delivery/__tests__/idleAndOfflineState.test.ts`
- `apps/customer-app/src/screens/home/CustomerDashboardScreen.tsx`
- `apps/customer-app/src/screens/home/HomeScreen.tsx`
- `apps/customer-app/src/screens/info/AboutScreen.tsx`
- `apps/customer-app/src/screens/info/CancellationScreen.tsx`
- `apps/customer-app/src/screens/info/ContactScreen.tsx`
- `apps/customer-app/src/screens/info/HelpSupportScreen.tsx`
- `apps/customer-app/src/screens/info/PrivacyPolicyScreen.tsx`
- `apps/customer-app/src/screens/info/ReferEarnScreen.tsx`
- `apps/customer-app/src/screens/info/TermsScreen.tsx`
- `apps/customer-app/src/screens/notifications/NotificationsScreen.tsx`
- `apps/customer-app/src/screens/orders/OrderDetailScreen.tsx`
- `apps/customer-app/src/screens/orders/OrderSuccessScreen.tsx`
- `apps/customer-app/src/screens/orders/OrderTrackingScreen.DEBUG.tsx`
- `apps/customer-app/src/screens/orders/OrderTrackingScreen.tsx`
- `apps/customer-app/src/screens/orders/OrdersListScreen.tsx`
- `apps/customer-app/src/screens/orders/__tests__/OrdersListScreen.bugCondition.test.tsx`
- `apps/customer-app/src/screens/orders/__tests__/OrdersListScreen.preservation.test.tsx`
- `apps/customer-app/src/screens/products/CategoriesScreen.tsx`
- `apps/customer-app/src/screens/products/ProductDetailScreen.tsx`
- `apps/customer-app/src/screens/products/ProductsListScreen.tsx`
- `apps/customer-app/src/screens/profile/AccountScreen.tsx`
- `apps/customer-app/src/screens/profile/EditProfileScreen.tsx`
- `apps/customer-app/src/screens/reviews/AllReviewsScreen.tsx`
- `apps/customer-app/src/screens/reviews/WriteReviewScreen.tsx`
- `apps/customer-app/src/screens/search/SearchScreen.tsx`
- `apps/customer-app/src/screens/settings/NotificationPreferencesScreen.tsx`
- `apps/customer-app/src/screens/settings/SettingsScreen.tsx`
- `apps/customer-app/src/scripts/testConcurrentEdgeCases.ts`
- `apps/customer-app/src/services/__tests__/offlineMutationQueue.property.test.js`
- `apps/customer-app/src/services/__tests__/offlineMutationQueue.test.js`
- `apps/customer-app/src/services/__tests__/socketClient.admin.test.ts`
- `apps/customer-app/src/services/locationService.ts`
- `apps/customer-app/src/services/offlineMutationQueue.ts`
- `apps/customer-app/src/services/offlineQueue.ts`
- `apps/customer-app/src/services/socketClient.ts`
- `apps/customer-app/src/simulator/DriverSimulator.ts`
- `apps/customer-app/src/simulator/driverLocationStore.ts`
- `apps/customer-app/src/store/api.ts`
- `apps/customer-app/src/store/index.ts`
- `apps/customer-app/src/store/slices/authSlice.ts`
- `apps/customer-app/src/store/slices/cartSlice.ts`
- `apps/customer-app/src/store/slices/uiSlice.ts`
- `apps/customer-app/src/tasks/backgroundLocationTask.ts`
- `apps/customer-app/src/tests/fullLifecycle.test.tsx`
- `apps/customer-app/src/tests/fullLifecycleTest.ts`
- `apps/customer-app/src/tests/task8.2-mobile-pack-web-updates.test.ts`
- `apps/customer-app/src/types/index.ts`
- `apps/customer-app/src/types/jest.d.ts`
- `apps/customer-app/src/types/razorpay.d.ts`
- `apps/customer-app/src/utils/ExpoPushNotificationService.ts`
- `apps/customer-app/src/utils/PushNotificationService.ts`
- `apps/customer-app/src/utils/__tests__/orderStateUtils.test.ts`
- `apps/customer-app/src/utils/__tests__/safeTranslate.test.ts`
- `apps/customer-app/src/utils/__tests__/stressTestMetrics.ts`
- `apps/customer-app/src/utils/__tests__/voiceCorrection.stress.test.ts`
- `apps/customer-app/src/utils/__tests__/voiceCorrection.test.ts`
- `apps/customer-app/src/utils/__tests__/voiceIntentParser.filters.test.ts`
- `apps/customer-app/src/utils/analytics.ts`
- `apps/customer-app/src/utils/crashDebugger.tsx`
- `apps/customer-app/src/utils/deliveryOrderFlow.ts`
- `apps/customer-app/src/utils/deliveryUtils.ts`
- `apps/customer-app/src/utils/fireAndForget.ts`
- `apps/customer-app/src/utils/notificationDeepLink.ts`
- `apps/customer-app/src/utils/orderStateUtils.ts`
- `apps/customer-app/src/utils/priceCalculator.ts`
- `apps/customer-app/src/utils/recentSearches.ts`
- `apps/customer-app/src/utils/routeAlgorithm.ts`
- `apps/customer-app/src/utils/safeRender.ts`
- `apps/customer-app/src/utils/safeTranslate.ts`
- `apps/customer-app/src/utils/sentry.ts`
- `apps/customer-app/src/utils/sentryPolyfill.ts`
- `apps/customer-app/src/utils/storage.ts`
- `apps/customer-app/src/utils/voiceCorrection.ts`
- `apps/customer-app/src/utils/voiceIntentParser.ts`
- `apps/customer-app/src/utils/voiceLearningEngine.ts`
- `apps/customer-app/src/utils/voiceSearchOptimizer.ts`
- `apps/customer-app/src/utils/voiceToCartEngine.ts`
- `apps/customer-app/test-results.txt`
- `apps/customer-app/tsconfig.json`
- `apps/customer-app/types/.gitkeep`

</details>

<details><summary><code>backend/</code> — 995 files</summary>

- `backend/.DS_Store`
- `backend/.dockerignore`
- `backend/.env`
- `backend/.env.backup`
- `backend/.env.example`
- `backend/.env.localtest`
- `backend/.env.test`
- `backend/.eslintrc.js`
- `backend/.kiro/specs/product-version-control/STEP_4_TESTING_COMPLETE.md`
- `backend/CVRP_EXAMPLE.md`
- `backend/CVRP_ROUTE_ASSIGNMENT_README.md`
- `backend/DATABASE_MAPPING_FIXED.md`
- `backend/DATABASE_SEEDED.md`
- `backend/DEBUGGING_REPORT.md`
- `backend/Dockerfile`
- `backend/Dockerfile.dev`
- `backend/ENHANCED_DELIVERY_FEE_SYSTEM.md`
- `backend/ENHANCEMENT_SUMMARY.md`
- `backend/ENTERPRISE_ENHANCEMENT_GUIDE.md`
- `backend/FAST2SMS_DEBUG_GUIDE.md`
- `backend/FAST2SMS_QUICK_TEST.md`
- `backend/FINAL_PRODUCTION_CHECKLIST.md`
- `backend/FULL_PINCODE_INTEGRATION.md`
- `backend/INSTALL_VIDEO_STABILITY.md`
- `backend/LOW_STOCK_SYSTEM_STATUS_REPORT.md`
- `backend/PINCODE_DATA_FIX.md`
- `backend/PINCODE_SYSTEM_ARCHITECTURE.md`
- `backend/PRODUCTION_HARDENING_CRITICAL_FIXES.md`
- `backend/PRODUCTION_HARDENING_ROADMAP.md`
- `backend/PRODUCTION_READY_SUMMARY.md`
- `backend/QUICK_START_MEDIA_PIPELINE.md`
- `backend/RAZORPAY_FIX_SUMMARY.md`
- `backend/README.md`
- `backend/RESTART_CHECKLIST.md`
- `backend/ROUTE_WIRING_VERIFICATION.md`
- `backend/SMS_SETUP.md`
- `backend/TASK_15_1_ROUTE_WIRING_COMPLETE.md`
- `backend/TASK_1_VIDEO_MODELS_COMPLETE.md`
- `backend/TESTING_LOW_STOCK_SYSTEM.md`
- `backend/TESTING_VALIDATION_FORM.md`
- `backend/TEST_EXECUTIVE_SUMMARY.md`
- `backend/TEST_MODULES_BREAKDOWN.md`
- `backend/TEST_RESULTS_QUICK_VIEW.md`
- `backend/TEST_RESULTS_SUMMARY.md`
- `backend/TEST_SUITE_ANALYSIS.md`
- `backend/TEST_VIDEO_UPLOAD.md`
- `backend/VIDEO_ATOMIC_LOCK_UPGRADE.md`
- `backend/VIDEO_CONSISTENCY_GUARANTEE.md`
- `backend/VIDEO_CRITICAL_TEST.md`
- `backend/VIDEO_EDGE_CASE_ANALYSIS.md`
- `backend/VIDEO_PRODUCT_ATTACHMENT_READY.md`
- `backend/VIDEO_STABILITY_LAYER_COMPLETE.md`
- `backend/VIDEO_SYSTEM_FINAL_STATUS.md`
- `backend/VIDEO_SYSTEM_PRODUCTION_READY.md`
- `backend/VIDEO_UPLOAD_READY.md`
- `backend/assign-order-to-delivery.js`
- `backend/assign-to-raju.js`
- `backend/backend.log`
- `backend/backend_new.log`
- `backend/chaos-tests/payment-chaos.test.ts`
- `backend/check-pending-orders.js`
- `backend/check-raju-complete.js`
- `backend/check-raju-orders.js`
- `backend/check-specific-orders.js`
- `backend/check-user-d1.js`
- `backend/check-user-role.js`
- `backend/check-users.js`
- `backend/cloudinary_test.js`
- `backend/data/.DS_Store`
- `backend/data/pincodes_ap_ts.json`
- `backend/data/pincodes_india.json`
- `backend/debug-atomic-add.js`
- `backend/debug-session.js`
- `backend/delete-broken-delivery-boys.js`
- `backend/docs/ALERT_CONFIGURATION.md`
- `backend/docs/BACKUP_AND_RECOVERY.md`
- `backend/docs/FAILURE_SIMULATIONS.md`
- `backend/docs/PAYMENT_IDEMPOTENCY_API.md`
- `backend/docs/PAYMENT_IDEMPOTENCY_ARCHITECTURE.md`
- `backend/docs/PAYMENT_IDEMPOTENCY_DEPLOYMENT.md`
- `backend/docs/PAYMENT_IDEMPOTENCY_DEPLOYMENT_CHECKLIST.md`
- `backend/docs/PAYMENT_IDEMPOTENCY_QUICK_REFERENCE.md`
- `backend/docs/PAYMENT_IDEMPOTENCY_ROLLBACK.md`
- `backend/docs/PAYMENT_IDEMPOTENCY_RUNBOOK.md`
- `backend/docs/PAYMENT_IDEMPOTENCY_VERIFICATION.md`
- `backend/env_archive/.env.bak`
- `backend/env_archive/.env.example`
- `backend/env_archive/.env.test`
- `backend/eslint.config.js`
- `backend/final-cleanup.js`
- `backend/find-order-owner.js`
- `backend/fix-order.js`
- `backend/fix-raju-password.js`
- `backend/fix-user-mapping.js`
- `backend/force-cleanup.js`
- `backend/get-all-delivery-credentials.js`
- `backend/get-delivery-credentials.js`
- `backend/get-raju-password.js`
- `backend/jest.config.js`
- `backend/junit.xml`
- `backend/load-tests/checkout.js`
- `backend/load-tests/smoke.js`
- `backend/load-tests/stress.js`
- `backend/module2-email-routes.patch`
- `backend/module2-email-verification.patch`
- `backend/monitoring/MONITORING_SETUP.md`
- `backend/monitoring/grafana-dashboards/payment-idempotency-dashboard.json`
- `backend/ops/OPS_RUNBOOK.md`
- `backend/ops/alerts.rules.yml`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/railway.toml`
- `backend/run-tests-by-module.sh`
- `backend/scripts/SEED_ALL_DATA.ts`
- `backend/scripts/check-images.ts`
- `backend/scripts/checkAndFixDeliveryUser.ts`
- `backend/scripts/checkDeliveryUser.ts`
- `backend/scripts/check_cart_debug.ts`
- `backend/scripts/check_coupons_debug.ts`
- `backend/scripts/check_pending_user_by_id.js`
- `backend/scripts/check_pending_user_by_phone.js`
- `backend/scripts/check_pincode_debug.ts`
- `backend/scripts/check_product_debug.ts`
- `backend/scripts/check_user_by_email.js`
- `backend/scripts/check_user_debug.ts`
- `backend/scripts/ci/check-finalizer-authority.ts`
- `backend/scripts/ci/check-legacy-payment-lock.ts`
- `backend/scripts/ci/check-no-raw-vpa-logs.ts`
- `backend/scripts/ci/check-paid-writes.ts`
- `backend/scripts/ci/check-paymentintent-transitions.ts`
- `backend/scripts/ci/check-paymentstatus-canonical.ts`
- `backend/scripts/ci/check-reservedstock-underflow.ts`
- `backend/scripts/ci/check-upi-verify-safety.ts`
- `backend/scripts/ci/check-webhook-safety.ts`
- `backend/scripts/clear_verification_otps.js`
- `backend/scripts/collect-baseline-metrics.js`
- `backend/scripts/create-text-index.js`
- `backend/scripts/createDeliveryBoyTestAccount.ts`
- `backend/scripts/createNewDeliveryUser.ts`
- `backend/scripts/createTestDeliveryBoy.ts`
- `backend/scripts/create_pending_user.js`
- `backend/scripts/daily-verification.js`
- `backend/scripts/debug-charan-delivery.ts`
- `backend/scripts/delete-broken-products.ts`
- `backend/scripts/delete_pending_user_by_id.js`
- `backend/scripts/email_removal_safety_check.sh`
- `backend/scripts/fix-delivery-boy-availability.ts`
- `backend/scripts/fix-images.ts`
- `backend/scripts/fixProductSchema.ts`
- `backend/scripts/genToken.ts`
- `backend/scripts/importPincodes.ts`
- `backend/scripts/insert_test_verification_otp.js`
- `backend/scripts/inspect-images.ts`
- `backend/scripts/list_verification_otps.js`
- `backend/scripts/migrate-images.ts`
- `backend/scripts/migrate-logs.ts`
- `backend/scripts/migrateProductImages.ts`
- `backend/scripts/migrations/06_fix_email_indexes.js`
- `backend/scripts/migrations/07_add_idempotency_fields.js`
- `backend/scripts/migrations/08_backfill_cart_hashes.js`
- `backend/scripts/processFullPincodes.ts`
- `backend/scripts/processIndiaP incodesCSV.ts`
- `backend/scripts/rebuild-images.ts`
- `backend/scripts/reindex-algolia.ts`
- `backend/scripts/restore-images.ts`
- `backend/scripts/rollback-idempotency-deployment.js`
- `backend/scripts/rollback/README.md`
- `backend/scripts/rollback/rollback-admin-assignment.js`
- `backend/scripts/rollback/rollback-atomic-finalization.js`
- `backend/scripts/rollback/rollback-gateway-creation.js`
- `backend/scripts/rollback/rollback-phase1-schema.js`
- `backend/scripts/rollback/rollback-phase2-code.sh`
- `backend/scripts/rollback/rollback-phase3-enforcement.js`
- `backend/scripts/rollback/test-rollback-procedures.sh`
- `backend/scripts/seed-qa-users.ts`
- `backend/scripts/seedCoupons.ts`
- `backend/scripts/seedFullPincodesDB.ts`
- `backend/scripts/seedPincodes.ts`
- `backend/scripts/seedPincodesFromJSON.ts`
- `backend/scripts/seedProducts.ts`
- `backend/scripts/seedProductsWithDescriptions.ts`
- `backend/scripts/test-jwt-validation-runtime.js`
- `backend/scripts/test-jwt-validation.js`
- `backend/scripts/testDeliveryLogin.ts`
- `backend/scripts/testPassword.ts`
- `backend/scripts/testTokenRefresh.ts`
- `backend/scripts/test_api_debug.ts`
- `backend/scripts/test_network_debug.ts`
- `backend/scripts/test_post_debug.ts`
- `backend/scripts/verification/README.md`
- `backend/scripts/verify-admin-assignment.js`
- `backend/scripts/verify-atomic-finalization.js`
- `backend/scripts/verify-gateway-creation.js`
- `backend/scripts/verify-idempotency-deployment.js`
- `backend/scripts/verify-no-duplicate-orders.js`
- `backend/scripts/verify-performance.js`
- `backend/scripts/verify_email_safety.sh`
- `backend/server.log`
- `backend/setup-mongodb-replica-set.sh`
- `backend/src/.DS_Store`
- `backend/src/@types/uuid/index.d.ts`
- `backend/src/__tests__/experimentHardening.validation.test.ts`
- `backend/src/__tests__/integration/customerTrackingProjection.integration.test.ts`
- `backend/src/__tests__/integration/deliveryKycReview.integration.test.ts`
- `backend/src/__tests__/integration/payment-flow.test.ts`
- `backend/src/__tests__/integration/performance-validation.test.ts`
- `backend/src/__tests__/integration/reviewsRouteMounted.integration.test.ts`
- `backend/src/__tests__/integration/route-registration.test.ts`
- `backend/src/__tests__/integration/routes-wiring.test.ts`
- `backend/src/__tests__/integration/security-verification.test.ts`
- `backend/src/__tests__/reviewHelpers.test.ts`
- `backend/src/__tests__/reviewService.test.ts`
- `backend/src/__tests__/reviewValidation.test.ts`
- `backend/src/__tests__/reviewsAPI.test.ts`
- `backend/src/app.ts`
- `backend/src/config/autoOpenApi.ts`
- `backend/src/config/database.ts`
- `backend/src/config/deliveryFeeConfig.ts`
- `backend/src/config/env.ts`
- `backend/src/config/oauth.ts`
- `backend/src/config/queueRedis.ts`
- `backend/src/config/razorpay.ts`
- `backend/src/config/redis.ts`
- `backend/src/config/serviceablePincodes.ts`
- `backend/src/config/socketRedisAdapter.ts`
- `backend/src/config/validateEnv.ts`
- `backend/src/controllers/__tests__/lowStockNotificationController.test.ts`
- `backend/src/controllers/adminController.ts`
- `backend/src/controllers/cardValidationController.ts`
- `backend/src/controllers/cartController.ts`
- `backend/src/controllers/deliveryAuthController.ts`
- `backend/src/controllers/deliveryController.ts`
- `backend/src/controllers/deliveryKycController.ts`
- `backend/src/controllers/deliveryPersonnelController.ts`
- `backend/src/controllers/enhancedDeliveryFeeController.ts`
- `backend/src/controllers/experimentController.ts`
- `backend/src/controllers/locationController.ts`
- `backend/src/controllers/lowStockNotificationController.ts`
- `backend/src/controllers/metricsController.ts`
- `backend/src/controllers/orderAssignmentController.ts`
- `backend/src/controllers/personalizedSearchController.ts`
- `backend/src/controllers/pincodeController.ts`
- `backend/src/controllers/productController.js`
- `backend/src/controllers/riderWalletController.ts`
- `backend/src/controllers/semanticSearchController.ts`
- `backend/src/controllers/supportRequestController.ts`
- `backend/src/controllers/versionController.ts`
- `backend/src/controllers/videoController.ts`
- `backend/src/controllers/voiceController.ts`
- `backend/src/controllers/voiceCorrectionController.ts`
- `backend/src/createApp.ts`
- `backend/src/docs/reviews-database-setup.md`
- `backend/src/docs/reviews-implementation-guide.md`
- `backend/src/docs/reviews-implementation-summary.md`
- `backend/src/domains/cart/controllers/CartController.ts`
- `backend/src/domains/cart/repositories/CartRepository.ts`
- `backend/src/domains/cart/repositories/ProductRepository.ts`
- `backend/src/domains/cart/services/CartService.ts`
- `backend/src/domains/cart/types/CartTypes.ts`
- `backend/src/domains/cart/utils/CartUtils.ts`
- `backend/src/domains/catalog/__tests__/products.integration.test.ts`
- `backend/src/domains/catalog/controllers/debugController.ts`
- `backend/src/domains/catalog/controllers/productController.ts`
- `backend/src/domains/catalog/controllers/productController.ts.bak`
- `backend/src/domains/catalog/controllers/searchController.ts`
- `backend/src/domains/catalog/routes/products.ts`
- `backend/src/domains/catalog/routes/products.ts.bak`
- `backend/src/domains/catalog/routes/search.ts`
- `backend/src/domains/communication/controllers/bulkNotificationController.ts`
- `backend/src/domains/communication/controllers/devNotificationController.ts`
- `backend/src/domains/communication/controllers/devNotificationDemoController.ts`
- `backend/src/domains/communication/controllers/devNotificationTestController.ts`
- `backend/src/domains/communication/controllers/notificationAnalyticsController.ts`
- `backend/src/domains/communication/controllers/notificationController.ts`
- `backend/src/domains/communication/routes/bulkNotifications.ts`
- `backend/src/domains/communication/routes/devNotifications.ts`
- `backend/src/domains/communication/routes/notifications.ts`
- `backend/src/domains/communication/services/__tests__/auditLogger.test.ts`
- `backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts`
- `backend/src/domains/communication/services/auditLogger.ts`
- `backend/src/domains/communication/services/bulkDispatcher.ts`
- `backend/src/domains/communication/services/channelRouter.ts`
- `backend/src/domains/communication/services/deliveryTracker.ts`
- `backend/src/domains/communication/services/mailService.ts`
- `backend/src/domains/communication/services/notificationHealthService.ts`
- `backend/src/domains/communication/services/notificationOrchestrator.ts`
- `backend/src/domains/communication/services/notificationRecoveryManager.ts`
- `backend/src/domains/communication/services/notificationService.ts`
- `backend/src/domains/communication/services/notificationWriter.ts`
- `backend/src/domains/communication/services/priorityEngine.ts`
- `backend/src/domains/communication/services/pushGateway.ts`
- `backend/src/domains/communication/services/pushReceiptWorker.ts`
- `backend/src/domains/communication/services/pushRetryWorker.ts`
- `backend/src/domains/communication/services/socketEmitter.ts`
- `backend/src/domains/communication/services/unreadCountCache.ts`
- `backend/src/domains/communication/templates/notificationTemplates.ts`
- `backend/src/domains/delivery/__tests__/joinRoomRateLimiter.test.ts`
- `backend/src/domains/delivery/enums/FailureReason.ts`
- `backend/src/domains/delivery/services/__tests__/deliverySocketEmitter.test.ts`
- `backend/src/domains/delivery/services/autoAssignmentRunner.ts`
- `backend/src/domains/delivery/services/autoAssignmentService.ts`
- `backend/src/domains/delivery/services/deliverySocketEmitter.ts`
- `backend/src/domains/delivery/utils/__tests__/allowedActions.pbt.test.ts`
- `backend/src/domains/delivery/utils/allowedActions.ts`
- `backend/src/domains/events/BaseEvent.ts`
- `backend/src/domains/events/account.events.ts`
- `backend/src/domains/events/delivery.events.ts`
- `backend/src/domains/events/eventBus.ts`
- `backend/src/domains/events/eventId.ts`
- `backend/src/domains/events/order.events.ts`
- `backend/src/domains/events/outboxDispatcher.ts`
- `backend/src/domains/events/payment.events.ts`
- `backend/src/domains/events/promo.events.ts`
- `backend/src/domains/finance/FINANCE_HEALTH.md`
- `backend/src/domains/finance/FINANCE_TRUTH.md`
- `backend/src/domains/finance/controllers/internalFinanceHealth.controller.ts`
- `backend/src/domains/finance/controllers/internalFinanceReports.controller.ts`
- `backend/src/domains/finance/controllers/paymentController.ts`
- `backend/src/domains/finance/controllers/razorpayController.ts`
- `backend/src/domains/finance/controllers/upiController.ts`
- `backend/src/domains/finance/controllers/webhookController.ts`
- `backend/src/domains/finance/financeMetrics.ts`
- `backend/src/domains/finance/routes/paymentRoutes.ts`
- `backend/src/domains/finance/services/financeHealthService.ts`
- `backend/src/domains/finance/services/financeReportsService.ts`
- `backend/src/domains/finance/services/gstReportService.ts`
- `backend/src/domains/identity/__tests__/auth.integration.test.ts`
- `backend/src/domains/identity/controllers/authController.ts`
- `backend/src/domains/identity/controllers/userController.ts`
- `backend/src/domains/identity/routes/auth.ts`
- `backend/src/domains/identity/routes/user.ts`
- `backend/src/domains/invoice/__tests__/invoice.test.ts`
- `backend/src/domains/invoice/routes/invoice.routes.ts`
- `backend/src/domains/invoice/services/invoiceService.ts`
- `backend/src/domains/invoice/services/packingSlipGenerator.ts`
- `backend/src/domains/invoice/services/pdfGenerator.ts`
- `backend/src/domains/media/providers/CloudinaryProvider.ts`
- `backend/src/domains/media/services/MediaImageService.ts`
- `backend/src/domains/media/services/MediaVideoService.ts`
- `backend/src/domains/media/types/MediaImageTypes.ts`
- `backend/src/domains/notifications/services/notificationService.ts`
- `backend/src/domains/operations/controllers/adminAssignmentController.ts`
- `backend/src/domains/operations/controllers/deliveryOrderController.ts`
- `backend/src/domains/operations/controllers/orderController.ts`
- `backend/src/domains/operations/services/__tests__/adminAssignment.test.ts`
- `backend/src/domains/operations/services/__tests__/adminAssignmentRace.test.ts`
- `backend/src/domains/operations/services/__tests__/cartHash.test.ts`
- `backend/src/domains/operations/services/__tests__/gstCalculation.test.ts`
- `backend/src/domains/operations/services/__tests__/orderFlowRace.test.ts`
- `backend/src/domains/operations/services/__tests__/stockMonitoring.integration.test.ts`
- `backend/src/domains/operations/services/__tests__/stockMonitoring.unit.test.ts`
- `backend/src/domains/operations/services/adminAssignmentConsumer.ts`
- `backend/src/domains/operations/services/adminAssignmentService.ts`
- `backend/src/domains/operations/services/deliveryPartnerLoadService.ts`
- `backend/src/domains/operations/services/orderBuilder.ts`
- `backend/src/domains/orders/enums/OrderStatus.ts`
- `backend/src/domains/orders/services/inventoryReservationService.ts`
- `backend/src/domains/orders/services/inventoryReservationSweeper.ts`
- `backend/src/domains/orders/services/inventoryService.ts`
- `backend/src/domains/orders/services/orderEventBroadcaster.ts`
- `backend/src/domains/orders/services/orderEventPublisher.ts`
- `backend/src/domains/orders/services/orderStateService.ts`
- `backend/src/domains/orders/services/orderTimeline.ts`
- `backend/src/domains/payments/CHECKOUT_UX_AUDIT.md`
- `backend/src/domains/payments/CHECKOUT_UX_DESIGN.md`
- `backend/src/domains/payments/FINAL_VERIFICATION_REPORT.md`
- `backend/src/domains/payments/INCIDENT_PLAYBOOKS.md`
- `backend/src/domains/payments/PRODUCTION_READINESS.md`
- `backend/src/domains/payments/README.md`
- `backend/src/domains/payments/REFUNDS.md`
- `backend/src/domains/payments/ROUTE_WIRING_VERIFICATION.md`
- `backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts`
- `backend/src/domains/payments/adapters/PaymentGatewayAdapter.ts`
- `backend/src/domains/payments/adapters/RazorpayAdapter.ts`
- `backend/src/domains/payments/config/alerting-rules.md`
- `backend/src/domains/payments/config/killSwitches.ts`
- `backend/src/domains/payments/controllers/internalRefunds.controller.ts`
- `backend/src/domains/payments/controllers/metricsController.ts`
- `backend/src/domains/payments/controllers/paymentIntents.controller.ts`
- `backend/src/domains/payments/controllers/paymentRecovery.controller.ts`
- `backend/src/domains/payments/controllers/paymentRecoveryExecute.controller.ts`
- `backend/src/domains/payments/controllers/paymentRecoverySuggestion.controller.ts`
- `backend/src/domains/payments/controllers/paymentStatus.controller.ts`
- `backend/src/domains/payments/controllers/paymentVerification.controller.ts`
- `backend/src/domains/payments/controllers/paymentsReconciliation.controller.ts`
- `backend/src/domains/payments/controllers/verificationController.ts`
- `backend/src/domains/payments/controllers/webhooks.controller.ts`
- `backend/src/domains/payments/middleware/__tests__/webhookAuth.test.ts`
- `backend/src/domains/payments/middleware/webhookAuth.ts`
- `backend/src/domains/payments/models/DailyReconciliationSummary.ts`
- `backend/src/domains/payments/models/LedgerEntry.ts`
- `backend/src/domains/payments/models/PaymentIntent.ts`
- `backend/src/domains/payments/models/PaymentRecoveryAudit.ts`
- `backend/src/domains/payments/models/PaymentRecoveryExecutionAudit.ts`
- `backend/src/domains/payments/models/ReconciliationAuditLog.ts`
- `backend/src/domains/payments/models/ReconciliationReport.ts`
- `backend/src/domains/payments/models/ReconciliationRun.ts`
- `backend/src/domains/payments/models/RefundRequest.ts`
- `backend/src/domains/payments/models/WebhookEventInbox.ts`
- `backend/src/domains/payments/recoveryExecution/guards.ts`
- `backend/src/domains/payments/recoveryExecution/recoveryExecutionService.ts`
- `backend/src/domains/payments/recoveryExecution/types.ts`
- `backend/src/domains/payments/recoverySuggestions/paymentRecoverySuggestionService.ts`
- `backend/src/domains/payments/recoverySuggestions/suggestionRules.ts`
- `backend/src/domains/payments/recoverySuggestions/types.ts`
- `backend/src/domains/payments/refunds/refundService.ts`
- `backend/src/domains/payments/routes/__tests__/manual-route-test.md`
- `backend/src/domains/payments/routes/__tests__/route-wiring.test.ts`
- `backend/src/domains/payments/routes/__tests__/routes.integration.test.ts`
- `backend/src/domains/payments/routes/internalPaymentsVerification.ts`
- `backend/src/domains/payments/routes/paymentIntents.routes.ts`
- `backend/src/domains/payments/routes/paymentStatus.routes.ts`
- `backend/src/domains/payments/routes/payments.routes.ts`
- `backend/src/domains/payments/routes/webhooks.routes.ts`
- `backend/src/domains/payments/services/__tests__/atomicFinalization.test.ts`
- `backend/src/domains/payments/services/__tests__/gatewayCreation.test.ts`
- `backend/src/domains/payments/services/__tests__/gatewayRace.test.ts`
- `backend/src/domains/payments/services/__tests__/paymentMetricsService.test.ts`
- `backend/src/domains/payments/services/ledgerService.ts`
- `backend/src/domains/payments/services/orderPaymentFinalizer.ts`
- `backend/src/domains/payments/services/paymentHealthService.ts`
- `backend/src/domains/payments/services/paymentIntentService.ts`
- `backend/src/domains/payments/services/paymentIntentStateMachine.ts`
- `backend/src/domains/payments/services/paymentMetricsService.ts`
- `backend/src/domains/payments/services/paymentReconciliationService.ts`
- `backend/src/domains/payments/services/paymentRecoveryService.ts`
- `backend/src/domains/payments/services/paymentVerificationFacade.ts`
- `backend/src/domains/payments/services/paymentsReconciliationService.ts`
- `backend/src/domains/payments/services/reconciliation/__tests__/concurrencyLimiter.test.ts`
- `backend/src/domains/payments/services/reconciliation/__tests__/fixEngine.test.ts`
- `backend/src/domains/payments/services/reconciliation/__tests__/getAuditLogsForOrder.test.ts`
- `backend/src/domains/payments/services/reconciliation/__tests__/idempotencyAuditor.test.ts`
- `backend/src/domains/payments/services/reconciliation/__tests__/ledgerConsistencyScanner.test.ts`
- `backend/src/domains/payments/services/reconciliation/__tests__/razorpayStatusCache.test.ts`
- `backend/src/domains/payments/services/reconciliation/__tests__/reconciliationAlertService.test.ts`
- `backend/src/domains/payments/services/reconciliation/__tests__/reconciliationIntegration.test.ts`
- `backend/src/domains/payments/services/reconciliation/__tests__/reconciliationOrchestrator.test.ts`
- `backend/src/domains/payments/services/reconciliation/__tests__/reconciliationReportService.test.ts`
- `backend/src/domains/payments/services/reconciliation/__tests__/zombieRecoveryScanner.test.ts`
- `backend/src/domains/payments/services/reconciliation/concurrencyLimiter.ts`
- `backend/src/domains/payments/services/reconciliation/fixEngine.ts`
- `backend/src/domains/payments/services/reconciliation/idempotencyAuditor.ts`
- `backend/src/domains/payments/services/reconciliation/index.ts`
- `backend/src/domains/payments/services/reconciliation/ledgerConsistencyScanner.ts`
- `backend/src/domains/payments/services/reconciliation/razorpayStatusCache.ts`
- `backend/src/domains/payments/services/reconciliation/reconciliationAlertService.ts`
- `backend/src/domains/payments/services/reconciliation/reconciliationOrchestrator.ts`
- `backend/src/domains/payments/services/reconciliation/reconciliationReportService.ts`
- `backend/src/domains/payments/services/reconciliation/zombieRecoveryScanner.ts`
- `backend/src/domains/payments/services/refundReconciliationService.ts`
- `backend/src/domains/payments/services/stuckPaymentScanner.ts`
- `backend/src/domains/payments/services/webhookProcessor.ts`
- `backend/src/domains/payments/types.ts`
- `backend/src/domains/payments/verification/errors.ts`
- `backend/src/domains/payments/verification/razorpayReadonlyClient.ts`
- `backend/src/domains/payments/verification/razorpayVerificationService.ts`
- `backend/src/domains/payments/verification/types.ts`
- `backend/src/domains/products/services/productSocketEmitter.ts`
- `backend/src/domains/routes/routeLifecycleService.ts`
- `backend/src/domains/search/repositories/ProductSearchRepository.ts`
- `backend/src/domains/search/services/SearchService.ts`
- `backend/src/domains/search/types/SearchTypes.ts`
- `backend/src/domains/security/controllers/mobileVerifyController.ts`
- `backend/src/domains/security/controllers/otpController.ts`
- `backend/src/domains/security/routes/mobileVerifyRoutes.ts`
- `backend/src/domains/security/routes/otpRoutes.ts`
- `backend/src/domains/tracking/__tests__/customerLocationFanout.test.ts`
- `backend/src/domains/tracking/customerLocationFanout.ts`
- `backend/src/domains/tracking/phase2/fsm.ts`
- `backend/src/domains/tracking/phase2/privacy.ts`
- `backend/src/domains/tracking/phase2/smoothing.ts`
- `backend/src/domains/tracking/phase2/types.ts`
- `backend/src/domains/tracking/phase3/eta.ts`
- `backend/src/domains/tracking/phase3/slaRisk.ts`
- `backend/src/domains/tracking/phase5/incidents/detect.ts`
- `backend/src/domains/tracking/phase5/incidents/playbooks.ts`
- `backend/src/domains/tracking/phase5/incidents/store.ts`
- `backend/src/domains/tracking/phase5/incidents/taxonomy.ts`
- `backend/src/domains/tracking/phase5/incidents/types.ts`
- `backend/src/domains/tracking/phase6/escalationEngine.ts`
- `backend/src/domains/tracking/phase6/escalationRunner.ts`
- `backend/src/domains/tracking/phase6/incidentsTimelineStore.ts`
- `backend/src/domains/tracking/phase6/oncallPolicyStore.ts`
- `backend/src/domains/tracking/phase6/oncallScheduleStore.ts`
- `backend/src/domains/tracking/phase6/sloSnapshots.ts`
- `backend/src/domains/tracking/phase6/types.ts`
- `backend/src/domains/tracking/phase7/generateInsights.ts`
- `backend/src/domains/tracking/phase7/offlineRunner.ts`
- `backend/src/domains/tracking/phase7/store.ts`
- `backend/src/domains/tracking/phase7/types.ts`
- `backend/src/domains/tracking/services/etaCalculator.ts`
- `backend/src/domains/tracking/services/trackingHotStore.ts`
- `backend/src/domains/tracking/services/trackingKillSwitch.ts`
- `backend/src/domains/tracking/services/trackingProjectionStore.ts`
- `backend/src/domains/tracking/services/trackingRateLimit.ts`
- `backend/src/domains/tracking/services/trackingValidation.ts`
- `backend/src/domains/tracking/stream/locationSampleV1.ts`
- `backend/src/domains/tracking/stream/trackingEventStream.ts`
- `backend/src/domains/tracking/workers/trackingProjectionWorker.ts`
- `backend/src/domains/upi/controllers/upiVerificationController.ts`
- `backend/src/domains/upi/services/upiVerificationProvider.ts`
- `backend/src/domains/uploads/README.md`
- `backend/src/domains/uploads/controllers/imageUploadController.ts`
- `backend/src/domains/uploads/controllers/uploadController.ts`
- `backend/src/domains/uploads/controllers/videoUploadController.ts`
- `backend/src/domains/uploads/routes/uploads.ts`
- `backend/src/domains/user/repositories/CartRepository.ts`
- `backend/src/domains/user/repositories/NotificationRepository.ts`
- `backend/src/domains/user/repositories/OrderRepository.ts`
- `backend/src/domains/user/repositories/OtpRepository.ts`
- `backend/src/domains/user/repositories/PaymentRepository.ts`
- `backend/src/domains/user/repositories/PendingUserRepository.ts`
- `backend/src/domains/user/repositories/UserRepository.ts`
- `backend/src/domains/user/services/UserAccountService.ts`
- `backend/src/domains/user/services/UserAddressService.ts`
- `backend/src/domains/user/services/UserProfileService.ts`
- `backend/src/examples/reviewsUsageExample.ts`
- `backend/src/index.ts`
- `backend/src/jobs/createQdrantCollection.ts`
- `backend/src/jobs/dailySettlementJob.ts`
- `backend/src/jobs/deliveryResetJob.ts`
- `backend/src/jobs/experimentMonitorJob.ts`
- `backend/src/jobs/generateEmbeddings.ts`
- `backend/src/jobs/promoNotificationJob.ts`
- `backend/src/jobs/rankingJob.ts`
- `backend/src/jobs/uploadToQdrant.ts`
- `backend/src/jobs/videoCleanupJob.ts`
- `backend/src/middleware/__tests__/rateLimiter.test.ts`
- `backend/src/middleware/auditLog.ts`
- `backend/src/middleware/auth.ts`
- `backend/src/middleware/cache.ts`
- `backend/src/middleware/deprecatedRoute.ts`
- `backend/src/middleware/errorHandler.ts`
- `backend/src/middleware/idempotency.ts`
- `backend/src/middleware/observability.ts`
- `backend/src/middleware/rateLimiter.ts`
- `backend/src/middleware/razorpayWebhook.ts`
- `backend/src/middleware/reviewAuth.ts`
- `backend/src/middleware/reviewValidation.ts`
- `backend/src/middleware/security.ts`
- `backend/src/models/AuditLog.ts`
- `backend/src/models/BulkNotificationJob.ts`
- `backend/src/models/Cart.ts`
- `backend/src/models/CodCollection.ts`
- `backend/src/models/Coupon.ts`
- `backend/src/models/DeliveryAttempt.ts`
- `backend/src/models/DeliveryBoy.ts`
- `backend/src/models/DeliveryEarning.ts`
- `backend/src/models/DeliverySocketEvent.ts`
- `backend/src/models/DeviceToken.ts`
- `backend/src/models/Experiment.ts`
- `backend/src/models/InventoryAdjustment.ts`
- `backend/src/models/InventoryReservation.ts`
- `backend/src/models/InvoiceCounter.ts`
- `backend/src/models/LowStockNotification.ts`
- `backend/src/models/Notification.ts`
- `backend/src/models/NotificationAudit.ts`
- `backend/src/models/NotificationHealthSnapshot.ts`
- `backend/src/models/Order.ts`
- `backend/src/models/OrderEvent.ts`
- `backend/src/models/Otp.ts`
- `backend/src/models/OutboxEvent.ts`
- `backend/src/models/Payment.ts`
- `backend/src/models/PendingDeletion.ts`
- `backend/src/models/PendingUser.ts`
- `backend/src/models/Pincode.ts`
- `backend/src/models/ProcessedEvent.ts`
- `backend/src/models/Product.ts`
- `backend/src/models/ProductClick.ts`
- `backend/src/models/ProductVersion.ts`
- `backend/src/models/PushReceipt.ts`
- `backend/src/models/PushRetry.ts`
- `backend/src/models/Review.ts`
- `backend/src/models/RiderWallet.ts`
- `backend/src/models/Route.ts`
- `backend/src/models/SettlementHistory.ts`
- `backend/src/models/SupportRequest.ts`
- `backend/src/models/TemporaryUpload.ts`
- `backend/src/models/User.ts`
- `backend/src/models/UserCategoryPreference.ts`
- `backend/src/models/UserDeviceToken.ts`
- `backend/src/models/UserPreference.ts`
- `backend/src/models/UserSession.ts`
- `backend/src/models/VideoRegistry.ts`
- `backend/src/models/VoiceCorrection.ts`
- `backend/src/models/VoiceMetrics.ts`
- `backend/src/models/WalletTransaction.ts`
- `backend/src/models/__tests__/DeviceToken.property.test.ts`
- `backend/src/models/__tests__/LowStockNotification.test.ts`
- `backend/src/models/__tests__/NotificationAudit.test.ts`
- `backend/src/models/__tests__/Product.video.test.ts`
- `backend/src/models/__tests__/videoModels.test.ts`
- `backend/src/ops/opsMetrics.ts`
- `backend/src/queues/alerts.ts`
- `backend/src/queues/dashboard.ts`
- `backend/src/queues/fallbackBuffer.ts`
- `backend/src/queues/metrics.ts`
- `backend/src/queues/processors/clickProcessor.ts`
- `backend/src/queues/processors/correctionProcessor.ts`
- `backend/src/queues/processors/syncProcessor.ts`
- `backend/src/queues/queueManager.ts`
- `backend/src/queues/types.ts`
- `backend/src/queues/utils/errorClassifier.ts`
- `backend/src/queues/utils/idempotency.ts`
- `backend/src/queues/utils/jobLogger.ts`
- `backend/src/queues/workerManager.ts`
- `backend/src/routes/__tests__/adminSocketStats.test.ts`
- `backend/src/routes/admin.ts`
- `backend/src/routes/adminOps.ts`
- `backend/src/routes/adminTracking.ts`
- `backend/src/routes/adminTrackingEscalations.ts`
- `backend/src/routes/adminTrackingLearning.ts`
- `backend/src/routes/adminTrackingOncall.ts`
- `backend/src/routes/cart.ts`
- `backend/src/routes/coupons.ts`
- `backend/src/routes/debugDbTest.ts`
- `backend/src/routes/deliveryAuth.ts`
- `backend/src/routes/deliveryFee.ts`
- `backend/src/routes/deliveryPersonnel.ts`
- `backend/src/routes/enhancedDeliveryFeeRoutes.ts`
- `backend/src/routes/experimentPublicRoutes.ts`
- `backend/src/routes/experimentRoutes.ts`
- `backend/src/routes/featureFlagsApi.ts`
- `backend/src/routes/internalFinanceReports.ts`
- `backend/src/routes/internalNotificationHealth.ts`
- `backend/src/routes/internalPaymentHealth.ts`
- `backend/src/routes/internalPaymentRecoveryExecute.ts`
- `backend/src/routes/internalPaymentRecoverySuggestion.ts`
- `backend/src/routes/internalPaymentsReconciliation.ts`
- `backend/src/routes/internalPaymentsRecovery.ts`
- `backend/src/routes/internalRefunds.ts`
- `backend/src/routes/internalTracking.ts`
- `backend/src/routes/locationRoutes.ts`
- `backend/src/routes/metricsApi.ts`
- `backend/src/routes/metricsRoutes.ts`
- `backend/src/routes/orderTracking.ts`
- `backend/src/routes/orders.ts`
- `backend/src/routes/personalizedSearchRoutes.ts`
- `backend/src/routes/pincodeRoutes.ts`
- `backend/src/routes/queueAdmin.ts`
- `backend/src/routes/queueMetrics.ts`
- `backend/src/routes/reviews.ts`
- `backend/src/routes/semanticSearchRoutes.ts`
- `backend/src/routes/support.ts`
- `backend/src/routes/upi.ts`
- `backend/src/routes/voiceCorrectionRoutes.ts`
- `backend/src/routes/voiceMetricsLog.ts`
- `backend/src/routes/voiceRoutes.ts`
- `backend/src/scripts/MEDIA_PIPELINE_README.md`
- `backend/src/scripts/addMrpToProducts.ts`
- `backend/src/scripts/addProductWithExternalImages.ts`
- `backend/src/scripts/addProductsForAllCategories.ts`
- `backend/src/scripts/analyzeDatabase.ts`
- `backend/src/scripts/analyzeInvalidProducts.ts`
- `backend/src/scripts/bootstrapDevAdmin.ts`
- `backend/src/scripts/checkAndUpdateAllProducts.ts`
- `backend/src/scripts/checkDeliveryAccounts.ts`
- `backend/src/scripts/cleanupInvalidProducts.ts`
- `backend/src/scripts/clusterRouteAudit.ts`
- `backend/src/scripts/clusteringDebug.ts`
- `backend/src/scripts/createDeliveryBoy.ts`
- `backend/src/scripts/createTestAutoDeliveryBoys.ts`
- `backend/src/scripts/createTestDeliveryAccount.ts`
- `backend/src/scripts/deleteAllProducts.ts`
- `backend/src/scripts/deleteAllUsers.ts`
- `backend/src/scripts/fix-addresses.ts`
- `backend/src/scripts/hubTest.ts`
- `backend/src/scripts/importPincodes.ts`
- `backend/src/scripts/initializeReviewsDatabase.ts`
- `backend/src/scripts/mediaGenerator.ts`
- `backend/src/scripts/mediaValidator.ts`
- `backend/src/scripts/migrateInvalidCategories.ts`
- `backend/src/scripts/migrations/01_enhance_users.ts`
- `backend/src/scripts/migrations/02_enhance_products.ts`
- `backend/src/scripts/migrations/03_enhance_orders.ts`
- `backend/src/scripts/migrations/04_enhance_deliveryboys.ts`
- `backend/src/scripts/migrations/05_enhance_payments.ts`
- `backend/src/scripts/migrations/06_enforce_unique_user_phone_index.ts`
- `backend/src/scripts/migrations/RUN_ALL_MIGRATIONS.ts`
- `backend/src/scripts/migrations/backfillUserDeviceTokens.ts`
- `backend/src/scripts/outlierCVRPTest.ts`
- `backend/src/scripts/outlierHubTest.ts`
- `backend/src/scripts/outlierTest.ts`
- `backend/src/scripts/regeocode_missing_addresses.ts`
- `backend/src/scripts/removeAllProducts.ts`
- `backend/src/scripts/restoreDeletedDeliveryUsers.ts`
- `backend/src/scripts/seedBulkProducts.ts`
- `backend/src/scripts/seedBulkProductsEnhanced.ts`
- `backend/src/scripts/seedLocalCustomer.ts`
- `backend/src/scripts/seedLocalTest.ts`
- `backend/src/scripts/syncDeliveryBoysToUsers.ts`
- `backend/src/scripts/testMediaPipeline.ts`
- `backend/src/scripts/testReviewsDatabase.ts`
- `backend/src/scripts/testTrackingSimulation.ts`
- `backend/src/scripts/updateExistingProductsWithImages.ts`
- `backend/src/scripts/verifyReviewsSetup.ts`
- `backend/src/services/SOCKET_SERVICE_USAGE.md`
- `backend/src/services/__tests__/cacheService.test.ts`
- `backend/src/services/__tests__/cloudinaryService.test.ts`
- `backend/src/services/__tests__/lowStockSocketService.test.ts`
- `backend/src/services/__tests__/notificationService.delivery.test.ts`
- `backend/src/services/__tests__/notificationService.unit.test.ts`
- `backend/src/services/autoTranslateService.ts`
- `backend/src/services/batchAssignmentService.ts`
- `backend/src/services/cacheService.ts`
- `backend/src/services/cacheWarmer.ts`
- `backend/src/services/cloudinaryService.ts`
- `backend/src/services/cvrpRouteAssignmentService.ts`
- `backend/src/services/deliveryEarningService.ts`
- `backend/src/services/deliveryFailureService.ts`
- `backend/src/services/deliveryFeeService.ts`
- `backend/src/services/deliveryService.ts`
- `backend/src/services/embeddingCache.ts`
- `backend/src/services/embeddingService.ts`
- `backend/src/services/experimentHardeningService.ts`
- `backend/src/services/experimentService.ts`
- `backend/src/services/geofenceService.ts`
- `backend/src/services/hubAssignmentService.ts`
- `backend/src/services/hybridRankingService.ts`
- `backend/src/services/imageService.ts`
- `backend/src/services/liveLocationStore.ts`
- `backend/src/services/lowStockSocketService.ts`
- `backend/src/services/metricsService.ts`
- `backend/src/services/notificationService.ts`
- `backend/src/services/pincodeValidator.ts`
- `backend/src/services/popularityService.ts`
- `backend/src/services/preferenceService.ts`
- `backend/src/services/qdrantClient.ts`
- `backend/src/services/queryRewriteService.ts`
- `backend/src/services/reviewService.ts`
- `backend/src/services/riderWalletService.ts`
- `backend/src/services/routeAssignmentService.ts`
- `backend/src/services/routeAutoScheduler.ts`
- `backend/src/services/routeCancellationHandler.ts`
- `backend/src/services/routeOptimizer.ts`
- `backend/src/services/routePlaybackService.ts`
- `backend/src/services/searchFallbackService.ts`
- `backend/src/services/searchService.ts`
- `backend/src/services/serviceRegistry.ts`
- `backend/src/services/sessionService.ts`
- `backend/src/services/smartAssignmentService.ts`
- `backend/src/services/socketService.ts`
- `backend/src/services/stockMonitorService.ts`
- `backend/src/services/vectorSearchService.ts`
- `backend/src/services/versionService.ts`
- `backend/src/services/videoService.ts`
- `backend/src/services/voiceCorrectionService.ts`
- `backend/src/tests/deliveryFeeService.test.ts`
- `backend/src/tests/setup.ts`
- `backend/src/types/compression.d.ts`
- `backend/src/types/image.d.ts`
- `backend/src/types/index.ts`
- `backend/src/types/resend.d.ts`
- `backend/src/types/reviews.ts`
- `backend/src/types/uuid.d.ts`
- `backend/src/utils/PushNotificationService.ts`
- `backend/src/utils/__tests__/dbHelpers.test.ts`
- `backend/src/utils/__tests__/notificationParser.property.test.ts`
- `backend/src/utils/__tests__/notificationParser.test.ts`
- `backend/src/utils/__tests__/notificationSerializer.property.test.ts`
- `backend/src/utils/__tests__/notificationSerializer.test.ts`
- `backend/src/utils/__tests__/razorpay.test.ts`
- `backend/src/utils/__tests__/structuredLogger.test.ts`
- `backend/src/utils/authoritativePincodeResolver.ts`
- `backend/src/utils/base64.ts`
- `backend/src/utils/cardValidation.ts`
- `backend/src/utils/cosineSimilarity.ts`
- `backend/src/utils/database.ts`
- `backend/src/utils/dbHelpers.ts`
- `backend/src/utils/deliveryFeeCalculator.ts`
- `backend/src/utils/distanceCalculator.ts`
- `backend/src/utils/experiment.ts`
- `backend/src/utils/generateCustomerEmail.ts`
- `backend/src/utils/geocoding.ts`
- `backend/src/utils/getSafeEmail.ts`
- `backend/src/utils/imageUtils.ts`
- `backend/src/utils/kalmanFilter.ts`
- `backend/src/utils/locationSmoothing.ts`
- `backend/src/utils/logger.ts`
- `backend/src/utils/maskUpiVpa.ts`
- `backend/src/utils/normalizeProductImages.js`
- `backend/src/utils/notificationParser.ts`
- `backend/src/utils/notificationSerializer.ts`
- `backend/src/utils/pincodeResolver.ts`
- `backend/src/utils/priceCalculator.ts`
- `backend/src/utils/productImageValidation.ts`
- `backend/src/utils/productReadCache.ts`
- `backend/src/utils/razorpay.ts`
- `backend/src/utils/regex.ts`
- `backend/src/utils/reviewHelpers.ts`
- `backend/src/utils/reviewValidation.ts`
- `backend/src/utils/routeUtils.ts`
- `backend/src/utils/safeDoc.ts`
- `backend/src/utils/safeRedis.ts`
- `backend/src/utils/sanitizeUser.ts`
- `backend/src/utils/sendDeliveryOtpEmail.ts`
- `backend/src/utils/sendEmailOTP.ts`
- `backend/src/utils/sendEmailSMTP.ts`
- `backend/src/utils/sms.ts`
- `backend/src/utils/structuredLogger.ts`
- `backend/src/utils/testRedis.ts`
- `backend/src/utils/textUtils.ts`
- `backend/src/utils/voiceCorrectionBackend.ts`
- `backend/src/workers/trackingProjectionWorker.ts`
- `backend/temp_data.json`
- `backend/temp_pincode.json`
- `backend/test-api-response.js`
- `backend/test-app.js`
- `backend/test-cart-invariants.js`
- `backend/test-cart-service-complete.js`
- `backend/test-cart-service.js`
- `backend/test-email.js`
- `backend/test-image-upload.sh`
- `backend/test-login-d1.js`
- `backend/test-order-prices.js`
- `backend/test-otp-flow.js`
- `backend/test-profile-update.js`
- `backend/test-razorpay-connection.js`
- `backend/test-results-after-p0-fixes.log`
- `backend/test-results.log`
- `backend/test-server.ts`
- `backend/test.jpg`
- `backend/test/security/attack-simulation.test.ts`
- `backend/test/security/environment-validation.exploratory.test.ts`
- `backend/tests/address/gps-detection.test.ts`
- `backend/tests/address/manual-entry.test.ts`
- `backend/tests/api/postman/VyaparSetu.postman_collection.json`
- `backend/tests/api/postman/local.postman_environment.json`
- `backend/tests/auth/jwt-validation.test.js`
- `backend/tests/chaos/faultInjection.ts`
- `backend/tests/chaos/mongoDown.chaos.test.ts`
- `backend/tests/chaos/networkLatency.chaos.test.ts`
- `backend/tests/chaos/notificationSelfHealing.chaos.test.ts`
- `backend/tests/chaos/paymentGatewayDelay.chaos.test.ts`
- `backend/tests/chaos/redisTimeout.chaos.test.ts`
- `backend/tests/chaos/webhookDuplication.chaos.test.ts`
- `backend/tests/generated/permutations.generated.test.ts`
- `backend/tests/helpers/auth.ts`
- `backend/tests/helpers/db.ts`
- `backend/tests/helpers/enableMocks.ts`
- `backend/tests/helpers/mocks.ts`
- `backend/tests/helpers/reset.ts`
- `backend/tests/helpers/seed.ts`
- `backend/tests/helpers/testApp.ts`
- `backend/tests/helpers/tokenHelper.ts`
- `backend/tests/integration/adminOrderApiCompatibilityFinal.test.ts`
- `backend/tests/integration/adminRoutes.cvrpRoutes.test.ts`
- `backend/tests/integration/adminTracking.test.ts`
- `backend/tests/integration/adminTrackingIncidents.test.ts`
- `backend/tests/integration/adminTrackingPhase6Oncall.test.ts`
- `backend/tests/integration/adminTrackingPhase7Learning.test.ts`
- `backend/tests/integration/auditLog.test.ts`
- `backend/tests/integration/auth.test.ts`
- `backend/tests/integration/basic.test.ts`
- `backend/tests/integration/cancellationRefund.test.ts`
- `backend/tests/integration/capturedNoStock.test.ts`
- `backend/tests/integration/cart.test.ts`
- `backend/tests/integration/deliveryKyc.test.ts`
- `backend/tests/integration/deliveryLifecycleEarnings.test.ts`
- `backend/tests/integration/deliveryReassignment.test.ts`
- `backend/tests/integration/deliverySocket.integration.test.ts`
- `backend/tests/integration/fullOrderLifecycle.test.ts`
- `backend/tests/integration/internalFinanceHealth.test.ts`
- `backend/tests/integration/internalFinanceReports.test.ts`
- `backend/tests/integration/internalRefunds.test.ts`
- `backend/tests/integration/notification/analyticsController.test.ts`
- `backend/tests/integration/notification/auditLog.test.ts`
- `backend/tests/integration/notification/bulkDispatcher.test.ts`
- `backend/tests/integration/notification/orchestratorFlow.test.ts`
- `backend/tests/integration/notification/pushGateway.test.ts`
- `backend/tests/integration/notification/retryEngine.test.ts`
- `backend/tests/integration/notification/unreadCountCache.test.ts`
- `backend/tests/integration/notificationFeatureFlag.test.ts`
- `backend/tests/integration/notificationSocketIntegration.test.ts`
- `backend/tests/integration/orderRefundVisibility.test.ts`
- `backend/tests/integration/orders.test.ts`
- `backend/tests/integration/otp.test.ts`
- `backend/tests/integration/paymentAuthority.falsePositives.test.ts`
- `backend/tests/integration/paymentAuthority.regression.test.ts`
- `backend/tests/integration/paymentIntents.creation.test.ts`
- `backend/tests/integration/products.test.ts`
- `backend/tests/integration/refundCompletedNotification.integration.test.ts`
- `backend/tests/integration/refundKillSwitch.test.ts`
- `backend/tests/integration/reliability.spec.ts`
- `backend/tests/integration/simple.test.ts`
- `backend/tests/integration/stockMonitoring.test.ts`
- `backend/tests/integration/supportRequests.test.ts`
- `backend/tests/integration/trackingPhase1.test.ts`
- `backend/tests/integration/trackingPhase2.test.ts`
- `backend/tests/integration/trackingPhase3.test.ts`
- `backend/tests/integration/upiPaymentStatusTruth.test.ts`
- `backend/tests/integration/versionControl.test.ts`
- `backend/tests/integration/webhookCapture.idempotency.test.ts`
- `backend/tests/integration/webhookPaymentEvents.test.ts`
- `backend/tests/mocks/cloudinary.ts`
- `backend/tests/mocks/email.ts`
- `backend/tests/mocks/fast2sms.ts`
- `backend/tests/mocks/razorpay.ts`
- `backend/tests/mocks/redis.ts`
- `backend/tests/mocks/twilio.ts`
- `backend/tests/payment/backend-polling.test.ts`
- `backend/tests/property/adminProductsBugCondition.property.test.ts`
- `backend/tests/property/adminProductsPreservation.property.test.ts`
- `backend/tests/property/adminProductsPreservationSimple.property.test.ts`
- `backend/tests/property/cart-invariants.test.ts`
- `backend/tests/property/cartInvariants.property.test.ts`
- `backend/tests/property/cartTotals.property.test.ts`
- `backend/tests/property/deliveryFee.property.test.ts`
- `backend/tests/property/deliverySocket.property.test.ts`
- `backend/tests/property/httpStatusCodeBugCondition.property.test.ts`
- `backend/tests/property/httpStatusCodePreservation.property.test.ts`
- `backend/tests/property/inventoryReservations.property.test.ts`
- `backend/tests/property/networkBindingBugCondition.property.test.ts`
- `backend/tests/property/networkBindingPreservation.property.test.ts`
- `backend/tests/property/notificationIdempotency.property.test.ts`
- `backend/tests/property/notificationLifecycle.property.test.ts`
- `backend/tests/property/orderInvariants.property.test.ts`
- `backend/tests/property/orderStateTransitions.property.test.ts`
- `backend/tests/property/paymentInvariants.property.test.ts`
- `backend/tests/property/productPricing.property.test.ts`
- `backend/tests/property/routeObservation.test.ts`
- `backend/tests/property/unreadCountInvariants.property.test.ts`
- `backend/tests/property/userValidation.property.test.ts`
- `backend/tests/property/versionControl.property.test.ts`
- `backend/tests/property/videoRegistry.property.test.ts`
- `backend/tests/security/authBypass.test.ts`
- `backend/tests/security/idor.test.ts`
- `backend/tests/security/nosqlInjection.test.ts`
- `backend/tests/setup-globals.ts`
- `backend/tests/setup-redis-mock.ts`
- `backend/tests/setup.ts`
- `backend/tests/simple-setup.ts`
- `backend/tests/stress/inventoryConcurrency.test.ts`
- `backend/tests/types/global.d.ts`
- `backend/tests/unit/cartService.bulk.test.ts`
- `backend/tests/unit/financeHealthService.test.ts`
- `backend/tests/unit/financeMetrics.test.ts`
- `backend/tests/unit/ledgerDeduplication.test.ts`
- `backend/tests/unit/notification/adminAlertRouting.test.ts`
- `backend/tests/unit/notification/channelRouter.test.ts`
- `backend/tests/unit/notification/deliveryEvents.test.ts`
- `backend/tests/unit/notification/notificationHealthService.test.ts`
- `backend/tests/unit/notification/notificationRecoveryManager.test.ts`
- `backend/tests/unit/notification/orchestrator.test.ts`
- `backend/tests/unit/notification/priorityEngine.test.ts`
- `backend/tests/unit/notification/promoEligibility.test.ts`
- `backend/tests/unit/notification/pushGateway.test.ts`
- `backend/tests/unit/notification/pushReceiptWorker.test.ts`
- `backend/tests/unit/notification/pushRetryWorker.test.ts`
- `backend/tests/unit/notification/socketEmitter.test.ts`
- `backend/tests/unit/notification/socketRedisAdapter.test.ts`
- `backend/tests/unit/notification/templateRegistry.test.ts`
- `backend/tests/unit/orderEventBroadcaster.test.ts`
- `backend/tests/unit/orderService.bulk.test.ts`
- `backend/tests/unit/orderStateService.bulk.test.ts`
- `backend/tests/unit/orderTimeline.test.ts`
- `backend/tests/unit/paidTransitionAuthority.test.ts`
- `backend/tests/unit/paymentIntentGatewayImmutability.test.ts`
- `backend/tests/unit/paymentRecovery.test.ts`
- `backend/tests/unit/paymentRecoveryExecute.test.ts`
- `backend/tests/unit/paymentRecoverySuggestion.test.ts`
- `backend/tests/unit/paymentService.bulk.test.ts`
- `backend/tests/unit/paymentVerification.test.ts`
- `backend/tests/unit/payments/paymentHealthService.test.ts`
- `backend/tests/unit/payments/razorpayAdapterRefund.test.ts`
- `backend/tests/unit/payments/refundExecution.test.ts`
- `backend/tests/unit/payments/refundReconciliation.test.ts`
- `backend/tests/unit/paymentsReconciliation.test.ts`
- `backend/tests/unit/productService.bulk.test.ts`
- `backend/tests/unit/razorpayVerification.test.ts`
- `backend/tests/unit/refundService.test.ts`
- `backend/tests/unit/setup.test.ts`
- `backend/tests/unit/stuckPaymentScanner.test.ts`
- `backend/tests/unit/syncRequestHandler.test.ts`
- `backend/tests/unit/trackingPhase0.test.ts`
- `backend/tests/unit/trackingPhase2.fsm.test.ts`
- `backend/tests/unit/trackingPhase2.privacy.test.ts`
- `backend/tests/unit/trackingPhase2.smoothing.test.ts`
- `backend/tests/unit/trackingPhase3.eta.test.ts`
- `backend/tests/unit/trackingPhase3.slaRisk.test.ts`
- `backend/tests/unit/trackingPhase5.incidents.detect.test.ts`
- `backend/tests/unit/trackingPhase6.escalationEngine.test.ts`
- `backend/tests/unit/trackingPhase6.escalationRunner.test.ts`
- `backend/tests/unit/trackingPhase6.timelineStore.test.ts`
- `backend/tests/unit/trackingPhase7.generateInsights.test.ts`
- `backend/tests/unit/trackingProjectionStore.test.ts`
- `backend/tsconfig.effective.json`
- `backend/tsconfig.json`
- `backend/uploads/selfies/selfie-1760087033650-507198448.jpeg`
- `backend/uploads/selfies/selfie-1760087775387-19688018.jpeg`
- `backend/verify-exact-orders.js`
- `backend/verify-populate-fix.js`
- `backend/verify-upi-fix.js`
- `backend/worker/imageWorker.js`
- `backend/worker/imageWorker.ts`

</details>

<details><summary><code>data/</code> — 2 files</summary>

- `data/pincodes_ap_ts.json`
- `data/pincodes_india.json`

</details>

<details><summary><code>docs/</code> — 10 files</summary>

- `docs/LAN_SETUP.md`
- `docs/auth-hardening.md`
- `docs/auth.txt`
- `docs/cart-orders.txt`
- `docs/delivery-system.txt`
- `docs/infrastructure.txt`
- `docs/otp.txt`
- `docs/payments.txt`
- `docs/products-catalog.txt`
- `docs/user-profile-addresses.txt`

</details>

<details><summary><code>frontend/</code> — 508 files</summary>

- `frontend/.DS_Store`
- `frontend/.dockerignore`
- `frontend/.env`
- `frontend/.env.example`
- `frontend/.eslintrc.js`
- `frontend/.gitignore`
- `frontend/ADMIN_DASHBOARD_PREMIUM_UPGRADE.md`
- `frontend/ALL_PAGES_UPGRADED_STATUS.md`
- `frontend/BUTTON_PREMIUM_UPGRADE_COMPLETE.md`
- `frontend/CARD_COMPONENT_UPGRADE_COMPLETE.md`
- `frontend/CRITICAL_UX_FIXES_APPLIED.md`
- `frontend/DESIGN_TOKENS_INTEGRATION.md`
- `frontend/Dockerfile`
- `frontend/Dockerfile.dev`
- `frontend/ELITE_POLISH_COMPLETE.md`
- `frontend/FEEDBACK_COMPONENTS_COMPLETE.md`
- `frontend/MVP_DESIGN_SYSTEM_COMPLETE.md`
- `frontend/PRODUCTION_HARDENING_COMPLETE.md`
- `frontend/SYSTEM_ROLLOUT_COMPLETE.md`
- `frontend/SYSTEM_WIDE_UI_AUDIT.md`
- `frontend/WEB_FEATURE_ANALYSIS.md`
- `frontend/crawl-report/full-crawl-results.json`
- `frontend/crawl-report/index.html`
- `frontend/crawl-report/screenshots/0001_admin.png`
- `frontend/crawl-report/screenshots/0002_admin.png`
- `frontend/crawl-report/screenshots/0003_admin.png`
- `frontend/crawl-report/screenshots/0004_admin.png`
- `frontend/crawl-report/screenshots/0005_admin.png`
- `frontend/crawl-report/screenshots/0006_admin.png`
- `frontend/crawl-report/screenshots/0007_admin.png`
- `frontend/crawl-report/screenshots/0008_admin.png`
- `frontend/crawl-report/screenshots/0009_admin.png`
- `frontend/crawl-report/screenshots/0010_admin.png`
- `frontend/crawl-report/screenshots/0011_admin.png`
- `frontend/crawl-report/screenshots/0012_admin.png`
- `frontend/crawl-report/screenshots/0013_admin.png`
- `frontend/crawl-report/screenshots/0014_admin.png`
- `frontend/crawl-report/screenshots/0015_admin.png`
- `frontend/crawl-report/screenshots/0016_admin.png`
- `frontend/crawl-report/screenshots/0017_admin.png`
- `frontend/crawl-report/screenshots/0018_admin.png`
- `frontend/crawl-report/screenshots/0019_admin.png`
- `frontend/crawl-report/screenshots/0020_admin.png`
- `frontend/crawl-report/screenshots/0021_admin.png`
- `frontend/crawl-report/screenshots/0022_admin.png`
- `frontend/crawl-report/screenshots/0023_admin.png`
- `frontend/crawl-report/screenshots/0024_admin.png`
- `frontend/crawl-report/screenshots/0025_admin.png`
- `frontend/crawl-report/screenshots/0026_admin.png`
- `frontend/crawl-report/screenshots/0027_admin.png`
- `frontend/crawl-report/screenshots/0028_admin.png`
- `frontend/crawl-report/screenshots/0029_admin.png`
- `frontend/crawl-report/screenshots/0030_admin.png`
- `frontend/crawl-report/screenshots/0031_admin.png`
- `frontend/crawl-report/screenshots/0032_admin.png`
- `frontend/crawl-report/screenshots/0033_admin.png`
- `frontend/crawl-report/screenshots/0034_admin.png`
- `frontend/crawl-report/screenshots/0035_admin.png`
- `frontend/crawl-report/screenshots/0036_admin.png`
- `frontend/crawl-report/screenshots/0037_admin.png`
- `frontend/crawl-report/screenshots/0038_admin.png`
- `frontend/crawl-report/screenshots/0039_admin.png`
- `frontend/crawl-report/screenshots/0040_admin.png`
- `frontend/crawl-report/screenshots/0041_admin.png`
- `frontend/crawl-report/screenshots/0042_admin.png`
- `frontend/crawl-report/screenshots/0043_admin.png`
- `frontend/crawl-report/screenshots/0044_admin.png`
- `frontend/crawl-report/screenshots/0045_admin.png`
- `frontend/crawl-report/screenshots/0046_admin.png`
- `frontend/crawl-report/screenshots/0047_admin.png`
- `frontend/crawl-report/screenshots/0048_admin.png`
- `frontend/crawl-report/screenshots/0049_admin.png`
- `frontend/crawl-report/screenshots/0050_admin.png`
- `frontend/crawl-report/screenshots/0051_admin.png`
- `frontend/crawl-report/screenshots/0052_admin.png`
- `frontend/crawl-report/screenshots/0053_admin.png`
- `frontend/crawl-report/screenshots/0054_admin.png`
- `frontend/crawl-report/screenshots/0055_admin.png`
- `frontend/crawl-report/screenshots/0056_admin.png`
- `frontend/crawl-report/screenshots/0057_admin.png`
- `frontend/crawl-report/screenshots/0058_admin.png`
- `frontend/crawl-report/screenshots/0059_admin.png`
- `frontend/crawl-report/screenshots/0060_admin.png`
- `frontend/crawl-report/screenshots/0061_admin.png`
- `frontend/crawl-report/screenshots/0062_admin.png`
- `frontend/crawl-report/screenshots/0063_admin.png`
- `frontend/crawl-report/screenshots/0064_admin.png`
- `frontend/crawl-report/screenshots/0065_admin.png`
- `frontend/crawl-report/screenshots/0066_admin.png`
- `frontend/crawl-report/screenshots/0067_admin.png`
- `frontend/crawl-report/screenshots/0068_admin.png`
- `frontend/crawl-report/screenshots/0069_admin.png`
- `frontend/crawl-report/screenshots/0070_admin.png`
- `frontend/crawl-report/screenshots/0071_customer.png`
- `frontend/crawl-report/screenshots/0072_customer.png`
- `frontend/crawl-report/screenshots/0073_customer.png`
- `frontend/crawl-report/screenshots/0074_customer.png`
- `frontend/crawl-report/screenshots/0075_customer.png`
- `frontend/crawl-report/screenshots/0076_customer.png`
- `frontend/crawl-report/screenshots/0077_customer.png`
- `frontend/crawl-report/screenshots/0078_customer.png`
- `frontend/crawl-report/screenshots/0079_customer.png`
- `frontend/crawl-report/screenshots/0080_customer.png`
- `frontend/crawl-report/screenshots/0081_customer.png`
- `frontend/crawl-report/screenshots/0082_customer.png`
- `frontend/crawl-report/screenshots/0083_customer.png`
- `frontend/crawl-report/screenshots/0084_customer.png`
- `frontend/crawl-report/screenshots/0085_customer.png`
- `frontend/crawl-report/screenshots/0086_customer.png`
- `frontend/crawl-report/screenshots/0087_customer.png`
- `frontend/crawl-report/screenshots/0088_customer.png`
- `frontend/crawl-report/screenshots/0089_customer.png`
- `frontend/crawl-report/screenshots/0090_customer.png`
- `frontend/crawl-report/screenshots/0091_customer.png`
- `frontend/crawl-report/screenshots/0092_customer.png`
- `frontend/crawl-report/screenshots/0093_customer.png`
- `frontend/crawl-report/screenshots/0094_customer.png`
- `frontend/crawl-report/screenshots/0095_customer.png`
- `frontend/crawl-report/screenshots/0096_customer.png`
- `frontend/crawl-report/screenshots/0097_customer.png`
- `frontend/crawl-report/screenshots/0098_customer.png`
- `frontend/crawl-report/screenshots/0099_customer.png`
- `frontend/crawl-report/screenshots/0100_customer.png`
- `frontend/crawl-report/screenshots/0101_customer.png`
- `frontend/crawl-report/screenshots/0102_customer.png`
- `frontend/crawl-report/screenshots/0103_customer.png`
- `frontend/crawl-report/screenshots/0104_customer.png`
- `frontend/crawl-report/screenshots/0105_customer.png`
- `frontend/crawl-report/screenshots/0106_customer.png`
- `frontend/crawl-report/screenshots/0107_customer.png`
- `frontend/crawl-report/screenshots/0108_customer.png`
- `frontend/crawl-report/screenshots/0109_customer.png`
- `frontend/crawl-report/screenshots/0110_customer.png`
- `frontend/crawl-report/screenshots/0111_customer.png`
- `frontend/crawl-report/screenshots/0112_customer.png`
- `frontend/crawl-report/screenshots/0113_customer.png`
- `frontend/crawl-report/screenshots/0114_customer.png`
- `frontend/crawl-report/screenshots/0115_customer.png`
- `frontend/crawl-report/screenshots/0116_customer.png`
- `frontend/crawl-report/screenshots/0117_customer.png`
- `frontend/crawl-report/screenshots/0118_customer.png`
- `frontend/crawl-report/screenshots/0119_customer.png`
- `frontend/crawl-report/screenshots/0120_customer.png`
- `frontend/crawl-report/screenshots/0121_customer.png`
- `frontend/crawl-report/screenshots/0122_customer.png`
- `frontend/crawl-report/screenshots/0123_customer.png`
- `frontend/crawl-report/screenshots/0124_customer.png`
- `frontend/crawl-report/screenshots/0125_customer.png`
- `frontend/crawl-report/screenshots/0126_customer.png`
- `frontend/crawl-report/screenshots/0127_customer.png`
- `frontend/crawl-report/screenshots/0128_customer.png`
- `frontend/crawl-report/screenshots/0129_customer.png`
- `frontend/crawl-report/screenshots/0130_customer.png`
- `frontend/crawl-report/screenshots/0131_customer.png`
- `frontend/crawl-report/screenshots/0132_delivery.png`
- `frontend/crawl-report/screenshots/0133_delivery.png`
- `frontend/crawl-report/screenshots/0134_delivery.png`
- `frontend/crawl-report/screenshots/0135_delivery.png`
- `frontend/crawl-report/screenshots/0136_delivery.png`
- `frontend/crawl-report/screenshots/0137_delivery.png`
- `frontend/crawl-report/screenshots/0138_delivery.png`
- `frontend/crawl-report/screenshots/0139_delivery.png`
- `frontend/crawl-report/screenshots/0140_delivery.png`
- `frontend/crawl-report/screenshots/0141_delivery.png`
- `frontend/crawl-report/screenshots/0142_delivery.png`
- `frontend/crawl-report/screenshots/0143_delivery.png`
- `frontend/crawl-report/screenshots/0144_delivery.png`
- `frontend/crawl-report/screenshots/0145_delivery.png`
- `frontend/crawl-report/screenshots/0146_delivery.png`
- `frontend/crawl-report/screenshots/0147_delivery.png`
- `frontend/crawl-report/screenshots/0148_delivery.png`
- `frontend/crawl-report/screenshots/0149_delivery.png`
- `frontend/crawl-report/screenshots/0150_delivery.png`
- `frontend/crawl-report/screenshots/0151_delivery.png`
- `frontend/crawl-report/screenshots/0152_delivery.png`
- `frontend/crawl-report/screenshots/0153_delivery.png`
- `frontend/crawl-report/screenshots/0154_delivery.png`
- `frontend/crawl-report/screenshots/0155_delivery.png`
- `frontend/crawl-report/screenshots/0156_delivery.png`
- `frontend/crawl-report/screenshots/0157_delivery.png`
- `frontend/crawl-report/screenshots/0158_delivery.png`
- `frontend/crawl-report/screenshots/0159_delivery.png`
- `frontend/crawl-report/screenshots/0160_delivery.png`
- `frontend/crawl-report/screenshots/0161_delivery.png`
- `frontend/crawl-report/screenshots/0162_delivery.png`
- `frontend/crawl-report/screenshots/0163_delivery.png`
- `frontend/crawl-report/screenshots/0164_delivery.png`
- `frontend/crawl-report/screenshots/0165_delivery.png`
- `frontend/crawl-report/screenshots/0166_delivery.png`
- `frontend/crawl-report/screenshots/0167_delivery.png`
- `frontend/crawl-report/screenshots/0168_delivery.png`
- `frontend/crawl-report/screenshots/0169_delivery.png`
- `frontend/crawl-report/screenshots/0170_delivery.png`
- `frontend/crawl-report/screenshots/0171_delivery.png`
- `frontend/crawl-report/screenshots/0172_delivery.png`
- `frontend/crawl-report/screenshots/0173_delivery.png`
- `frontend/crawl-report/screenshots/0174_delivery.png`
- `frontend/crawl-report/screenshots/0175_delivery.png`
- `frontend/crawl-report/screenshots/0176_delivery.png`
- `frontend/crawl-report/screenshots/0177_delivery.png`
- `frontend/docker-entrypoint.sh`
- `frontend/eslint.config.js`
- `frontend/frontend.log`
- `frontend/index.html`
- `frontend/lighthouse-audit.js`
- `frontend/mcp-screenshots/auth-01-login-page.png`
- `frontend/mcp-screenshots/auth-02-login-success.png`
- `frontend/mcp-screenshots/auth-02-otp-filled.png`
- `frontend/mcp-screenshots/auth-02-phone-filled.png`
- `frontend/mcp-screenshots/auth-04-protected-route.png`
- `frontend/mcp-screenshots/chk-02-checkout-final.png`
- `frontend/mcp-screenshots/chk-02-checkout-loaded.png`
- `frontend/mcp-screenshots/chk-02-checkout-page.png`
- `frontend/mcp-screenshots/chk-02-payment-selected.png`
- `frontend/mcp-screenshots/chk-03-before-place.png`
- `frontend/mcp-screenshots/chk-03-no-button.png`
- `frontend/mcp-screenshots/debug-checkout.png`
- `frontend/nginx.conf`
- `frontend/package.json`
- `frontend/playwright.config.ts`
- `frontend/postcss.config.js`
- `frontend/public/debug-token.html`
- `frontend/public/favicon.ico`
- `frontend/public/manifest.json`
- `frontend/public/placeholder-product.png`
- `frontend/public/placeholder-product.svg`
- `frontend/public/robots.txt`
- `frontend/public/sitemap.xml`
- `frontend/public/sw.js`
- `frontend/railway.toml`
- `frontend/scripts/check-translations.ts`
- `frontend/scripts/ci/check-frontend-polling-discipline.mjs`
- `frontend/src/.DS_Store`
- `frontend/src/App.tsx`
- `frontend/src/admin/ops/finance/FinanceReportsPage.tsx`
- `frontend/src/admin/ops/payments/recovery/PaymentsRecoveryPage.tsx`
- `frontend/src/admin/ops/payments/recovery/RecoveryDrawer.tsx`
- `frontend/src/admin/ops/payments/recovery/RecoveryExecuteModal.tsx`
- `frontend/src/admin/ops/payments/recovery/RecoveryTable.tsx`
- `frontend/src/admin/ops/payments/recovery/hooks.ts`
- `frontend/src/admin/ops/payments/recovery/internalApi.ts`
- `frontend/src/admin/ops/payments/recovery/types.ts`
- `frontend/src/admin/ops/payments/recovery/utils.ts`
- `frontend/src/admin/support/SupportInboxPage.tsx`
- `frontend/src/api/axiosInstance.ts`
- `frontend/src/app/api.ts`
- `frontend/src/components/AccessibilityEnhancements.tsx`
- `frontend/src/components/AccessibleButton.tsx`
- `frontend/src/components/AccessibleToast.tsx`
- `frontend/src/components/AddressForm.tsx`
- `frontend/src/components/AuthGate.tsx`
- `frontend/src/components/AuthInitializer.tsx`
- `frontend/src/components/BlurImage.tsx`
- `frontend/src/components/BottomNav.tsx`
- `frontend/src/components/CartConfirmationBar.tsx`
- `frontend/src/components/CartInitializer.tsx`
- `frontend/src/components/CheckDeliveryAvailability.tsx`
- `frontend/src/components/ChooseLocation.tsx`
- `frontend/src/components/ClusterRouteMap.tsx`
- `frontend/src/components/CodeSplitter.tsx`
- `frontend/src/components/ConfirmationDialog.tsx`
- `frontend/src/components/DefaultAddressBar.tsx`
- `frontend/src/components/DeliveryBottomNav.tsx`
- `frontend/src/components/DeliveryFeeDisplay.tsx`
- `frontend/src/components/DeliveryListItem.tsx`
- `frontend/src/components/DeliveryNavbar.tsx`
- `frontend/src/components/ErrorBoundary.tsx`
- `frontend/src/components/FileUpload.tsx`
- `frontend/src/components/FileUploadSimple.tsx`
- `frontend/src/components/FloatingCartCTA.tsx`
- `frontend/src/components/GlobalCartConfirmationBar.tsx`
- `frontend/src/components/GlobalErrorBoundary.tsx`
- `frontend/src/components/GoogleRouteMap.tsx`
- `frontend/src/components/KeyboardNavigation.tsx`
- `frontend/src/components/Layout.tsx`
- `frontend/src/components/LazyImage.tsx`
- `frontend/src/components/LoginForm.tsx`
- `frontend/src/components/LoginLayout.tsx`
- `frontend/src/components/MapView.tsx`
- `frontend/src/components/OAuthLogin.tsx`
- `frontend/src/components/OTPVerification.tsx`
- `frontend/src/components/OnboardingForm.tsx`
- `frontend/src/components/OptimizedImage.tsx`
- `frontend/src/components/OrderTimeline.tsx`
- `frontend/src/components/OtpLoginModal.tsx`
- `frontend/src/components/OtpVerificationModal.tsx`
- `frontend/src/components/PageSkeletons.tsx`
- `frontend/src/components/Pagination.tsx`
- `frontend/src/components/PaymentLogs.tsx`
- `frontend/src/components/PincodeAddressForm.tsx`
- `frontend/src/components/PincodeInput.tsx`
- `frontend/src/components/ProductCard.tsx`
- `frontend/src/components/ProductFilters.tsx`
- `frontend/src/components/ProductForm.tsx`
- `frontend/src/components/ProductMediaCarousel.tsx`
- `frontend/src/components/RazorpayCheckout.tsx`
- `frontend/src/components/RealtimeOTPVerification.tsx`
- `frontend/src/components/RouteMapDrawer.tsx`
- `frontend/src/components/SearchSuggestions.tsx`
- `frontend/src/components/SignupForm.tsx`
- `frontend/src/components/SkeletonBox.tsx`
- `frontend/src/components/SkeletonCard.tsx`
- `frontend/src/components/SkeletonLoader.tsx`
- `frontend/src/components/SkeletonProductDetail.tsx`
- `frontend/src/components/SortingDropdown.tsx`
- `frontend/src/components/ThemeDebugOverlay.tsx`
- `frontend/src/components/ThemeInitializer.tsx`
- `frontend/src/components/TopNav.tsx`
- `frontend/src/components/TopSellingSlider.tsx`
- `frontend/src/components/UseCurrentLocationButton.tsx`
- `frontend/src/components/VideoPreview.tsx`
- `frontend/src/components/VideoUpload.tsx`
- `frontend/src/components/VirtualizedProductGrid.tsx`
- `frontend/src/components/delivery/DeliverySkeletons.tsx`
- `frontend/src/components/delivery/EarningsTab.tsx`
- `frontend/src/components/delivery/EnhancedEarningsTab.tsx`
- `frontend/src/components/delivery/EnhancedHomeTab.tsx`
- `frontend/src/components/delivery/HomeTab.tsx`
- `frontend/src/components/delivery/MoreTab.tsx`
- `frontend/src/components/delivery/NotificationsTab.tsx`
- `frontend/src/components/delivery/PaymentQRModal.tsx`
- `frontend/src/config/api.ts`
- `frontend/src/config/featureFlags.ts`
- `frontend/src/config/publicApi.ts`
- `frontend/src/config/runtime.ts`
- `frontend/src/contexts/CartFeedbackContext.tsx`
- `frontend/src/contexts/CurrencyContext.tsx`
- `frontend/src/contexts/LanguageContext.tsx`
- `frontend/src/contexts/OtpModalContext.tsx`
- `frontend/src/contexts/ThemeContext.tsx`
- `frontend/src/features/products/productsApi.ts`
- `frontend/src/hooks/useAdminLiveTracking.ts`
- `frontend/src/hooks/useAdminSocket.ts`
- `frontend/src/hooks/useCartPersistence.ts`
- `frontend/src/hooks/useCustomerLiveTracking.ts`
- `frontend/src/hooks/useGeolocation.ts`
- `frontend/src/hooks/useLazyImage.ts`
- `frontend/src/hooks/useLiveLocationTracker.ts`
- `frontend/src/hooks/useLogout.ts`
- `frontend/src/hooks/useOrderWebSocket.ts`
- `frontend/src/hooks/usePincodeValidation.ts`
- `frontend/src/hooks/useSocket.ts`
- `frontend/src/hooks/useTokenRefresh.ts`
- `frontend/src/index.css`
- `frontend/src/locales/en.json`
- `frontend/src/locales/hi.json`
- `frontend/src/locales/te.json`
- `frontend/src/main.tsx`
- `frontend/src/pages/AboutUsPage.tsx`
- `frontend/src/pages/AccountPage.tsx`
- `frontend/src/pages/AddressPage.tsx`
- `frontend/src/pages/AddressesPage.tsx`
- `frontend/src/pages/Admin/ProductCreatePage.tsx`
- `frontend/src/pages/AdminAnalyticsPage.tsx`
- `frontend/src/pages/AdminDashboard.tsx`
- `frontend/src/pages/AdminDeliveryBoysPage.tsx`
- `frontend/src/pages/AdminFinancePage.tsx`
- `frontend/src/pages/AdminNotificationAnalyticsPage.tsx`
- `frontend/src/pages/AdminOrderDetailsPage.tsx`
- `frontend/src/pages/AdminOrdersPage.tsx`
- `frontend/src/pages/AdminProductsPage.tsx`
- `frontend/src/pages/AdminProfilePage.tsx`
- `frontend/src/pages/AdminRecentRoutesPage.tsx`
- `frontend/src/pages/AdminRouteDetailPage.tsx`
- `frontend/src/pages/AdminRouteMapPage.tsx`
- `frontend/src/pages/AdminRoutesPage.tsx`
- `frontend/src/pages/AdminRoutesPreviewPage.tsx`
- `frontend/src/pages/AdminSettingsPage.tsx`
- `frontend/src/pages/AdminUsersPage.tsx`
- `frontend/src/pages/CSStoreStoriesPage.tsx`
- `frontend/src/pages/CancellationReturnsPage.tsx`
- `frontend/src/pages/CareersPage.tsx`
- `frontend/src/pages/CartPage.tsx`
- `frontend/src/pages/CategoriesPage.tsx`
- `frontend/src/pages/CheckoutPage.tsx`
- `frontend/src/pages/CheckoutPage.tsx.bak`
- `frontend/src/pages/ComingSoonPage.tsx`
- `frontend/src/pages/ContactUsPage.tsx`
- `frontend/src/pages/CorporateInformationPage.tsx`
- `frontend/src/pages/CustomerCarePage.tsx`
- `frontend/src/pages/DashboardPage.tsx`
- `frontend/src/pages/DebugPage.tsx`
- `frontend/src/pages/DeliveryDashboard.tsx`
- `frontend/src/pages/DeliveryEmergencyPage.tsx`
- `frontend/src/pages/DeliveryHelpCenterPage.tsx`
- `frontend/src/pages/DeliveryLogin.tsx`
- `frontend/src/pages/DeliveryProfilePage.tsx`
- `frontend/src/pages/DeliverySelfiePage.tsx`
- `frontend/src/pages/DeliverySettingsPage.tsx`
- `frontend/src/pages/DeliverySignup.tsx`
- `frontend/src/pages/DownloadAppPage.tsx`
- `frontend/src/pages/EditProfilePage.tsx`
- `frontend/src/pages/HelpSupportPage.tsx`
- `frontend/src/pages/HomePage.tsx`
- `frontend/src/pages/LoginPage.tsx`
- `frontend/src/pages/MenuPage.tsx`
- `frontend/src/pages/MessageCenterPage.tsx`
- `frontend/src/pages/NotificationPreferencesPage.tsx`
- `frontend/src/pages/NotificationPreferencesPage_Flipkart.tsx`
- `frontend/src/pages/NotificationsPage.tsx`
- `frontend/src/pages/OAuthCallbackPage.tsx`
- `frontend/src/pages/OnboardingPage.tsx`
- `frontend/src/pages/OrderDetailsPage.tsx`
- `frontend/src/pages/OrderSuccessPage.tsx`
- `frontend/src/pages/OrderTrackingPage.tsx`
- `frontend/src/pages/OrdersPage.tsx`
- `frontend/src/pages/PrivacyPolicyPage.tsx`
- `frontend/src/pages/ProductDetailPage.tsx`
- `frontend/src/pages/ProductDetailPageOld.tsx.bak`
- `frontend/src/pages/ProductsPage.tsx`
- `frontend/src/pages/ProfilePage.tsx`
- `frontend/src/pages/ReferAndEarnPage.tsx`
- `frontend/src/pages/SearchResultsPage.tsx`
- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/pages/SignupPage.tsx`
- `frontend/src/pages/TermsConditionsPage.tsx`
- `frontend/src/pages/TestOtpPage.tsx`
- `frontend/src/pages/WaysToEarnPage.tsx`
- `frontend/src/pages/home/ProductSection.tsx`
- `frontend/src/payments/PaymentStatusBanner.tsx`
- `frontend/src/payments/paymentSession.ts`
- `frontend/src/payments/paymentStateMachine.ts`
- `frontend/src/services/routeGeometryService.ts`
- `frontend/src/store/api.ts`
- `frontend/src/store/index.ts`
- `frontend/src/store/slices/adminSlice.ts`
- `frontend/src/store/slices/authSlice.ts`
- `frontend/src/store/slices/cartSlice.ts`
- `frontend/src/store/slices/uiSlice.ts`
- `frontend/src/test/logic/AdminProductsPage.animation.test.ts`
- `frontend/src/test/logic/AdminProductsPage.integration.test.ts`
- `frontend/src/test/logic/Button.property.test.ts`
- `frontend/src/test/logic/Button.test.ts`
- `frontend/src/test/logic/Card.property.test.ts`
- `frontend/src/test/logic/Card.test.ts`
- `frontend/src/test/logic/EmptyState.property.test.ts`
- `frontend/src/test/logic/FeedbackComponents.test.ts`
- `frontend/src/test/logic/Input.property.test.ts`
- `frontend/src/test/logic/LayoutComponents.property.test.ts`
- `frontend/src/test/logic/LayoutComponents.test.ts`
- `frontend/src/test/logic/LoadingSpinner.test.ts`
- `frontend/src/test/logic/LoadingState.property.test.ts`
- `frontend/src/test/logic/ProductDetailPage.bugCondition.property.test.tsx`
- `frontend/src/test/logic/ProductDetailPage.preservation.property.test.tsx`
- `frontend/src/test/logic/SkeletonLoader.test.ts`
- `frontend/src/test/logic/Table.property.test.ts`
- `frontend/src/test/logic/customerOrderTimeline.test.ts`
- `frontend/src/test/logic/deliveryPartnerVisibility.test.ts`
- `frontend/src/test/logic/formatEta.test.ts`
- `frontend/src/test/logic/notificationAnalytics.test.ts`
- `frontend/src/test/logic/tokens/premium-tokens.test.ts`
- `frontend/src/test/logic/useAdminSocket.test.ts`
- `frontend/src/test/setup.ts`
- `frontend/src/test/testUtils.tsx`
- `frontend/src/types/video.ts`
- `frontend/src/utils/addressManager.ts`
- `frontend/src/utils/api.ts`
- `frontend/src/utils/apiClient.ts`
- `frontend/src/utils/authClient.ts`
- `frontend/src/utils/authUtils.ts`
- `frontend/src/utils/base64.ts`
- `frontend/src/utils/cardValidation.ts`
- `frontend/src/utils/cloudinary.ts`
- `frontend/src/utils/customerOrderTimeline.ts`
- `frontend/src/utils/deliveryFeeCalculator.ts`
- `frontend/src/utils/deliveryPartnerVisibility.ts`
- `frontend/src/utils/deliveryStatusUtils.ts`
- `frontend/src/utils/formatEta.ts`
- `frontend/src/utils/geolocation.ts`
- `frontend/src/utils/googleMapsLoader.ts`
- `frontend/src/utils/image.ts`
- `frontend/src/utils/mockImages.ts`
- `frontend/src/utils/nameUtils.ts`
- `frontend/src/utils/navigation.ts`
- `frontend/src/utils/notificationAnalytics.ts`
- `frontend/src/utils/notificationFormatter.ts`
- `frontend/src/utils/offlineSync.ts`
- `frontend/src/utils/pincodeValidation.ts`
- `frontend/src/utils/pincodeValidator.ts`
- `frontend/src/utils/priceCalculator.ts`
- `frontend/src/utils/razorpay.ts`
- `frontend/src/utils/razorpayHandler.ts`
- `frontend/src/utils/sentry.ts`
- `frontend/src/utils/storageDebug.ts`
- `frontend/src/utils/translateStatus.ts`
- `frontend/src/vite-env.d.ts`
- `frontend/tailwind.config.js`
- `frontend/tests/e2e/aiCrawl.spec.ts`
- `frontend/tests/e2e/apiFailure.spec.ts`
- `frontend/tests/e2e/auth-flow.spec.ts`
- `frontend/tests/e2e/checkout-flow.spec.ts`
- `frontend/tests/e2e/delivery-workflows.spec.ts`
- `frontend/tests/e2e/flows.spec.ts`
- `frontend/tests/e2e/fullCrawl.spec.ts`
- `frontend/tests/e2e/helpers.ts`
- `frontend/tests/e2e/liveCrawl.spec.ts`
- `frontend/tests/e2e/notifications/notificationCenter.spec.ts`
- `frontend/tests/e2e/routeAudit.spec.ts`
- `frontend/tests/global-setup.ts`
- `frontend/tests/global-teardown.ts`
- `frontend/tests/helpers/auth-helpers.ts`
- `frontend/tests/helpers/auth.ts`
- `frontend/tests/helpers/cart-helpers.ts`
- `frontend/tests/helpers/product-helpers.ts`
- `frontend/tests/helpers/test-data.ts`
- `frontend/tsconfig.json`
- `frontend/tsconfig.node.json`
- `frontend/vite.config.ts`

</details>

<details><summary><code>github/</code> — 3 files</summary>

- `github/PULL_REQUEST_TEMPLATE.md`
- `github/workflows/test.yml`
- `github/workflows/tests.yml`

</details>

<details><summary><code>google-l3-roadmap/</code> — 2 files</summary>

- `google-l3-roadmap/00-master-spec.md`
- `google-l3-roadmap/phase-01-days-001-030.md`

</details>

<details><summary><code>idea/</code> — 7 files</summary>

- `idea/.gitignore`
- `idea/AugmentWebviewStateStore.xml`
- `idea/Dream.iml`
- `idea/misc.xml`
- `idea/modules.xml`
- `idea/vcs.xml`
- `idea/workspace.xml`

</details>

<details><summary><code>kiro/</code> — 235 files</summary>

- `kiro/specs/address-screen-ux-redesign/.config.kiro`
- `kiro/specs/address-screen-ux-redesign/design.md`
- `kiro/specs/address-screen-ux-redesign/requirements.md`
- `kiro/specs/address-screen-ux-redesign/tasks.md`
- `kiro/specs/admin-design-system/.config.kiro`
- `kiro/specs/admin-design-system/design.md`
- `kiro/specs/admin-design-system/requirements.md`
- `kiro/specs/admin-design-system/tasks.md`
- `kiro/specs/admin-products-503-fix/.config.kiro`
- `kiro/specs/admin-products-503-fix/bugfix.md`
- `kiro/specs/admin-products-503-fix/design.md`
- `kiro/specs/admin-products-503-fix/tasks.md`
- `kiro/specs/android-backend-network-fix/.config.kiro`
- `kiro/specs/android-backend-network-fix/bugfix.md`
- `kiro/specs/android-backend-network-fix/design.md`
- `kiro/specs/android-backend-network-fix/tasks.md`
- `kiro/specs/backend-api-503-availability-fix/.config.kiro`
- `kiro/specs/backend-api-503-availability-fix/bugfix.md`
- `kiro/specs/backend-api-503-availability-fix/design.md`
- `kiro/specs/backend-api-503-availability-fix/tasks.md`
- `kiro/specs/backend-network-binding-fix/.config.kiro`
- `kiro/specs/backend-network-binding-fix/bug-condition-exploration.md`
- `kiro/specs/backend-network-binding-fix/bug-exploration-test.md`
- `kiro/specs/backend-network-binding-fix/bugfix.md`
- `kiro/specs/backend-network-binding-fix/counterexamples.md`
- `kiro/specs/backend-network-binding-fix/design.md`
- `kiro/specs/backend-network-binding-fix/preservation-tests.md`
- `kiro/specs/backend-network-binding-fix/root-cause-investigation.md`
- `kiro/specs/backend-network-binding-fix/router-ap-isolation-fix-guide.md`
- `kiro/specs/backend-network-binding-fix/task-2-summary.md`
- `kiro/specs/backend-network-binding-fix/tasks.md`
- `kiro/specs/backend-network-connectivity-fix/.config.kiro`
- `kiro/specs/backend-network-connectivity-fix/bugfix.md`
- `kiro/specs/backend-network-connectivity-fix/design.md`
- `kiro/specs/backend-network-connectivity-fix/tasks.md`
- `kiro/specs/delivery-backend-parity-hardening/.config.kiro`
- `kiro/specs/delivery-backend-parity-hardening/design.md`
- `kiro/specs/delivery-backend-parity-hardening/requirements.md`
- `kiro/specs/delivery-backend-parity-hardening/tasks.md`
- `kiro/specs/delivery-driver-system-audit/.config.kiro`
- `kiro/specs/delivery-driver-system-audit/bugfix.md`
- `kiro/specs/delivery-driver-system-audit/design.md`
- `kiro/specs/delivery-driver-system-audit/tasks.md`
- `kiro/specs/delivery-mobile-web-parity/.config.kiro`
- `kiro/specs/delivery-mobile-web-parity/design.md`
- `kiro/specs/delivery-mobile-web-parity/requirements.md`
- `kiro/specs/delivery-mobile-web-parity/tasks.md`
- `kiro/specs/delivery-partner-dashboard-transformation/.config.kiro`
- `kiro/specs/delivery-partner-dashboard-transformation/design.md`
- `kiro/specs/delivery-partner-dashboard-transformation/requirements.md`
- `kiro/specs/delivery-partner-dashboard-transformation/tasks.md`
- `kiro/specs/delivery-partner-pro-ui-transformation/design.md`
- `kiro/specs/delivery-partner-pro-ui-transformation/requirements.md`
- `kiro/specs/delivery-partner-pro-ui-transformation/tasks.md`
- `kiro/specs/delivery-production-hardening-phase1/.config.kiro`
- `kiro/specs/delivery-production-hardening-phase1/design.md`
- `kiro/specs/delivery-production-hardening-phase1/requirements.md`
- `kiro/specs/delivery-production-hardening-phase1/tasks.md`
- `kiro/specs/delivery-realtime-updates/.config.kiro`
- `kiro/specs/delivery-realtime-updates/design.md`
- `kiro/specs/delivery-realtime-updates/requirements.md`
- `kiro/specs/delivery-realtime-updates/tasks.md`
- `kiro/specs/driver-confidence-ux-overhaul/.config.kiro`
- `kiro/specs/driver-confidence-ux-overhaul/IMPLEMENTATION_GUIDE.md`
- `kiro/specs/driver-confidence-ux-overhaul/design.md`
- `kiro/specs/driver-confidence-ux-overhaul/requirements.md`
- `kiro/specs/driver-confidence-ux-overhaul/tasks.md`
- `kiro/specs/driver-queue-production-polish/.config.kiro`
- `kiro/specs/driver-queue-production-polish/CHAOS_TEST_RESULTS.md`
- `kiro/specs/driver-queue-production-polish/bugfix.md`
- `kiro/specs/driver-queue-production-polish/design.md`
- `kiro/specs/driver-queue-production-polish/tasks.md`
- `kiro/specs/driver-ux-phase5/.config.kiro`
- `kiro/specs/driver-ux-phase5/design.md`
- `kiro/specs/driver-ux-phase5/requirements.md`
- `kiro/specs/driver-ux-phase5/tasks.md`
- `kiro/specs/enterprise-notification-system/.config.kiro`
- `kiro/specs/enterprise-notification-system/design.md`
- `kiro/specs/enterprise-notification-system/requirements.md`
- `kiro/specs/enterprise-notification-system/tasks.md`
- `kiro/specs/expo-keep-awake-activity-error-fix/.config.kiro`
- `kiro/specs/expo-keep-awake-activity-error-fix/bugfix.md`
- `kiro/specs/http-status-code-fix/.config.kiro`
- `kiro/specs/http-status-code-fix/PRESERVATION_TESTS_SUMMARY.md`
- `kiro/specs/http-status-code-fix/bugfix.md`
- `kiro/specs/http-status-code-fix/design.md`
- `kiro/specs/http-status-code-fix/tasks.md`
- `kiro/specs/low-stock-notification-system/.config.kiro`
- `kiro/specs/low-stock-notification-system/design.md`
- `kiro/specs/low-stock-notification-system/requirements.md`
- `kiro/specs/low-stock-notification-system/tasks.md`
- `kiro/specs/mobile-admin-backend-parity/.config.kiro`
- `kiro/specs/mobile-admin-backend-parity/design.md`
- `kiro/specs/mobile-admin-backend-parity/requirements.md`
- `kiro/specs/mobile-admin-backend-parity/tasks.md`
- `kiro/specs/mobile-cluster-order-flow-fix/.config.kiro`
- `kiro/specs/mobile-cluster-order-flow-fix/ADMIN_OVERRIDE_FIX.md`
- `kiro/specs/mobile-cluster-order-flow-fix/DEDICATED_SCREEN_IMPLEMENTATION.md`
- `kiro/specs/mobile-cluster-order-flow-fix/DELIVERY_PARTNERS_FIX.md`
- `kiro/specs/mobile-cluster-order-flow-fix/EXPO_KEEP_AWAKE_ERROR.md`
- `kiro/specs/mobile-cluster-order-flow-fix/MOBILE_ORDER_DETAIL_MISSING_FEATURES.md`
- `kiro/specs/mobile-cluster-order-flow-fix/ORDER_CREATION_400_ERROR_DEBUG.md`
- `kiro/specs/mobile-cluster-order-flow-fix/ORDER_DETAIL_BACKEND_FIX.md`
- `kiro/specs/mobile-cluster-order-flow-fix/ORDER_DETAIL_DATA_LOADING_FIX.md`
- `kiro/specs/mobile-cluster-order-flow-fix/ORDER_DETAIL_PARITY_COMPLETE.md`
- `kiro/specs/mobile-cluster-order-flow-fix/PREMIUM_UI_IMPLEMENTATION.md`
- `kiro/specs/mobile-cluster-order-flow-fix/RECENT_ROUTES_FIX.md`
- `kiro/specs/mobile-cluster-order-flow-fix/UI_BOTTOM_SHEET_FIX.md`
- `kiro/specs/mobile-cluster-order-flow-fix/UPI_DEEP_LINK_AUDIT_REPORT.md`
- `kiro/specs/mobile-cluster-order-flow-fix/UPI_PAYMENT_400_ERROR_FIX.md`
- `kiro/specs/mobile-cluster-order-flow-fix/UPI_PAYMENT_VERIFICATION_AUDIT.md`
- `kiro/specs/mobile-cluster-order-flow-fix/VISUAL_COMPARISON.md`
- `kiro/specs/mobile-cluster-order-flow-fix/bugfix.md`
- `kiro/specs/mobile-cluster-order-flow-fix/design.md`
- `kiro/specs/mobile-cluster-order-flow-fix/tasks.md`
- `kiro/specs/multi-attempt-failure-flow/.config.kiro`
- `kiro/specs/multi-attempt-failure-flow/design.md`
- `kiro/specs/multi-attempt-failure-flow/requirements.md`
- `kiro/specs/multi-attempt-failure-flow/tasks.md`
- `kiro/specs/mvp-design-system/.config.kiro`
- `kiro/specs/mvp-design-system/design.md`
- `kiro/specs/mvp-design-system/requirements.md`
- `kiro/specs/mvp-design-system/tasks.md`
- `kiro/specs/navigation-pop-to-top-warning-fix/.config.kiro`
- `kiro/specs/navigation-pop-to-top-warning-fix/bugfix.md`
- `kiro/specs/navigation-pop-to-top-warning-fix/design.md`
- `kiro/specs/navigation-pop-to-top-warning-fix/tasks.md`
- `kiro/specs/onboarding-navigation-fix/.config.kiro`
- `kiro/specs/onboarding-navigation-fix/bugfix.md`
- `kiro/specs/onboarding-navigation-fix/design.md`
- `kiro/specs/onboarding-navigation-fix/tasks.md`
- `kiro/specs/order-and-product-test-stabilization/.config.kiro`
- `kiro/specs/order-and-product-test-stabilization/bugfix.md`
- `kiro/specs/order-and-product-test-stabilization/design.md`
- `kiro/specs/order-and-product-test-stabilization/tasks.md`
- `kiro/specs/order-management-system/.config.kiro`
- `kiro/specs/order-management-system/design.md`
- `kiro/specs/order-management-system/requirements.md`
- `kiro/specs/payment-idempotency-fixes/.config.kiro`
- `kiro/specs/payment-idempotency-fixes/TASK_12_ROLLBACK_COMPLETE.md`
- `kiro/specs/payment-idempotency-fixes/TASK_4_IMPLEMENTATION_SUMMARY.md`
- `kiro/specs/payment-idempotency-fixes/TASK_5_IMPLEMENTATION_SUMMARY.md`
- `kiro/specs/payment-idempotency-fixes/TASK_9_DOCUMENTATION_COMPLETE.md`
- `kiro/specs/payment-idempotency-fixes/VERIFICATION_COMPLETE.md`
- `kiro/specs/payment-idempotency-fixes/bugfix.md`
- `kiro/specs/payment-idempotency-fixes/design.md`
- `kiro/specs/payment-idempotency-fixes/tasks.md`
- `kiro/specs/payment-reconciliation-system/.config.kiro`
- `kiro/specs/payment-reconciliation-system/design.md`
- `kiro/specs/payment-reconciliation-system/requirements.md`
- `kiro/specs/payment-reconciliation-system/tasks.md`
- `kiro/specs/pincode-api-production-hardening/.config.kiro`
- `kiro/specs/pincode-api-production-hardening/design.md`
- `kiro/specs/pincode-api-production-hardening/requirements.md`
- `kiro/specs/pincode-api-production-hardening/tasks.md`
- `kiro/specs/pincode-location-data-always-returned/.config.kiro`
- `kiro/specs/pincode-location-data-always-returned/bugfix.md`
- `kiro/specs/pincode-location-data-always-returned/design.md`
- `kiro/specs/pincode-location-data-always-returned/tasks.md`
- `kiro/specs/premium-ui-upgrade/.config.kiro`
- `kiro/specs/premium-ui-upgrade/design.md`
- `kiro/specs/premium-ui-upgrade/requirements.md`
- `kiro/specs/premium-ui-upgrade/tasks.md`
- `kiro/specs/product-reviews-system/.config.kiro`
- `kiro/specs/product-reviews-system/design.md`
- `kiro/specs/product-reviews-system/requirements.md`
- `kiro/specs/product-reviews-system/tasks.md`
- `kiro/specs/product-version-control/.config.kiro`
- `kiro/specs/product-version-control/DESIGN_FIXES.md`
- `kiro/specs/product-version-control/PHASE_5_COMPLETE.md`
- `kiro/specs/product-version-control/SPEC_FIXES.md`
- `kiro/specs/product-version-control/STEP_1_COMPLETE.md`
- `kiro/specs/product-version-control/STEP_2_COMPLETE.md`
- `kiro/specs/product-version-control/STEP_3_COMPLETE.md`
- `kiro/specs/product-version-control/STEP_4_TESTING_COMPLETE.md`
- `kiro/specs/product-version-control/design.md`
- `kiro/specs/product-version-control/requirements.md`
- `kiro/specs/product-video-support/.config.kiro`
- `kiro/specs/product-video-support/design.md`
- `kiro/specs/product-video-support/requirements.md`
- `kiro/specs/product-video-support/tasks.md`
- `kiro/specs/product-video-ui-redesign/.config.kiro`
- `kiro/specs/product-video-ui-redesign/design.md`
- `kiro/specs/product-video-ui-redesign/requirements.md`
- `kiro/specs/product-video-ui-redesign/tasks.md`
- `kiro/specs/product-video-upload-ui/.config.kiro`
- `kiro/specs/product-video-upload-ui/design.md`
- `kiro/specs/product-video-upload-ui/requirements.md`
- `kiro/specs/product-video-upload-ui/tasks.md`
- `kiro/specs/product-video-user-display-fix/.config.kiro`
- `kiro/specs/product-video-user-display-fix/bugfix.md`
- `kiro/specs/product-video-user-display-fix/design.md`
- `kiro/specs/product-video-user-display-fix/tasks.md`
- `kiro/specs/route-testing-system/.config.kiro`
- `kiro/specs/route-testing-system/STABILIZATION_COMPLETE.md`
- `kiro/specs/route-testing-system/design.md`
- `kiro/specs/route-testing-system/requirements.md`
- `kiro/specs/route-testing-system/tasks.md`
- `kiro/specs/search-bar-standardization/.config.kiro`
- `kiro/specs/search-bar-standardization/bugfix.md`
- `kiro/specs/search-bar-standardization/design.md`
- `kiro/specs/security-hardcore/.config.kiro`
- `kiro/specs/security-hardcore/bugfix.md`
- `kiro/specs/security-hardcore/design.md`
- `kiro/specs/security-hardcore/tasks.md`
- `kiro/specs/simulator-production-visibility-fix/.config.kiro`
- `kiro/specs/simulator-production-visibility-fix/bugfix.md`
- `kiro/specs/simulator-production-visibility-fix/design.md`
- `kiro/specs/simulator-production-visibility-fix/tasks.md`
- `kiro/specs/upi-razorpay-verification/.config.kiro`
- `kiro/specs/upi-razorpay-verification/ARCHITECTURE_CORRECTION.md`
- `kiro/specs/upi-razorpay-verification/CRITICAL_PRODUCTION_FIXES.md`
- `kiro/specs/upi-razorpay-verification/MANUAL_TESTING_CHECKLIST.md`
- `kiro/specs/upi-razorpay-verification/MIGRATION_HYBRID_ARCHITECTURE.md`
- `kiro/specs/upi-razorpay-verification/PRODUCTION_READY_SUMMARY.md`
- `kiro/specs/upi-razorpay-verification/TASK_13.2_IMPLEMENTATION_SUMMARY.md`
- `kiro/specs/upi-razorpay-verification/TASK_16.2_METRICS_IMPLEMENTATION.md`
- `kiro/specs/upi-razorpay-verification/TASK_9.1_COMPLETION_SUMMARY.md`
- `kiro/specs/upi-razorpay-verification/UX_OPTIMIZATION_DIRECT_OPENING.md`
- `kiro/specs/upi-razorpay-verification/bugfix.md`
- `kiro/specs/upi-razorpay-verification/design.md`
- `kiro/specs/upi-razorpay-verification/requirements.md`
- `kiro/specs/upi-razorpay-verification/tasks.md`
- `kiro/specs/user-session-data-leakage-fix/.config.kiro`
- `kiro/specs/user-session-data-leakage-fix/bugfix.md`
- `kiro/specs/user-session-data-leakage-fix/design.md`
- `kiro/specs/user-session-data-leakage-fix/tasks.md`
- `kiro/specs/video-player-shared-object-crash-fix/.config.kiro`
- `kiro/specs/video-player-shared-object-crash-fix/bugfix.md`
- `kiro/specs/video-player-shared-object-crash-fix/design.md`
- `kiro/specs/video-player-shared-object-crash-fix/tasks.md`
- `kiro/specs/voice-ai-queue-system/design.md`
- `kiro/specs/voice-ai-queue-system/requirements.md`
- `kiro/specs/voice-ai-queue-system/tasks.md`
- `kiro/steering/ui-modernization.md`

</details>

<details><summary><code>mcp-screenshots/</code> — 69 files</summary>

- `mcp-screenshots/auto-test/admin_admin_dashboard.png`
- `mcp-screenshots/auto-test/admin_admin_orders.png`
- `mcp-screenshots/auto-test/admin_admin_products.png`
- `mcp-screenshots/auto-test/admin_admin_profile.png`
- `mcp-screenshots/auto-test/admin_admin_routes.png`
- `mcp-screenshots/auto-test/admin_admin_settings.png`
- `mcp-screenshots/auto-test/admin_admin_users.png`
- `mcp-screenshots/auto-test/admin_analytics.png`
- `mcp-screenshots/auto-test/admin_create_product.png`
- `mcp-screenshots/auto-test/admin_delivery_partners.png`
- `mcp-screenshots/auto-test/admin_finance.png`
- `mcp-screenshots/auto-test/admin_finance_reports.png`
- `mcp-screenshots/auto-test/admin_payment_logs.png`
- `mcp-screenshots/auto-test/admin_payment_recovery.png`
- `mcp-screenshots/auto-test/admin_recent_routes.png`
- `mcp-screenshots/auto-test/admin_route_preview.png`
- `mcp-screenshots/auto-test/customer_account.png`
- `mcp-screenshots/auto-test/customer_account_profile.png`
- `mcp-screenshots/auto-test/customer_account_settings.png`
- `mcp-screenshots/auto-test/customer_addresses.png`
- `mcp-screenshots/auto-test/customer_checkout.png`
- `mcp-screenshots/auto-test/customer_customer_dashboard.png`
- `mcp-screenshots/auto-test/customer_edit_profile.png`
- `mcp-screenshots/auto-test/customer_my_orders.png`
- `mcp-screenshots/auto-test/customer_notification_preferences.png`
- `mcp-screenshots/auto-test/customer_notifications.png`
- `mcp-screenshots/auto-test/customer_profile.png`
- `mcp-screenshots/auto-test/customer_settings.png`
- `mcp-screenshots/auto-test/customer_shopping_cart.png`
- `mcp-screenshots/auto-test/debug_debug.png`
- `mcp-screenshots/auto-test/debug_test_otp.png`
- `mcp-screenshots/auto-test/delivery_delivery_dashboard.png`
- `mcp-screenshots/auto-test/delivery_delivery_dashboard__alt_.png`
- `mcp-screenshots/auto-test/delivery_delivery_help.png`
- `mcp-screenshots/auto-test/delivery_delivery_login.png`
- `mcp-screenshots/auto-test/delivery_delivery_profile.png`
- `mcp-screenshots/auto-test/delivery_delivery_profile__alt_.png`
- `mcp-screenshots/auto-test/delivery_delivery_settings.png`
- `mcp-screenshots/auto-test/delivery_delivery_settings__alt_.png`
- `mcp-screenshots/auto-test/delivery_delivery_signup.png`
- `mcp-screenshots/auto-test/delivery_delivery_support.png`
- `mcp-screenshots/auto-test/delivery_earnings_info.png`
- `mcp-screenshots/auto-test/delivery_emergency.png`
- `mcp-screenshots/auto-test/delivery_message_center.png`
- `mcp-screenshots/auto-test/delivery_refer___earn.png`
- `mcp-screenshots/auto-test/delivery_selfie_verification.png`
- `mcp-screenshots/auto-test/public_about_us.png`
- `mcp-screenshots/auto-test/public_become_a_seller.png`
- `mcp-screenshots/auto-test/public_cancellation___returns.png`
- `mcp-screenshots/auto-test/public_careers.png`
- `mcp-screenshots/auto-test/public_categories.png`
- `mcp-screenshots/auto-test/public_contact_us.png`
- `mcp-screenshots/auto-test/public_corporate_info.png`
- `mcp-screenshots/auto-test/public_cs_store_stories.png`
- `mcp-screenshots/auto-test/public_customer_care.png`
- `mcp-screenshots/auto-test/public_customer_login.png`
- `mcp-screenshots/auto-test/public_customer_signup.png`
- `mcp-screenshots/auto-test/public_download_app.png`
- `mcp-screenshots/auto-test/public_help___support.png`
- `mcp-screenshots/auto-test/public_home.png`
- `mcp-screenshots/auto-test/public_menu.png`
- `mcp-screenshots/auto-test/public_privacy_policy.png`
- `mcp-screenshots/auto-test/public_products_listing.png`
- `mcp-screenshots/auto-test/public_search_results.png`
- `mcp-screenshots/auto-test/public_terms___conditions.png`
- `mcp-screenshots/auto-test/shared_message_center.png`
- `mcp-screenshots/auto-test/shared_refer___earn.png`
- `mcp-screenshots/auto-test/shared_ways_to_earn.png`
- `mcp-screenshots/click-homepage.png`

</details>

<details><summary><code>nginx/</code> — 2 files</summary>

- `nginx/nginx.conf`
- `nginx/nginx.prod.conf`

</details>

<details><summary><code>ops/</code> — 3 files</summary>

- `ops/GAMEDAY_PLAYBOOK_TEMPLATE.md`
- `ops/PHASE8_PROPOSAL_OUTLINE.md`
- `ops/WEEKLY_OPS_REPORT_TEMPLATE.md`

</details>

<details><summary><code>packages/</code> — 18 files</summary>

- `packages/i18n/package.json`
- `packages/i18n/src/index.ts`
- `packages/i18n/src/locales/en.json`
- `packages/i18n/src/locales/hi.json`
- `packages/i18n/src/locales/te.json`
- `packages/shared-utils/package.json`
- `packages/shared-utils/src/delivery/deliveryFeeCalculator.ts`
- `packages/shared-utils/src/delivery/index.ts`
- `packages/shared-utils/src/index.ts`
- `packages/shared-utils/src/payment/index.ts`
- `packages/shared-utils/src/payment/paymentStateMachine.ts`
- `packages/shared-utils/src/pincode/index.ts`
- `packages/shared-utils/src/pincode/pincodeValidation.ts`
- `packages/shared-utils/src/timeline/customerOrderTimeline.ts`
- `packages/shared-utils/src/timeline/index.ts`
- `packages/shared-utils/tsconfig.json`
- `packages/types/package.json`
- `packages/types/src/index.ts`

</details>

<details><summary><code>patches/</code> — 1 files</summary>

- `patches/react-native-otp-verify+1.1.8.patch`

</details>

<details><summary><code>playwright-mcp/</code> — 33 files</summary>

- `playwright-mcp/.claude/skills/release.md`
- `playwright-mcp/.devcontainer/devcontainer.json`
- `playwright-mcp/.github/workflows/ci.yml`
- `playwright-mcp/.github/workflows/publish.yml`
- `playwright-mcp/.gitignore`
- `playwright-mcp/.npmignore`
- `playwright-mcp/CLAUDE.md`
- `playwright-mcp/CONTRIBUTING.md`
- `playwright-mcp/Dockerfile`
- `playwright-mcp/LICENSE`
- `playwright-mcp/README.md`
- `playwright-mcp/SECURITY.md`
- `playwright-mcp/cli.js`
- `playwright-mcp/config.d.ts`
- `playwright-mcp/index.d.ts`
- `playwright-mcp/index.js`
- `playwright-mcp/package-lock.json`
- `playwright-mcp/package.json`
- `playwright-mcp/playwright.config.ts`
- `playwright-mcp/roll.js`
- `playwright-mcp/server.json`
- `playwright-mcp/src/README.md`
- `playwright-mcp/tests/capabilities.spec.ts`
- `playwright-mcp/tests/cli.spec.ts`
- `playwright-mcp/tests/click.spec.ts`
- `playwright-mcp/tests/core.spec.ts`
- `playwright-mcp/tests/fixtures.ts`
- `playwright-mcp/tests/library.spec.ts`
- `playwright-mcp/tests/testserver/cert.pem`
- `playwright-mcp/tests/testserver/index.ts`
- `playwright-mcp/tests/testserver/key.pem`
- `playwright-mcp/tests/testserver/san.cnf`
- `playwright-mcp/update-readme.js`

</details>

<details><summary><code>qa/</code> — 59 files</summary>

- `qa/README.md`
- `qa/SYSTEM_SUMMARY.md`
- `qa/agents/DeliveryAgent.mjs`
- `qa/agents/MobileDeliveryAgent.mjs`
- `qa/engine/AIValidator.mjs`
- `qa/engine/AuthSessionManager.mjs`
- `qa/engine/ButtonClickExecutor.mjs`
- `qa/engine/ConsoleMonitor.mjs`
- `qa/engine/DataLoadValidator.mjs`
- `qa/engine/FlowCoverage.mjs`
- `qa/engine/NetworkMonitor.mjs`
- `qa/engine/PageInteractionRunner.mjs`
- `qa/engine/QAEngine.mjs`
- `qa/engine/Reporter.mjs`
- `qa/engine/SocketMonitor.mjs`
- `qa/engine/TestFixtureSeeder.mjs`
- `qa/engine/WorkflowDiscovery.mjs`
- `qa/reports/delivery-launch-readiness.md`
- `qa/reports/delivery-test-report.md`
- `qa/reports/full-interaction-report.md`
- `qa/reports/full-launch-readiness.md`
- `qa/reports/mobile-delivery-report.md`
- `qa/results/audit-run.log`
- `qa/results/coverage-report.json`
- `qa/results/deep-test-report.json`
- `qa/results/delivery-test.json`
- `qa/results/interaction-results.json`
- `qa/results/mobile-delivery-results.json`
- `qa/run-qa.mjs`
- `qa/screenshots/deep-test/admin-analytics.png`
- `qa/screenshots/deep-test/admin-dashboard.png`
- `qa/screenshots/deep-test/admin-orders.png`
- `qa/screenshots/deep-test/admin-products.png`
- `qa/screenshots/deep-test/admin-users.png`
- `qa/screenshots/deep-test/cart.png`
- `qa/screenshots/deep-test/contact.png`
- `qa/screenshots/deep-test/delivery-dashboard.png`
- `qa/screenshots/deep-test/delivery-login.png`
- `qa/screenshots/deep-test/delivery-profile.png`
- `qa/screenshots/deep-test/home.png`
- `qa/screenshots/deep-test/login-otp-sent.png`
- `qa/screenshots/deep-test/login.png`
- `qa/screenshots/deep-test/products-filter.png`
- `qa/screenshots/deep-test/products.png`
- `qa/screenshots/deep-test/responsive-desktop.png`
- `qa/screenshots/deep-test/responsive-mobile.png`
- `qa/screenshots/deep-test/responsive-tablet.png`
- `qa/screenshots/deep-test/search-results.png`
- `qa/screenshots/deep-test/signup.png`
- `qa/screenshots/delivery_after_login.png`
- `qa/screenshots/delivery_earnings.png`
- `qa/screenshots/delivery_login.png`
- `qa/screenshots/interaction/debug/debug/clear_auth___reload_fail.png`
- `qa/screenshots/interaction/debug/debug_page.png`
- `qa/screenshots/interaction/debug/test_otp/show_otp_modal__direct__fail.png`
- `qa/screenshots/interaction/debug/test_otp_page.png`
- `qa/screenshots/interaction/public/categories_page.png`
- `qa/screenshots/interaction/public/products_listing/add_to_cart_fail.png`
- `qa/screenshots/interaction/public/products_listing_page.png`

</details>

<details><summary><code>qodo/</code> — 1 files</summary>

- `qodo/.DS_Store`

</details>

<details><summary><code>release/</code> — 14 files</summary>

- `release/M1_BUILD.md`
- `release/M2_MONEY.md`
- `release/M3_FULFILMENT.md`
- `release/M5_CUSTOMER.md`
- `release/M7_NOTIFICATIONS.md`
- `release/M8_SECURITY.md`
- `release/MOBILE_QA_PLAN.md`
- `release/QA_EXECUTION_REPORT.md`
- `release/README.md`
- `release/RELEASE_CHECKLIST.md`
- `release/VYAPARA_SETU_QA_WORKBOOK.xlsx`
- `release/apply-execution-results.js`
- `release/generate-qa-workbook.js`
- `release/qa/generate_qa_workbook.py`

</details>

<details><summary><code>reports/</code> — 109 files</summary>

- `reports/CHECKOUT_FLOW_REPORT.md`
- `reports/PLAYWRIGHT_AUTH_CRAWL_REPORT.md`
- `reports/PLAYWRIGHT_CRAWL_REPORT.md`
- `reports/baseline.json`
- `reports/checkout-flow/1-product.png`
- `reports/checkout-flow/2-cart.png`
- `reports/checkout-flow/3-checkout.png`
- `reports/checkout-flow/4-cod-selected.png`
- `reports/checkout-flow/5-after-place.png`
- `reports/checkout-flow/steps.json`
- `reports/crawl-auth/admin-admin-profile.png`
- `reports/crawl-auth/admin-analytics.png`
- `reports/crawl-auth/admin-dashboard.png`
- `reports/crawl-auth/admin-delivery-boys.png`
- `reports/crawl-auth/admin-finance.png`
- `reports/crawl-auth/admin-orders.png`
- `reports/crawl-auth/admin-payments.png`
- `reports/crawl-auth/admin-product-new.png`
- `reports/crawl-auth/admin-products.png`
- `reports/crawl-auth/admin-routes.png`
- `reports/crawl-auth/admin-settings.png`
- `reports/crawl-auth/admin-users.png`
- `reports/crawl-auth/customer-account.png`
- `reports/crawl-auth/customer-addresses.png`
- `reports/crawl-auth/customer-cart.png`
- `reports/crawl-auth/customer-checkout.png`
- `reports/crawl-auth/customer-dashboard.png`
- `reports/crawl-auth/customer-notification-prefs.png`
- `reports/crawl-auth/customer-orders.png`
- `reports/crawl-auth/customer-profile.png`
- `reports/crawl-auth/customer-settings.png`
- `reports/crawl-auth/results.json`
- `reports/crawl/about-us.png`
- `reports/crawl/become-seller.png`
- `reports/crawl/cancellation.png`
- `reports/crawl/careers.png`
- `reports/crawl/categories.png`
- `reports/crawl/contact-us.png`
- `reports/crawl/corporate-information.png`
- `reports/crawl/cs-store-stories.png`
- `reports/crawl/customer-care.png`
- `reports/crawl/delivery-login.png`
- `reports/crawl/delivery-signup.png`
- `reports/crawl/download-app.png`
- `reports/crawl/help-support.png`
- `reports/crawl/home.png`
- `reports/crawl/login.png`
- `reports/crawl/menu.png`
- `reports/crawl/privacy.png`
- `reports/crawl/products.png`
- `reports/crawl/results.json`
- `reports/crawl/search.png`
- `reports/crawl/signup.png`
- `reports/crawl/terms.png`
- `reports/web-audit/results.json`
- `reports/web-audit/screenshots/about-us.png`
- `reports/web-audit/screenshots/admin-analytics.png`
- `reports/web-audit/screenshots/admin-dashboard.png`
- `reports/web-audit/screenshots/admin-delivery-boys.png`
- `reports/web-audit/screenshots/admin-finance.png`
- `reports/web-audit/screenshots/admin-ops-finance.png`
- `reports/web-audit/screenshots/admin-ops-payments-recovery.png`
- `reports/web-audit/screenshots/admin-orders.png`
- `reports/web-audit/screenshots/admin-payments.png`
- `reports/web-audit/screenshots/admin-product-new.png`
- `reports/web-audit/screenshots/admin-products.png`
- `reports/web-audit/screenshots/admin-profile.png`
- `reports/web-audit/screenshots/admin-routes-preview.png`
- `reports/web-audit/screenshots/admin-routes-recent.png`
- `reports/web-audit/screenshots/admin-routes.png`
- `reports/web-audit/screenshots/admin-settings.png`
- `reports/web-audit/screenshots/admin-users.png`
- `reports/web-audit/screenshots/become-seller.png`
- `reports/web-audit/screenshots/cancellation.png`
- `reports/web-audit/screenshots/careers.png`
- `reports/web-audit/screenshots/categories.png`
- `reports/web-audit/screenshots/contact-us.png`
- `reports/web-audit/screenshots/corporate-information.png`
- `reports/web-audit/screenshots/cs-store-stories.png`
- `reports/web-audit/screenshots/cust-account-edit.png`
- `reports/web-audit/screenshots/cust-account-notifications.png`
- `reports/web-audit/screenshots/cust-account-profile.png`
- `reports/web-audit/screenshots/cust-account-settings.png`
- `reports/web-audit/screenshots/cust-account.png`
- `reports/web-audit/screenshots/cust-addresses.png`
- `reports/web-audit/screenshots/cust-cart.png`
- `reports/web-audit/screenshots/cust-checkout.png`
- `reports/web-audit/screenshots/cust-dashboard.png`
- `reports/web-audit/screenshots/cust-message-center.png`
- `reports/web-audit/screenshots/cust-notification-prefs.png`
- `reports/web-audit/screenshots/cust-orders.png`
- `reports/web-audit/screenshots/cust-profile.png`
- `reports/web-audit/screenshots/cust-refer.png`
- `reports/web-audit/screenshots/cust-settings.png`
- `reports/web-audit/screenshots/cust-ways-to-earn.png`
- `reports/web-audit/screenshots/customer-care.png`
- `reports/web-audit/screenshots/delivery-login.png`
- `reports/web-audit/screenshots/delivery-signup.png`
- `reports/web-audit/screenshots/download-app.png`
- `reports/web-audit/screenshots/help-support.png`
- `reports/web-audit/screenshots/home.png`
- `reports/web-audit/screenshots/login.png`
- `reports/web-audit/screenshots/menu.png`
- `reports/web-audit/screenshots/privacy.png`
- `reports/web-audit/screenshots/product-detail.png`
- `reports/web-audit/screenshots/products.png`
- `reports/web-audit/screenshots/search.png`
- `reports/web-audit/screenshots/signup.png`
- `reports/web-audit/screenshots/terms.png`

</details>

<details><summary><code>scripts/</code> — 18 files</summary>

- `scripts/deep-test-all.mjs`
- `scripts/delivery-lifecycle-verify.sh`
- `scripts/dev-mobile-local.sh`
- `scripts/e2e-smoke-test.js`
- `scripts/fix-ip.sh`
- `scripts/mcp-crawl-pages.ts`
- `scripts/mcp-crawl.sh`
- `scripts/mcp-demo-click.ts`
- `scripts/mongo-init.js`
- `scripts/mongo-rs-init.sh`
- `scripts/ollama-playwright-test.mjs`
- `scripts/protect-env.sh`
- `scripts/setup-dev-env.sh`
- `scripts/test-all-pages.mjs`
- `scripts/test-all-pages.sh`
- `scripts/validate-deployment.sh`
- `scripts/validate-i18n.js`
- `scripts/visual-check.js`

</details>

<details><summary><code>services/</code> — 4 files</summary>

- `services/embedding-service/README.md`
- `services/embedding-service/main.py`
- `services/embedding-service/requirements.txt`
- `services/embedding-service/start.sh`

</details>

<details><summary><code>tests/</code> — 3 files</summary>

- `tests/generated/auth-flow.spec.ts`
- `tests/load/address-validation.yml`
- `tests/load/payment-processing.yml`

</details>

<details><summary><code>vscode/</code> — 2 files</summary>

- `vscode/extensions.json`
- `vscode/settings.json`

</details>

<details><summary><code>windsurf/</code> — 2 files</summary>

- `windsurf/mcp.json`
- `windsurf/workflows/checkout.md`

</details>

