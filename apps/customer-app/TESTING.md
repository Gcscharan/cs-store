# Customer app tests

`npm test -- --runInBand` runs the offline Jest suite. Jest sets a loopback-only sentinel API URL and blocks HTTP, HTTPS, TCP, and fetch requests. It does not read `.env` API hosts. Service-backed and physical-device suites remain in the repository and are excluded from this default selection.

The separate integration selection is `npx jest --config jest.integration.config.js --runInBand`. Before it starts any test, set `MOBILE_JEST_LOCAL_INTEGRATION=1`, `MOBILE_JEST_LOCAL_MOCK_SERVER=1`, and `EXPO_PUBLIC_API_URL` to a loopback URL (for example `http://127.0.0.1:5002/api`) and start the dedicated local mock API/socket service there. Any non-loopback API URL fails during Jest setup. Do not copy a development `.env` URL into this command.

The `androidPhysicalDeviceNetwork.*` specs include static Android configuration assertions and requests that model actual device connectivity. The network guard prevents them from reaching a LAN host. Run actual physical-device connectivity checks separately on an explicitly provisioned emulator/device test environment; the Jest integration config will only permit loopback services.
