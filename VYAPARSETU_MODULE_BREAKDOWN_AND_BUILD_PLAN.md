# VyaparSetu --- End-to-End Module Breakdown and Build Plan

**Web + Android/iOS Mobile + Backend \| Starting-from-zero
implementation blueprint**

> **Purpose:** Use this document as the working blueprint to build
> VyaparSetu module by module, test each module independently, and
> integrate the modules in a controlled order.
>
> **Source basis:** Prepared using the uploaded
> `PROJECT_DOCUMENTATION(1).md` repository audit. Existing code paths
> and technologies mentioned below are based on that audit. Proposed
> module boundaries, acceptance criteria, build order, and example API
> contracts are architecture recommendations---not claims that those
> exact contracts already exist.
>
> **Important:** This is a rebuild/development blueprint, not an
> instruction to delete or replace the existing project. Before moving
> or rewriting any existing implementation, inspect the current source
> and identify the canonical path. The audit explicitly notes legacy and
> newer backend structures, overlapping payment/delivery-fee paths, and
> incomplete runtime verification.

------------------------------------------------------------------------

## 1. Product Scope

VyaparSetu is an India-focused commerce, delivery, and operations
platform. The repository contains: - A customer-facing React/Vite
website - An Expo/React Native mobile application (Android and iOS; not
a separately authored Kotlin UI) - An Express/TypeScript backend API -
Admin and delivery-partner experiences - Shared workspace packages -
MongoDB/Mongoose persistence, Redis/BullMQ jobs, and Socket.IO real-time
functionality - External integrations such as Razorpay, UPI, Cloudinary,
Maps, search, SMS/email, push notifications, and Sentry

### Product roles

  -----------------------------------------------------------------------
  Role                    Main responsibility     Primary surfaces
  ----------------------- ----------------------- -----------------------
  Guest                   Browse public catalog   Web, mobile
                          and start               
                          registration/login      

  Customer                Shop, checkout, pay,    Web, mobile
                          track orders, manage    
                          account                 

  Admin                   Manage catalog,         Web; mobile admin
                          customers, orders,      navigation exists
                          inventory, delivery,    
                          finance, support,       
                          settings                

  Delivery partner        Manage availability,    Web; mobile delivery
                          accept/execute          navigation exists
                          deliveries, location,   
                          earnings, COD           

  System/background       Process queues,         Backend/worker
  worker                  notifications, retries, 
                          reconciliation and      
                          scheduled work          
  -----------------------------------------------------------------------

### Core customer journey

`Open app/site → choose location/address → browse/search products → product detail → cart → validate serviceability → checkout → create order/payment → confirm order → fulfill → track delivery → receive notifications → order history`

The exact payment/order/inventory sequence must be established from the
canonical implementation for COD, UPI, and Razorpay separately. Do not
assume a single sequence until the existing services are traced.

------------------------------------------------------------------------

## 2. Architecture Recommendation

Start with a **modular monolith**: - One backend deployment/API
initially - One shared database initially - Business logic separated
into modules with clear ownership - Web and mobile clients consume the
same backend contracts - Shared packages contain genuinely cross-client
utilities/types---not business logic duplicated across clients - Modules
integrate through services, interfaces, and domain events where
appropriate

Do not start by creating many independent microservices. Module
independence means a module can be developed, tested, and understood
separately; it does not require separate deployment.

### High-level architecture

``` text
Customer Web ─────┐
Admin Web ────────┤
Delivery Web ─────┤
                  ├── Shared API contracts / API client
Customer Mobile ─┤
Admin Mobile ─────┤
Delivery Mobile ──┘
                         │
                  Express API
                         │
       ┌─────────────────┼────────────────────┐
       │                 │                    │
  Business modules   Shared platform     External adapters
       │                 │                    │
   MongoDB          Redis / BullMQ       Payment / Maps /
   Mongoose         Socket.IO             Media / Search /
                    Logging / config      SMS / Email / Push
```

### Recommended backend module layout

``` text
backend/src/
  modules/
    identity/
    customer-profile/
    catalog/
    search/
    cart/
    serviceability/
    checkout/
    inventory/
    orders/
    payments/
    delivery/
    notifications/
    media/
    reviews/
    support/
    referrals/
    admin/
    analytics/
  platform/
    database/
    cache/
    queue/
    realtime/
    auth/
    logging/
    errors/
    config/
  app/
    routes/
    middleware/
```

Use the current repository's conventions where they are sound. This
layout is a target boundary, not a mandate to rename all existing
folders at once.

### Recommended module structure

A module can use only the folders it needs:

``` text
module-name/
  domain/          # entities, rules, status transitions
  application/     # use cases / orchestration
  infrastructure/  # database/provider adapters
  http/            # routes, controllers, validators, DTOs
  events/           # events emitted/consumed
  tests/
  README.md
```

Avoid adding empty layers merely to match a pattern. Keep simple modules
simple.

------------------------------------------------------------------------

## 3. Module Ownership and Dependency Rules

