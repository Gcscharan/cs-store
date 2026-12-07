# Files Changed

## Batch implementation paths

### Backend

- Authentication and access: backend/src/domains/identity/controllers/authController.ts; backend/src/domains/identity/__tests__/auth.integration.test.ts; backend/src/routes/admin.ts; backend/src/routes/metricsApi.ts; backend/src/domains/payments/routes/payments.routes.ts.
- Catalog and inventory: backend/src/domains/catalog/controllers/productController.ts; backend/src/controllers/adminController.ts; backend/src/domains/catalog/__tests__/productStockUpdate.test.ts; backend/src/domains/orders/services/inventoryReservationService.ts; backend/tests/unit/inventoryReservationService.test.ts; backend/jest.batch01-unit.config.js.
- Address and quote: backend/src/domains/identity/controllers/userController.ts; backend/src/domains/user/services/UserAddressService.ts; backend/src/controllers/locationController.ts; backend/src/utils/geocoding.ts; backend/src/utils/authoritativePincodeResolver.ts; backend/src/utils/pincodeResolver.ts; backend/src/services/pincodeValidator.ts; backend/src/controllers/deliveryQuoteController.ts; backend/src/controllers/__tests__/deliveryQuoteController.test.ts.

### Web

- Authentication: frontend/src/components/LoginForm.tsx; frontend/src/pages/OAuthCallbackPage.tsx; frontend/src/store/slices/authSlice.ts; frontend/src/hooks/useLogout.ts; frontend/src/test/logic/authSlice.test.ts.
- Catalog/address/pricing: frontend/src/store/api.ts; frontend/src/utils/searchResponse.ts; frontend/src/test/logic/searchResponse.test.ts; frontend/src/pages/AddressesPage.tsx; frontend/src/utils/addressCoordinates.ts; frontend/src/test/logic/addressCoordinates.test.ts; frontend/src/pages/CartPage.tsx; frontend/src/pages/CheckoutPage.tsx.

### Mobile

- Authentication: apps/customer-app/src/hooks/useAuthBootstrap.ts; apps/customer-app/src/hooks/__tests__/useAuthBootstrap.test.ts.
- Catalog/address/pricing: apps/customer-app/src/api/productsApi.ts; apps/customer-app/src/api/addressesApi.ts; apps/customer-app/src/utils/searchResponse.ts; apps/customer-app/src/utils/__tests__/searchResponse.test.ts; apps/customer-app/src/screens/address/AddAddressScreen.tsx; apps/customer-app/src/screens/address/__tests__/AddAddressScreen.coordinates.test.tsx; apps/customer-app/src/screens/cart/CartScreen.tsx; apps/customer-app/src/screens/checkout/CheckoutScreen.tsx.

### Architecture and reports

- Source builder: docs/platform-architecture/build_architecture.py.
- Generated data: docs/platform-architecture/data/architecture.json; business-rules.json; dependencies.json; state-machines.json; workflows.json; implementation-status.json; audit-coverage.json.
- Portable explorer: VYAPARASETU_MASTER_ARCHITECTURE.html.
- Batch reports: all 14 files in docs/implementation/batch-01/.

## Baseline caveat

The working tree was already dirty before Batch 01. Existing user changes included route preview and routing, pricing/distance helpers and routes, cart/checkout/quote work, docker files, architecture explorer sources, and other paths. They were preserved. Therefore the present Git diff cannot be used as a clean count of Batch 01-only modifications; this report lists known Batch-owned paths and does not attribute every currently changed path to this batch.
