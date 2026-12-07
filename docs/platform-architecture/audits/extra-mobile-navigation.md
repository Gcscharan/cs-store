# Mobile navigation, roles, and deep-link audit

Static source trace; no device/runtime navigation test. Scope is the React Native app's navigation assembly, root auth-role branching, route references, notification navigation and registered screens. A route being registered is not evidence that its destination is authorized or its full screen flow works.

## App startup and root container

`apps/customer-app/App.tsx` wraps the app in Redux `Provider`, `PersistGate` (AsyncStorage-backed persisted store), `SafeAreaProvider`, and `ErrorBoundary`. `AppContent` starts `useConnectivityCheck()` and `useAuthBootstrap()`. During the initial connectivity check it renders only `LoadingScreen`; after that it still waits while auth status is `LOADING`. It then mounts `RootNavigator` with offline/backend banners, pending-payment tracker, and notification toast. A backend failure after the initial check is non-blocking to navigation and is shown via `BackendStatusBanner`.

`useAuthBootstrap` retrieves access token from `storage`, calls `${BASE_URL}/auth/me`, and sets auth state to `ACTIVE` with the returned user on success. Missing token, non-OK response, missing user, or any caught network error clears both access and refresh token storage and sets `UNAUTHENTICATED`; it does not attempt refresh-token recovery in this bootstrap path. The root auth state enum is `LOADING | UNAUTHENTICATED | GOOGLE_AUTH_ONLY | ACTIVE`.

`RootNavigator` owns the sole `NavigationContainer` and a dynamic `RootStack`. It logs the active leaf route on state changes. The stack is selected by auth state:

- `LOADING`: `Loading` only.
- `GOOGLE_AUTH_ONLY`: `Onboarding` only.
- `ACTIVE`: role selects nested `Admin`, `Delivery`, or customer `Main` (unknown/missing role falls through to customer). It also registers numerous customer screens directly on the root stack.
- Other states: `Login`, `Signup`, `OTP`, `Onboarding`, `DeliveryLogin`, `DeliverySignup`.

The customer root tab navigator is defined inline in `RootNavigator` as `CustomerTabs`, with five direct screen tabs: Home, Categories, Cart, Orders, Account. Its cart badge uses `state.cart.items.length`, which counts lines rather than necessarily the aggregate quantity (that mismatch belongs to cart semantics).

## Registered navigation graph

| Branch | Entry / child screens | Source |
|---|---|---|
| Root / auth | Login, Signup, OTP, Onboarding, DeliveryLogin, DeliverySignup | `src/navigation/RootNavigator.tsx` |
| Root / customer tabs | Home, Categories, Cart, Orders, Account | Inline `CustomerTabs` in `RootNavigator.tsx` |
| Root / active shared screens | Search, ProductDetail, WriteReview, AllReviews, Checkout, Addresses, AddAddress, OrderSuccess, OrderDetail, OrderTracking, EditProfile, Notifications, Settings, NotificationPreferences, CustomerDashboard, ReferEarn, About, Help, Privacy, Terms, Cancellation, Contact | `RootNavigator.tsx` |
| Admin nested stack | Dashboard, Orders, OrderDetail, Products/Create/Edit, Users, DeliveryBoys, Analytics, Finance, Routes/RouteDetail/RouteMap/RoutesPreview/RecentRoutes, Settings, Profile, Payments, Ops, ProductVersionHistory, ClusterOrders, SelectDeliveryPartner | `AdminNavigator.tsx` |
| Delivery nested stack | Dashboard, Profile, Emergency, Selfie, Settings, HelpCenter, KYC, Route | `DeliveryNavigator.tsx` |
| Delivery dashboard tabs | DeliveryHome, DeliveryEarnings, DeliveryNotifications, DeliveryMore | `screens/delivery/DeliveryDashboardScreen.tsx` |

The `DeliveryNavigator` mounts `useDashboardData()` and starts `useDeliveryLocation(isOnline, true)` at navigator level. Thus rider location tracking activation is coupled to online state and the delivery-role branch, not merely to entering its home tab.

## Duplicate and inactive navigation implementations

There is an older nested customer architecture (`MainNavigator` → `HomeNavigator`, `CategoriesNavigator`, `CartNavigator`, `OrdersNavigator`, `ProfileNavigator`) and a separate `AuthNavigator`. Search across non-test first-party app source found no imports of `MainNavigator` or `AuthNavigator`; `RootNavigator` instead defines its own customer tabs and duplicates many screens at root. Therefore the nested customer stacks and auth stack are not mounted by the app entrypoint as currently traced. Their route definitions/types should not be treated as the live graph.

`ProductsListScreen.tsx` exists and `HomeStackParamList` declares a `ProductsList` route, but it is not registered in `HomeNavigator` and has no non-test import/use in the mobile app. It appears unreachable. Several delivery tab files look unregistered when searching only navigators, but they are actually registered as children of `DeliveryDashboardScreen` (nested tab navigator); they are reachable. `NetworkDiagnostic.tsx` has no navigation registration or consumer in the traced first-party app code.