### Module ownership

  -----------------------------------------------------------------------
  Module                              Owns
  ----------------------------------- -----------------------------------
  Identity                            Credentials, authentication,
                                      sessions, role identity

  Customer profile                    Profile details, addresses,
                                      preferences, account settings

  Catalog                             Product/category information and
                                      publication rules

  Search                              Search indexing/query behavior and
                                      search providers

  Cart                                User cart state and cart item
                                      operations

  Serviceability                      Pincode/address serviceability and
                                      delivery-fee policy

  Checkout                            Checkout validation and
                                      coordination before order/payment

  Inventory                           Stock, reservations, adjustments
                                      and stock ledger

  Orders                              Order record, order lifecycle,
                                      order history and order events

  Payments                            Payment records, provider
                                      interaction, verification, refunds,
                                      reconciliation

  Delivery                            Partner lifecycle, assignment,
                                      execution, route/location and COD

  Notifications                       Notification requests, delivery
                                      attempts, retry/outbox and receipts

  Media                               Upload lifecycle, image/video
                                      assets and media provider

  Reviews                             Product reviews and review
                                      moderation

  Support                             Support requests, messages and
                                      issue status

  Referrals                           Referral codes, attribution and
                                      reward rules

  Admin                               Admin-only orchestration/views;
                                      should call domain modules, not
                                      duplicate their rules

  Analytics                           Reporting/read models and metrics;
                                      should not become the source of
                                      truth for transactions
  -----------------------------------------------------------------------

### Dependency rules

1.  Web and mobile call backend APIs; they must not access MongoDB
    directly.
2.  Admin UI uses the same catalog/order/payment/inventory/delivery
    rules as customer or delivery interfaces.
3.  Payments owns payment state transitions; other modules request
    payment operations through its interface.
4.  Orders owns order lifecycle; payment provider callbacks must use the
    canonical order/payment finalization flow.
5.  Inventory owns stock and reservation mutations.
6.  Delivery owns delivery-partner execution state; order status changes
    must be coordinated through defined order/delivery transitions.
7.  Notifications are triggered through a notification interface/event,
    not hard-coded provider calls in every module.
8.  Shared packages may contain types, validators, constants and pure
    utilities. They must not import backend-only database models or
    secrets.
9.  Avoid circular dependencies. If two modules need each other,
    introduce an application-level interface or event.
10. Never expose secret provider keys in web/mobile bundles. Public
    client keys/config may be exposed only when intended.

------------------------------------------------------------------------

## 4. Module 0 --- Foundation and Shared Platform

**Build this first.** It creates the base that all later modules depend
on.

### Scope

-   Workspace/package boundaries
-   TypeScript and lint/build conventions
-   Runtime configuration
-   API response/error conventions
-   Logging and request IDs
-   Database connection lifecycle
-   Auth middleware foundation
-   API client foundations for web/mobile
-   Shared types/utilities
-   Test conventions
-   Docker local development

### Web foundation

-   React/Vite application bootstrap
-   Router and layouts
-   API base URL configuration
-   Redux Toolkit/RTK Query setup
-   Global loading/error/empty states
-   Error boundary
-   Responsive design tokens and reusable UI primitives

### Mobile foundation

-   Expo application bootstrap
-   Root navigation and role-based navigation shell
-   Redux Toolkit/persistence setup
-   Safe-area and keyboard handling
-   API client and token handling
-   Connectivity/offline indicators
-   Error boundary
-   App configuration and environment variables

### Backend foundation

-   Express app construction and server bootstrap
-   Middleware order
-   Health endpoints
-   Error handler
-   Request validation
-   Database connection
-   Redis connection
-   Socket.IO initialization
-   Queue/worker registration
-   OpenAPI/API documentation conventions

### Existing audited entry points to inspect

-   `backend/src/index.ts`
-   `backend/src/createApp.ts`
-   `backend/src/config/database.ts`
-   `frontend/src/main.tsx`
-   `frontend/src/App.tsx`
-   `frontend/src/store/api.ts`
-   `frontend/src/config/runtime.ts`
-   `frontend/vite.config.ts`
-   `apps/customer-app/index.ts`
-   `apps/customer-app/App.tsx`
-   `apps/customer-app/src/navigation/RootNavigator.tsx`
-   `docker-compose.yml`

### Acceptance criteria

-   Web starts and can call the local API.
-   Mobile starts on a simulator/device and can call the local API using
    a device-reachable URL.
-   Backend health and database readiness are observable.
-   One consistent error shape is used by API responses.
-   No secrets are committed.
-   Unit tests and lint/build commands are documented and reproducible.

------------------------------------------------------------------------

## 5. Module 1 --- Identity, Authentication and Account

### Responsibilities

-   Registration/login/logout
-   OTP and phone verification
-   Google OAuth where configured
-   Password reset/change
-   Access/refresh session lifecycle
-   Role identity: customer/admin/delivery
-   Account security and deletion initiation
-   Authentication guards and permission checks

### Web screens

-   Login
-   Signup
-   OTP verification
-   Forgot/reset password
-   Session-expired handling
-   Protected route wrapper
-   Account security section

