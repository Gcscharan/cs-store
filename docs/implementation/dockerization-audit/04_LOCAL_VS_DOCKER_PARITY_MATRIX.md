# Local vs Docker parity matrix

| Component | `npm run dev` | Docker development | Docker production | Difference / resolution |
|---|---|---|---|---|
| Backend | ts-node-dev; inherited env | ts-node-dev, forces development and `SKIP_CI_CHECKS=true` | Not runnable from current compose | Docker/local env behavior differs; production config broken |
| Frontend | Vite host process | Vite container, source mounts | Production stage exists, compose wiring invalid | Dev parity works through Vite proxy |
| Mobile | Expo host/device app | Still host/device; no compose service | EAS/managed endpoint | Example uses 5001/static IP; Docker API is 5002 |
| MongoDB | local env may select external DB | Compose overrides to local `cps-store`, rs0 | Invalid base overlay; Railway may use external | Different data stores are expected but need explicit guidance |
| PostgreSQL | depends on local env | PG16 service + persistent volume | not validated | Runtime `SELECT 1`, migrations present |
| Redis | local env-dependent | Redis service + named volume | not validated | Backend once detached; fixed by Compose recreation |
| Workers | initialized by backend | initialized inside backend process | not validated | No worker service; schedulers duplicate if API scaled |
| OTP/auth | local mock behavior | mock OTP log now visible in Docker logs | provider behavior unverified | `MOCK_OTP` must never be enabled in production |
| Catalog/search | local database/provider config | product endpoint returns 200; sample images are placeholders | not verified | Dataset/provider parity differs |
| Cart/checkout/orders/payments | not compared | not run against shared DB | not verified | Mutating checks deferred for data safety |
| Delivery | host/device paths | source and API only | not verified | Device GPS/maps/push unverified |
| WebSockets | local server | polling handshake 200 via proxy | proxy config not valid | production nginx upstream mismatch |
| Notifications/media/analytics | provider/env dependent | not end-to-end verified | not verified | External providers were not called |
| Logging/health | terminal logs | Docker stdout logs; health endpoints pass | not verified | Docker log rotation absent; other OTP logs unsafe |
