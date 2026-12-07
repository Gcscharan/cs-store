# Frontend and mobile network audit

## Browser web

Frontend Vite container is on the Compose bridge; `/api` and `/socket.io` proxy to `http://backend:5002` with WebSocket enabled. Same-origin browser requests avoid cross-origin API configuration. Login page, `/api/health`, products endpoint and Socket.IO polling handshake returned HTTP 200. Browser web app (customer/admin/delivery routes) is Dockerized for development. Authenticated workflows are not verified.

## Mobile

Expo native app is not a Compose service: it runs on host, emulator or device. It must use a host/LAN-reachable API URL, never Docker DNS. Existing example/EAS dev URL is fixed `10.0.0.1:5001`, while current Compose publishes 5002; fallback hostname is machine-specific. Two socket hooks pass API URL including `/api` to Socket.IO instead of deriving the root. Device/emulator traffic, uploads, maps and push remain unverified.

Production Nginx config/compose is broken; see 18.