### Mobile screens

-   Login/signup
-   OTP verification
-   Password recovery
-   Auth loading/bootstrap
-   Session-expired/re-auth flow

### Backend use cases

-   Register user
-   Authenticate user
-   Verify OTP
-   Refresh session
-   Revoke session/logout
-   Get current identity
-   Request password reset
-   Complete password reset

### Data ownership

Existing audit references include `User`, `PendingUser`, `Otp`, and
`UserSession` models. Confirm actual schema and avoid creating duplicate
user/session models.

### Acceptance criteria

-   Invalid credentials are rejected safely.
-   OTP expiry/attempt limits are enforced server-side.
-   Tokens are stored securely per platform.
-   Role-based authorization is enforced on backend routes, not only in
    UI.
-   Logout/revocation behavior is tested.
-   Auth works on web and mobile against the same API.

------------------------------------------------------------------------

## 6. Module 2 --- Customer Profile, Address and Preferences

### Responsibilities

-   Profile details
-   Saved addresses
-   Default address
-   Address validation/geocoding integration
-   User preferences
-   Notification preferences
-   Account settings

### Web screens

-   Profile
-   Edit profile
-   Address list
-   Add/edit address
-   Settings
-   Notification preferences

### Mobile screens

-   Account/profile
-   Edit profile
-   Address book
-   Add/edit address
-   Settings/preferences

### Backend use cases

-   Get/update profile
-   Create/update/delete address
-   Set default address
-   Get/update preferences

### Dependencies

Identity, shared address/pincode utilities, Maps/geocoding adapter if
enabled.

### Acceptance criteria

-   User can only read/update their own profile and addresses unless an
    authorized admin operation is used.
-   Address validation is server-side where required.
-   Default address behavior is deterministic.
-   Web and mobile display the same saved address data.

------------------------------------------------------------------------

## 7. Module 3 --- Catalog and Product Management

### Responsibilities

-   Product/category reads
-   Product details
-   Product publication/visibility rules
-   Product images/media references
-   Price and descriptive content
-   Product administration
-   Product version/history if used

### Customer web screens

-   Home/catalog
-   Product listing
-   Category listing
-   Product detail
-   Product search entry
-   Product availability state

### Mobile screens

-   Home
-   Categories
-   Product list
-   Product detail
-   Product image gallery

### Admin web/mobile screens

-   Product list
-   Create product
-   Edit product
-   Product status/publish
-   Category management
-   Product image management

### Backend use cases

-   List products
-   Get product detail
-   List categories
-   Create/update/archive product (admin)
-   Publish/unpublish product
-   Validate product data

### Existing audit references

-   `backend/src/models/Product.ts`
-   `backend/src/models/ProductVersion.ts`
-   Backend catalog/product domain folders
-   Web product pages/components
-   Mobile product screens

### Acceptance criteria

-   Product listing supports pagination/filtering.
-   Product detail has a stable product identifier.
-   Unpublished/unavailable products are not purchasable.
-   Admin operations require authorization.
-   Product media is stored as media references, not arbitrary untrusted
    URLs.
-   Product price/stock shown by clients is informational; checkout
    revalidates.

------------------------------------------------------------------------

## 8. Module 4 --- Search and Discovery

### Responsibilities

-   Catalog text search
-   Suggestions/autocomplete
-   Filters and sorting
-   Search indexing
-   Optional Algolia integration
-   Optional semantic search/Qdrant/embedding service
-   Personalized search only if its rules are defined

### Web/mobile

-   Search screen/input
-   Suggestions
-   Results page
-   Filters/sort
-   No-results and search-error states

### Backend

-   Search query validation
-   Search provider adapter
-   Database fallback
-   Index update hooks
-   Provider health/fallback behavior

### Acceptance criteria

-   Search works without an external provider if a database fallback is
    intended.
-   Provider failure does not crash the catalog.
-   Search result IDs and product detail IDs match.
-   Search integration is tested with provider mocked and provider
    disabled.
-   Semantic search is not considered complete merely because
    Qdrant/embedding packages exist; verify the full ingestion and query
    path.

------------------------------------------------------------------------

## 9. Module 5 --- Cart

### Responsibilities

-   Cart retrieval
-   Add/remove item
-   Update quantity
-   Clear cart
-   Cart validation
-   Subtotal estimate
-   Product availability warnings

### Web screens/components

-   Cart page
-   Cart drawer/header count
-   Quantity controls
-   Empty cart
-   Out-of-stock/price-changed notices

### Mobile screens/components

-   Cart tab
-   Quantity controls
-   Empty cart
-   Cart validation notices

### Backend use cases

-   Get cart
-   Add item
-   Update item quantity
-   Remove item
-   Clear cart
-   Validate cart

### Existing audit references

-   `backend/src/routes/cart.ts`
-   `backend/src/models/Cart.ts`
-   Web cart state/API
-   Mobile cart screen/store

### Acceptance criteria

-   Quantity must be positive and within allowed limits.
-   Client-supplied price is never authoritative.
-   Cart survives expected login/session behavior.
-   Product removal/stock changes are handled gracefully.
-   Cart API tests cover invalid product IDs and unavailable products.

