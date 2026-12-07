# Loopback API/socket contract verification

Run from the customer app directory:

```sh
MOBILE_JEST_LOCAL_INTEGRATION=1 MOBILE_JEST_LOCAL_MOCK_SERVER=1 EXPO_PUBLIC_API_URL=http://127.0.0.1:1/api npx jest -c jest.local-contract.config.js --runInBand --silent
```

The sentinel URL satisfies the opt-in preflight. The fixture binds an ephemeral port on `127.0.0.1`, and the application socket client's base URL is overridden to that port before import. The fixture never imports backend services, opens databases, or calls providers. All listeners and sockets close during teardown.

Verified on 2026-12-06: 1 suite, 4 tests passed. Coverage includes API and socket authentication rejection, HTTP state-change events delivered over a real Socket.IO connection, disconnect/reconnect plus snapshot recovery, and the actual mobile `socketClient` receiving the event and dispatching RTK cache invalidation. Native storage, analytics, Redux action creation, and API module dependencies are mocked for the application-client test. Axios makes actual loopback HTTP requests. The network guard's non-loopback refusal is asserted without transmitting a request.

Without the two opt-in environment values, setup fails before any test runs (verified: 0 tests). The existing `jest.integration.config.js` remains distinct: its historical suites include real-backend assumptions and mock-only lifecycle assertions, and some return early after authentication failure. Those suites are not established as passing by this new contract suite. This evidence does not establish actual backend authorization, persistence, business transitions, device rendering, or complete customer/admin/delivery E2E behavior.