`NotificationPreferencesScreen` is directly registered in the active root stack, but there is no non-test navigation call to that route; the ordinary `SettingsScreen` independently implements notification preference toggles. The dedicated preferences route appears unlinked/orphaned from visible UI. It is still programmatically reachable by route name while auth state is active.

## Role and authorization boundary observations

Root chooses Admin/Delivery/Customer home branch based on `user.role` only while `auth.status === 'ACTIVE'`. The root also registers customer operations (Checkout, Addresses, OrderDetail, Settings and others) for every active role. This means these screens are routable in the navigation tree for admin and delivery users if a route is triggered; backend/API authorization must be treated as the actual security boundary. No root-level role-specific screen allowlist exists for these direct screens.

Delivery signup and login screens exist in the unauthenticated branch. Delivery signup navigates to `DeliveryLogin` after success (with a timeout); delivery login exposes signup and customer-login links. Account state/role selection after successful delivery login is controlled by auth APIs and root state, not by switching navigator directly in the screen.

## Deep links and notification routing

`app.json` defines the custom scheme `vyaparasetu-customer`, but `NavigationContainer` in `RootNavigator` has no `linking` prop. No native URL-to-navigation mapping is configured in the navigation container; external app URLs are therefore not proven to resolve into screens via React Navigation. This is distinct from outbound `Linking.openURL` calls (phone/email/maps/payment apps).

Push notification deep links use a separate explicit resolver in `utils/notificationDeepLink.ts`:

- `/orders/{id}/tracking` → `OrderTracking`
- `/orders/{id}/payment` and `/orders/{id}` → `OrderDetail`
- `/notifications` → `Notifications`
- `/account...` → `Settings`
- `/offers...` and `/announcements` → `Main` with `Home`
- Legacy `type` and `orderId` map order/delivery notifications to order detail or tracking; offer/promo routes to Home; category-only payloads to Notifications.

`ExpoPushNotificationService` registers push token, installs foreground/background listeners, handles response taps, and checks `getLastNotificationResponseAsync()` on cold start. Cold-start routing waits 300ms before calling the resolver. `navigateFromNotification` returns without action if there is no actionable target or `navigationRef.isReady()` is false; there is no queued retry in that helper. Since auth state determines which root screens exist, links such as `/offers` may target `Main` even when an admin or delivery user is active; whether React Navigation resolves that nested target correctly is unverified. Order links target root-level screens that are registered for active users.

## Route-call / registration inconsistencies to verify

- `ProductsList` is in route types and a screen file exists, but no navigator registers it. Any future caller will fail navigation.
- Root live tab names are Home/Categories/Cart/Orders/Account; older nested route names/types are subtly different (`Profile` root in ProfileNavigator vs `Account` root tab, `Home` nested inside HomeNavigator). Calls from these screens rely on navigation bubbling to root; this is not runtime verified.
- Root direct screens are available regardless of active role. Validate expected UI access for admin/delivery sessions separately from API permissions.
- Notifications resolver can no-op before ref readiness; cold-start uses a fixed 300ms wait rather than a readiness subscription.
- `SettingsScreen` is typed as `ProfileNavigationProp` while the currently mounted root-level `Settings` screen is a root stack route (in the inactive ProfileNavigator it is a child). This mismatch can mask navigation errors at compile time because APIs are typed loosely or cast.
- Root screen view analytics records only the leaf route name, not nested role/tab context, so identical screen names across user roles are not disambiguated by this event payload.

## Reviewed files

- `apps/customer-app/App.tsx`
- `apps/customer-app/app.json`
- `apps/customer-app/src/navigation/RootNavigator.tsx`
- `apps/customer-app/src/navigation/MainNavigator.tsx`
- `apps/customer-app/src/navigation/AuthNavigator.tsx`
- `apps/customer-app/src/navigation/AdminNavigator.tsx`
- `apps/customer-app/src/navigation/DeliveryNavigator.tsx`
- `apps/customer-app/src/navigation/HomeNavigator.tsx`
- `apps/customer-app/src/navigation/CategoriesNavigator.tsx`
- `apps/customer-app/src/navigation/CartNavigator.tsx`
- `apps/customer-app/src/navigation/OrdersNavigator.tsx`
- `apps/customer-app/src/navigation/ProfileNavigator.tsx`
- `apps/customer-app/src/navigation/types.ts`
- `apps/customer-app/src/hooks/useAuthBootstrap.ts`
- `apps/customer-app/src/hooks/useConnectivityCheck.ts`
- `apps/customer-app/src/utils/notificationDeepLink.ts`
- `apps/customer-app/src/utils/ExpoPushNotificationService.ts`
- `apps/customer-app/src/screens/delivery/DeliveryDashboardScreen.tsx`
- `apps/customer-app/src/screens/settings/SettingsScreen.tsx`
- `apps/customer-app/src/screens/settings/NotificationPreferencesScreen.tsx`
- `apps/customer-app/src/screens/products/ProductsListScreen.tsx`
- `apps/customer-app/src/screens/debug/NetworkDiagnostic.tsx`

This is a bounded source review; screen action wiring and backend permission enforcement are out of scope here.