------------------------------------------------------------------------

## 10. Module 6 --- Serviceability and Delivery Fee

### Responsibilities

-   Pincode/location serviceability
-   Warehouse/service-area matching
-   Delivery eligibility
-   Delivery fee calculation
-   Estimated delivery information if supported

### Web/mobile

-   Location/pincode selector
-   Address serviceability check
-   Delivery unavailable state
-   Fee and serviceability summary during checkout

### Backend

-   Check serviceability
-   Calculate delivery fee
-   Resolve warehouse/service area
-   Return a structured result

### Existing audit warning

The repository documentation identifies legacy `/delivery-fee` and
enhanced `/delivery-fee-v2` paths. Before building, determine the
canonical path and retire/wrap the other only after dependency analysis.

### Acceptance criteria

-   Same address produces consistent serviceability/fee on web and
    mobile.
-   Fee is calculated on the server.
-   Invalid pincode/address input is rejected.
-   No client can bypass serviceability by editing request data.

------------------------------------------------------------------------

## 11. Module 7 --- Checkout

### Responsibilities

-   Select/confirm address
-   Validate cart
-   Validate serviceability
-   Apply coupon if supported
-   Calculate server-side totals
-   Select payment method
-   Create a checkout session/order intent
-   Present final confirmation

### Web screens

-   Checkout
-   Address selection
-   Delivery fee/availability
-   Coupon entry
-   Payment method selection
-   Order/payment processing state
-   Checkout error/retry state

### Mobile screens

-   Checkout
-   Address selection
-   Coupon
-   Payment method
-   Processing/confirmation

### Backend use cases

-   Validate checkout
-   Calculate final amount
-   Apply/remove coupon
-   Initiate checkout using canonical order/payment orchestration

### Acceptance criteria

-   Server recomputes price, discount, delivery fee, tax and total.
-   Cart and stock are revalidated.
-   Duplicate submission is safely handled.
-   Checkout returns a stable reference and next action.
-   Payment-specific sequence is documented for COD, UPI and Razorpay.

------------------------------------------------------------------------

## 12. Module 8 --- Inventory

### Responsibilities

-   Stock quantity
-   Stock reservation
-   Reservation expiry/release
-   Stock adjustment
-   Stock ledger/audit
-   Low-stock threshold and alert

### Admin screens

-   Inventory list
-   Stock details
-   Adjustment form
-   Reservation/stock history
-   Low-stock view

### Backend use cases

-   Get available stock
-   Reserve stock
-   Confirm reservation
-   Release reservation
-   Adjust stock with reason
-   Query stock history

### Existing audit references

-   `InventoryReservation`
-   `InventoryAdjustment`
-   Product stock fields
-   Existing payment/order CI safeguards

### Acceptance criteria

-   Concurrent checkout cannot oversell beyond defined policy.
-   Stock changes are auditable.
-   Reservation idempotency is enforced.
-   Cancellation/failure releases stock when applicable.
-   Do not change reservation/finalization logic without running
    existing invariant checks.

------------------------------------------------------------------------

## 13. Module 9 --- Orders

### Responsibilities

-   Order creation record
-   Order number/reference
-   Order item snapshot
-   Order history/detail
-   Order status lifecycle
-   Cancellation eligibility
-   Order events/audit trail
-   Customer/admin order views

### Customer web/mobile

-   Order success
-   Order list/history
-   Order detail
-   Order tracking
-   Cancel order (when eligible)

### Admin web/mobile

-   Order list
-   Order detail
-   Status/fulfillment view
-   Assignment actions
-   Cancellation/refund review where authorized

### Backend use cases

-   Create order through checkout orchestration
-   Get customer orders
-   Get order detail
-   Cancel order
-   Record order event
-   Update order status through approved transition

### Existing audit references

-   `Order`
-   `OrderEvent`
-   Backend order domain/routes
-   Web/mobile order history/detail/tracking screens

### Acceptance criteria

-   Order item price/name/quantity is snapshotted at purchase.
-   Status transitions are validated server-side.
-   Customers cannot access another customer's order.
-   Admin actions are audited.
-   Duplicate order creation is prevented with idempotency where needed.

------------------------------------------------------------------------

## 14. Module 10 --- Payments and Refunds

### Responsibilities

-   Payment intent/record
-   Razorpay integration
-   UPI flow and verification
-   Provider webhook handling
-   Payment status transitions
-   Failed/pending payment recovery
-   Refunds
-   Reconciliation

### Web/mobile

-   Payment method selection
-   Provider checkout/native flow
-   Payment pending/success/failure
-   Retry payment
-   Payment receipt/status

### Backend

-   Create payment
-   Verify payment
-   Handle webhook
-   Update payment state
-   Refund payment
-   Reconcile pending/unknown states

### Existing audit warning

The documentation notes newer payment domain code alongside legacy
finance/payment routes. Identify one canonical payment authority and
finalizer before modifying this module. Keep existing CI guards for
status transitions, idempotency, webhook safety, inventory reservation
and UPI verification.

