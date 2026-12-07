# Mobile home and dashboard source audit

Static source inspection only; no app, API, backend, database, or analytics runtime was exercised. This report maps the two mobile customer home surfaces and their catalog consumers. It does not claim full mobile-app coverage.

## Entry points and reachability

- `apps/customer-app/src/navigation/RootNavigator.tsx:128` mounts `HomeScreen` as the customer Home tab. `HomeNavigator.tsx` also maps Home to the same component.
- `CustomerDashboardScreen` is registered at `RootNavigator.tsx:206`, but a production-source search found no `navigate('CustomerDashboard')` caller in `apps/customer-app/src` outside its own definition/analytics. Treat it as registered but apparently unreachable pending other dynamic-navigation callers.

## Main HomeScreen

`HomeScreen.tsx` logs `view_home` once on mount (`:370-373`), then after 100ms prefetches cart, orders, and addresses (`:375-383`). Product discovery uses two RTK Query instances:

1. `useGetProductsQuery({limit:20})` supplies the grid headed **Top Selling** (`:385-386`, `:601-610`). No popularity/sales parameter is sent. Backend `getProducts` defaults to `{createdAt:-1}` (`backend/src/domains/catalog/controllers/productController.ts:144-148`), so this section is a recent-products slice, not verified top sellers. There is no page/infinite-scroll action; only the first 20 rows are rendered.
2. `useGetProductsQuery({sort:'discount',limit:10})` feeds the **Top Deals** section and filters rows locally where `mrp > price` (`:388-392`, `:563-599`). The mobile API forwards this as query key `sort` (`apps/customer-app/src/api/productsApi.ts:19-31`), but backend `getProducts` reads `sortBy`/`sortOrder` and ignores `sort` (`productController.ts:91-103,144-148`). The response therefore defaults to newest-first; the client filters only those ten newest products. `featured` is also accepted/forwarded by the client but is not consumed by this backend listing handler.

The free-delivery banner takes Redux cart `total` and the mobile threshold constant ₹2,000 (`HomeScreen.tsx:398-399,515-517`; `constants/businessRules.ts:1-8`). `FreeDeliveryBanner.tsx:11-30` displays the threshold and progress locally. It is a client display indicator, not a server quote or serviceability check.

Categories are drawn from `CURATED_CATEGORIES`, not `/products/categories` (`HomeScreen.tsx:395-396`); category taps navigate to Categories with `preselect`. Product images are normalized locally by `getImageUrl` and rendered via `SmartImage`; cards prefetch product detail before navigation (`HomeScreen.tsx:366-368`). The source includes voice search/modal and navigates to Search with the recognized query; voice behavior is separately audited.

Main home's add action dispatches a local `addItem` and success toast before awaiting server add (`HomeScreen.tsx:407-425`). The catch block is empty, so API rejection does not roll back the optimistic item or replace success feedback. This can leave local cart and server cart inconsistent. Pull-to-refresh calls only the primary products query refetch (`:401-405`); it does not explicitly refetch the separate deals query.

## Registered CustomerDashboardScreen

This screen queries `{limit:100}` (`CustomerDashboardScreen.tsx:54-55`), then filters and sorts client-side. Backend clamps `limit` to 50 (`productController.ts:118-121`), so at most 50 products are available to the dashboard sorting/filtering even if the catalog has more. Its hard-coded categories match lower-case backend enum strings in the inspected list (`chocolates`, `biscuits`, `ladoos`, `cakes`, `hot_snacks`); its category filter compares equality (`:61-67`). Sort modes are local price ascending/descending, name ascending and newest (`:69-77`). The screen does not use the imported `useGetCategoriesQuery` and has no server pagination/infinite loading. It computes percentage discount as `round((mrp-price)/mrp*100)` only when `mrp>price` (`:79-82`).

Unlike HomeScreen, dashboard add-to-cart logs both success-intent and failure analytics, shows a failure toast on request error, and removes its disabled state after 500ms (`:91-119`). It still dispatches the optimistic local add before awaiting the server mutation and does not visibly undo it on failure.

## Cache and failure behavior

`baseApi` keeps unused data for 60 seconds and disables refetch-on-focus, reconnect, and mount argument changes (`apps/customer-app/src/api/baseApi.ts:125-132`). A user returning to Home can therefore see cached product/deal data until an explicit refresh or cache invalidation. The HomeScreen error branch shows an error if the primary query errors, or if the deals query errors while both result sets are empty (`HomeScreen.tsx:454-464`); when primary products exist but deals fails, the page can render without showing deal-query failure. Dashboard has an explicit product error state (`CustomerDashboardScreen.tsx:157-165`).

## Findings and verification tasks

1. Align the deals client query key with backend `sortBy` semantics or implement a real discount sort/filter; verify query behavior with actual API response.
2. Rename **Top Selling** or connect it to a confirmed popularity/sales ranking path.
3. Decide whether `featured` should be supported. It is forwarded by mobile but ignored in the inspected backend list controller.
4. Confirm whether `CustomerDashboardScreen` is intentionally orphaned or remove/route it after checking app-level dynamic navigation.
5. Add rollback/reconciliation for optimistic cart additions when server mutation fails.
6. Refresh the deals query on pull-to-refresh and define desired focus/reconnect cache freshness.
7. Add paging or clearly limit the dashboard catalog slice. The client requests 100 but server returns at most 50.
8. Verify free-delivery banner is understood as cart subtotal progress and not a guarantee of delivery serviceability or final price.

## Reviewed source paths

- `apps/customer-app/src/navigation/RootNavigator.tsx`
- `apps/customer-app/src/navigation/HomeNavigator.tsx`
- `apps/customer-app/src/screens/home/HomeScreen.tsx`
- `apps/customer-app/src/screens/home/CustomerDashboardScreen.tsx`
- `apps/customer-app/src/api/productsApi.ts`
- `apps/customer-app/src/api/baseApi.ts`
- `apps/customer-app/src/constants/businessRules.ts`
- `apps/customer-app/src/components/FreeDeliveryBanner.tsx`
- `backend/src/domains/catalog/controllers/productController.ts`
- `backend/src/domains/catalog/routes/products.ts`

Runtime reachability, deployed API behavior, product data ordering, cache invalidation, analytics delivery, and cart reconciliation remain unverified.