### Acceptance criteria

-   Payment success is verified server-side.
-   Webhook signature is verified.
-   Webhook processing is idempotent.
-   Client redirect/result is not treated as proof of payment.
-   Payment and order states cannot contradict each other.
-   Provider secrets never reach clients or logs.
-   Sandbox/test-provider scenarios cover success, failure, timeout,
    duplicate callback and delayed callback.

------------------------------------------------------------------------

## 15. Module 11 --- Delivery Partner and Fulfillment

### Responsibilities

-   Delivery partner registration/login/profile
-   KYC/status
-   Online/offline availability
-   Order assignment
-   Accept/reject assignment
-   Pickup and delivery workflow
-   Location updates
-   Route information
-   Earnings
-   COD collection and settlement

### Customer web/mobile

-   Order tracking
-   Delivery status timeline
-   Delivery partner details where permitted
-   Contact/support entry

### Delivery web/mobile

-   Delivery dashboard
-   Assigned orders
-   Order details
-   Accept/reject
-   Pickup confirmation
-   Start/complete delivery
-   Location/route
-   Earnings/COD
-   Profile/KYC/settings

### Admin web/mobile

-   Delivery partner list/details
-   Assignment
-   Route planning/preview
-   Delivery status monitoring
-   Earnings/settlement review

### Existing audit references

-   `DeliveryBoy`
-   `DeliveryAttempt`
-   `DeliveryEarning`
-   `Route`
-   `CodCollection`
-   `RiderWallet`
-   `SettlementHistory`
-   `DeliveryNavigator.tsx` and delivery screens/hooks

### Acceptance criteria

-   Only authorized delivery partner can update their assigned delivery.
-   Assignment and delivery transitions are validated.
-   Location permission is requested transparently and only used for
    required delivery functionality.
-   Background location behavior is tested on real devices.
-   Customer tracking does not expose sensitive partner/customer data.
-   COD collection and settlement are auditable.

------------------------------------------------------------------------

## 16. Module 12 --- Notifications and Communication

### Responsibilities

-   In-app notifications
-   Push notification registration
-   Email/SMS provider adapters
-   Notification templates
-   Delivery attempts and receipts
-   Retry/dead-letter handling
-   Notification audit/outbox

### Web/mobile

-   Notification list
-   Read/unread
-   Notification preferences
-   Push permission/token lifecycle
-   Deep link to order/support/etc.

### Backend

-   Create notification request
-   Queue notification
-   Send through provider adapter
-   Record result
-   Retry transient failure
-   Process delivery receipt where supported

### Existing audit references

-   `Notification`
-   `NotificationAudit`
-   `DeviceToken` / `UserDeviceToken`
-   `PushReceipt`
-   `PushRetry`
-   `OutboxEvent`
-   Expo push setup and SMS/email integrations

### Acceptance criteria

-   Business transactions do not fail merely because an optional
    notification provider is unavailable.
-   Retries are bounded and observable.
-   Duplicate notifications are controlled.
-   Push tokens can be refreshed/revoked.
-   Provider credentials and delivery status are not logged with
    sensitive payloads.

------------------------------------------------------------------------

## 17. Module 13 --- Media and Uploads

### Responsibilities

-   Product image upload
-   Profile image if supported
-   Temporary upload lifecycle
-   Media validation
-   Cloudinary adapter
-   Video registry if used

### Web/mobile

-   Upload picker
-   Preview
-   Upload progress
-   Error/retry
-   Remove/replace media

### Backend

-   Validate MIME/type/size
-   Authorize upload
-   Create upload reference
-   Verify provider result
-   Delete/expire temporary assets

### Acceptance criteria

-   File type and size are validated.
-   Upload permission is role-based.
-   Temporary uploads expire or are cleaned up.
-   Public/private media policy is explicit.
-   Provider outage is handled with useful errors.

------------------------------------------------------------------------

## 18. Module 14 --- Reviews, Support and Referrals

These can be separate modules or a later grouped milestone. Keep their
data ownership separate.

### Reviews

-   Create/edit/delete own review within policy
-   Product review list
-   Rating summary
-   Admin moderation
-   Review validation

### Support

-   Create support request
-   Request details/status
-   Messages/attachments if supported
-   Admin support queue
-   Status and resolution

### Referrals

-   Referral code/link
-   Attribution
-   Eligibility
-   Reward status
-   Referral history

### Existing audit references

Review route is documented under `/products/:productId/reviews`;
support, message center, referral and refer-and-earn paths exist. Some
routes may be placeholders/ComingSoon, so verify behavior before marking
complete.

### Acceptance criteria

-   User can access only their own support/referral records unless
    authorized.
-   Reviews follow defined purchase/moderation rules.
-   Referral rewards are server-calculated and idempotent.
-   UI route presence is not considered feature completion.

------------------------------------------------------------------------

## 19. Module 15 --- Admin and Business Operations

Admin is a collection of workflows over the domain modules, not a second
implementation of their business logic.

### Admin areas

-   Dashboard
-   Product/catalog management
-   Customer management
-   Orders
-   Inventory
-   Delivery partners and route planning
-   Payment logs/recovery
-   Finance/refunds
-   Notifications/analytics
-   Reports
-   Support
-   Settings

### Admin web

Use the existing admin route group and feature-specific pages as
inventory. Build the admin shell, navigation, permission-aware actions,
tables, filters, details and forms.

### Admin mobile

The repository has an `AdminNavigator.tsx` and admin screens. Decide
which tasks truly need mobile support; do not assume every web admin
screen must be reproduced on mobile in the first release.

### Acceptance criteria

-   Backend enforces admin permissions.
-   Sensitive operations require confirmation and audit records.
-   Admin actions call canonical domain services.
-   Lists support pagination/filtering.
-   Destructive actions have clear feedback and recovery policy.

------------------------------------------------------------------------

## 20. Module 16 --- Analytics, Monitoring and Operations

### Responsibilities

-   Operational dashboard data
-   Sales/order summaries
-   Inventory/delivery metrics
-   Health/metrics endpoints
-   Queue visibility
-   Reconciliation/recovery tools
-   Sentry/error reporting
-   Audit and incident support

### Acceptance criteria

-   Metrics are clearly labeled with time range and source.
-   Analytics queries do not block transactional requests.
-   Sensitive fields are excluded.
-   Health checks distinguish service readiness from basic process
    liveness.
-   Historical audit reports are not treated as current runtime proof.

------------------------------------------------------------------------

## 21. Web and Mobile Screen Inventory by Role

### Customer website

-   Home
-   Login/signup/OTP
-   Product listing/category
-   Search/results
-   Product detail
-   Cart
-   Checkout
-   Order success
-   Orders/history
-   Order detail/tracking
-   Profile/account
-   Addresses
-   Settings/preferences
-   Notifications
-   Help/support
-   Referral/review screens where enabled

### Customer mobile

-   Root auth/loading flow
-   Home tab
-   Categories tab
-   Cart tab
-   Orders tab
-   Account tab
-   Search
-   Product detail/reviews
-   Checkout
-   Address book
-   Order success/detail/tracking
-   Profile/settings
-   Notifications
-   Referral/help screens where enabled

### Admin website

-   Admin dashboard
-   Products/categories
-   Users/customers
-   Orders/details
-   Inventory
-   Delivery partners
-   Route planning/map
-   Analytics/reports
-   Finance/payment logs/recovery
-   Notifications
-   Support
-   Settings/profile

### Admin mobile

-   Admin navigator and screens present in repository; verify exact
    screen list and prioritize mobile-critical operations.

### Delivery website/mobile

-   Signup/login
-   Dashboard
-   Assigned orders
-   Order detail
-   Pickup/delivery actions
-   Route/location
-   Profile/KYC
-   Earnings/COD
-   Support/messages
-   Settings/emergency/help

------------------------------------------------------------------------

## 22. Cross-Client API Contract

Create a contract for every module before implementing its UI. Use
existing route paths when they are canonical; examples below are
**illustrative names only**.

  -----------------------------------------------------------------------
  Domain                              Example contract group
  ----------------------------------- -----------------------------------
  Identity                            `/api/auth/*`, `/api/users/me`

  Profile/address                     `/api/users/me`, `/api/addresses/*`

  Catalog                             `/api/products`,
                                      `/api/products/:id`,
                                      `/api/categories`

  Search                              `/api/search`,
                                      `/api/search/suggestions`

  Cart                                `/api/cart`

  Serviceability                      `/api/serviceability`, delivery-fee
                                      endpoint chosen as canonical

  Checkout                            `/api/checkout/validate`,
                                      `/api/checkout/submit`

  Orders                              `/api/orders`, `/api/orders/:id`,
                                      `/api/orders/:id/cancel`

  Payments                            `/api/payments/*`, provider webhook
                                      endpoint

  Inventory                           admin/internal inventory endpoints

  Delivery                            `/api/delivery/*`,
                                      `/api/admin/delivery/*`

  Notifications                       `/api/notifications`,
                                      `/api/device-tokens`

  Media                               `/api/media/*`

  Reviews                             `/api/products/:id/reviews`

  Support                             `/api/support/*`

  Referrals                           `/api/referrals/*`
  -----------------------------------------------------------------------

### Contract standard

Every endpoint should document: - Method and path - Auth/role
requirement - Request schema - Response schema - Error codes -
Pagination/filtering - Idempotency requirement - Side effects/events -
Tests

Suggested response shape (adapt to existing API conventions):

``` json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

Suggested error shape:

``` json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request could not be validated",
    "details": {}
  }
}
```

Do not change all existing API response formats in one large migration.
Establish the current convention, then standardize incrementally.

------------------------------------------------------------------------

## 23. End-to-End Build Order

Build and integrate in milestones. Each milestone should leave the app
runnable.

### Milestone 0 --- Foundation

-   Workspace and local environment
-   Backend health
-   Web shell
-   Mobile shell
-   API clients
-   Shared error/loading components
-   CI/test baseline

**Demo:** Web and mobile launch; both reach the local API.

### Milestone 1 --- Identity and profile

-   Register/login/OTP
-   Role-aware navigation
-   Profile and addresses

**Demo:** Customer signs in on web and mobile and sees the same
account/address data.

### Milestone 2 --- Catalog and media

-   Product/category API
-   Admin product management
-   Product images
-   Customer listing/detail

**Demo:** Admin creates/publishes product; web and mobile display it.

### Milestone 3 --- Search and cart

-   Search
-   Add/update/remove cart
-   Cart persistence and validation

**Demo:** Customer searches and builds the same server-backed cart on
either client.

### Milestone 4 --- Serviceability and checkout

-   Pincode/address serviceability
-   Delivery fee
-   Server-side total calculation
-   Checkout validation

**Demo:** Invalid service area is blocked; valid checkout shows
server-calculated total.

### Milestone 5 --- Inventory and orders

-   Reservation rules
-   Order lifecycle
-   Order history/detail
-   Cancellation policy

**Demo:** A valid checkout creates one order and stock handling follows
documented rules.

### Milestone 6 --- Payments

-   COD if supported
-   Razorpay test mode
-   UPI verification flow
-   Webhooks/idempotency
-   Recovery/refund paths

**Demo:** Payment success/failure/duplicate callback scenarios produce
consistent order/payment states.

### Milestone 7 --- Delivery

-   Delivery partner workflow
-   Assignment
-   Pickup/delivery status
-   Location and tracking
-   COD/earnings as applicable

**Demo:** Admin assigns an order; delivery partner completes it;
customer sees status.

### Milestone 8 --- Notifications

-   Push/email/SMS adapters
-   Outbox/queue/retry
-   Notification preferences

**Demo:** Order events trigger notifications; provider failure does not
corrupt the order.

### Milestone 9 --- Admin, support and growth features

-   Reports/analytics
-   Support
-   Reviews
-   Referrals
-   Settings
-   Operational tools

**Demo:** Admin can manage the end-to-end business workflow with audited
permissions.

------------------------------------------------------------------------

## 24. Module Definition Template

Copy this template for every module and fill it before coding.

``` markdown
# Module: [Name]

## 1. Goal
What business problem does this module solve?

## 2. In scope
- ...

## 3. Out of scope
- ...

## 4. Roles
- Guest:
- Customer:
- Admin:
- Delivery partner:

## 5. Web screens
- ...

## 6. Mobile screens
- ...

## 7. Backend use cases
- ...

## 8. API contract
| Method | Path | Auth | Request | Response | Errors |
|--------|------|------|---------|----------|--------|

## 9. Data ownership
Models/collections owned by this module:
- ...

## 10. Dependencies
Consumes:
- ...
Exposes:
- ...

## 11. Events
Emits:
- ...
Consumes:
- ...

## 12. Business rules
- ...

## 13. Security rules
- ...

## 14. Tests
Unit:
Integration:
Web:
Mobile:
E2E:

## 15. Acceptance criteria
- [ ] ...
- [ ] ...

## 16. Existing code to inspect
- ...

## 17. Integration steps
- ...

## 18. Known risks / open questions
- ...
```

------------------------------------------------------------------------

## 25. Definition of Done for Every Module

A module is **not complete** just because the page renders or the API
returns a response.

Mark a module complete only when:

-   [ ] Requirements and boundaries are documented.
-   [ ] Backend use cases are implemented.
-   [ ] API contract is documented and stable.
-   [ ] Authorization is enforced on the backend.
-   [ ] Database validation/indexes are reviewed.
-   [ ] Web UI is implemented with loading/error/empty/success states.
-   [ ] Mobile UI is implemented where the feature is in mobile scope.
-   [ ] Web and mobile use the same business API.
-   [ ] Unit tests pass.
-   [ ] Integration tests pass.
-   [ ] Critical end-to-end test passes.
-   [ ] Accessibility/responsive/device behavior is checked.
-   [ ] Logs contain no secrets or sensitive payment/auth data.
-   [ ] README and setup instructions are updated.
-   [ ] Existing CI invariants/build checks pass.
-   [ ] Module is integrated and verified against dependent modules.

------------------------------------------------------------------------

## 26. Integration Strategy

### Use small, reviewable integration steps

1.  Create a module branch.
2.  Define and review its contract.
3.  Implement backend and tests.
4.  Implement web client.
5.  Implement mobile client.
6.  Run module tests.
7.  Integrate into the main application.
8.  Run dependent-module tests.
9.  Run the complete relevant build/CI.
10. Merge only after the integration demo works.

### Avoid

-   Copying the whole backend into each module.
-   Duplicating business rules in web and mobile.
-   Direct database access from clients.
-   Rewriting payments/orders/inventory without tracing current
    invariants.
-   Changing API contracts silently.
-   Moving large file trees before understanding imports and route
    mounts.
-   Treating a route/screen/model's existence as proof the feature
    works.

------------------------------------------------------------------------

## 27. Existing Repository Migration Plan

Because the current project already contains many files, use a gradual
migration:

### Phase A --- Inventory

For the chosen module, identify: - Existing
routes/controllers/services/models - Domain module implementation - Web
pages/components/API endpoints - Mobile screens/hooks/API services -
Tests and CI guards - Feature flags and environment variables

### Phase B --- Choose canonical implementation

Document which code is authoritative and which code is legacy,
duplicate, incomplete, or only a wrapper. Verify this from source, not
filename alone.

### Phase C --- Add module boundary

Create a module README and interface. If necessary, wrap existing code
rather than moving it immediately.

### Phase D --- Migrate incrementally

Move one use case at a time, preserve routes where possible, add tests,
and keep the application runnable.

### Phase E --- Remove legacy path only after proof

Search all imports/route mounts/client calls, run tests, verify runtime
behavior, then remove unused code in a separate change.

------------------------------------------------------------------------

## 28. Critical Decisions to Record Before Coding

Create an architecture decision record (ADR) for: 1. Canonical
authentication/session strategy 2. Canonical product publication and
stock rules 3. Canonical cart persistence behavior 4. Canonical
serviceability/delivery-fee implementation 5. Order status lifecycle 6.
Payment status lifecycle and finalizer authority 7. Inventory
reservation/commit/release behavior 8. COD and online payment flow
differences 9. Delivery assignment and completion rules 10. API
response/error format 11. Real-time event naming and authorization 12.
Notification outbox/retry strategy 13. Web/mobile shared type strategy
14. Which admin tasks are supported on mobile

------------------------------------------------------------------------

## 29. First Working Sprint --- Exact Tasks

Start with **Foundation + Identity**, not all modules simultaneously.

### Task 1

Run the current project and record: - Current install/build commands -
Web startup - Backend startup - Mobile startup - Test commands - Current
failing checks

### Task 2

Create: - `MODULE_BREAKDOWN.md` (this document) - `docs/architecture/` -
`docs/api/` - `docs/modules/` - `docs/adr/`

### Task 3

Choose the Identity module and map the existing code: - Backend auth
routes/services/models - Web login/signup/OTP pages and API calls -
Mobile auth screens/store/API calls - Auth middleware and role guards -
Auth tests

### Task 4

Write the Identity contract and acceptance criteria.

### Task 5

Implement or refactor one identity use case at a time.

### Task 6

Complete the end-to-end identity demo: - Register/login - Authenticate
on web - Authenticate on mobile - Load current profile - Logout/revoke
session - Verify protected API access

Only after this milestone is stable, move to Customer Profile/Address
and then Catalog.

------------------------------------------------------------------------

## 30. Known Audit Limitations

The uploaded repository audit is a structural source/configuration
inspection. It explicitly does **not** establish: - Every feature
working end-to-end - Production payment provider readiness - Production
push delivery - Complete current test pass status - Every route's
authorization correctness - Full field-by-field database schemas - Every
mobile screen's exact behavior - Every real-time event's full
lifecycle - Production launch readiness

Therefore, treat all module status as **Needs source verification**
until the relevant code and tests have been reviewed. The audit also
notes historical reports may be stale and that legacy/new
implementations coexist.

------------------------------------------------------------------------

## 31. Progress Tracker

Update this table as modules are built.

  Module                      Requirements   Backend   Web   Mobile   Tests   Integrated
  --------------------------- -------------- --------- ----- -------- ------- ------------
  Foundation                  ☐              ☐         ☐     ☐        ☐       ☐
  Identity                    ☐              ☐         ☐     ☐        ☐       ☐
  Profile/Address             ☐              ☐         ☐     ☐        ☐       ☐
  Catalog                     ☐              ☐         ☐     ☐        ☐       ☐
  Search                      ☐              ☐         ☐     ☐        ☐       ☐
  Cart                        ☐              ☐         ☐     ☐        ☐       ☐
  Serviceability              ☐              ☐         ☐     ☐        ☐       ☐
  Checkout                    ☐              ☐         ☐     ☐        ☐       ☐
  Inventory                   ☐              ☐         ☐     ☐        ☐       ☐
  Orders                      ☐              ☐         ☐     ☐        ☐       ☐
  Payments                    ☐              ☐         ☐     ☐        ☐       ☐
  Delivery                    ☐              ☐         ☐     ☐        ☐       ☐
  Notifications               ☐              ☐         ☐     ☐        ☐       ☐
  Media                       ☐              ☐         ☐     ☐        ☐       ☐
  Reviews/Support/Referrals   ☐              ☐         ☐     ☐        ☐       ☐
  Admin/Operations            ☐              ☐         ☐     ☐        ☐       ☐

------------------------------------------------------------------------

## Final principle

**Build one complete vertical slice at a time:** backend + web +
mobile + tests + integration.

For example, do not build every backend module first and leave all UI
until later. Complete Identity end-to-end, then Catalog end-to-end, then
Cart, and continue through the dependency order.

This gives you a working application at every milestone and makes it
easier to understand, debug, and integrate the project as it grows.
