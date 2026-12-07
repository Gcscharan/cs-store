# Current Docker architecture

```mermaid
flowchart LR
  Host[Developer host] -->|5173| Browser[Browser / customer, admin, delivery web]
  Browser -->|/api and /socket.io proxy| FE[frontend: Vite container]
  FE -->|backend:5002| BE[backend: Express + embedded BullMQ workers/schedulers]
  BE -->|mongodb:27017 rs0| Mongo[(MongoDB 7 / cps-store)]
  BE -->|postgres:5432| PG[(PostgreSQL 16 / identity)]
  BE -->|redis:6379| Redis[(Redis 7 / queues + cache)]
  Mongo --- VM[(dream_mongodb_data)]
  PG --- VP[(dream_postgres_data)]
  Redis --- VR[(dream_redis_data)]
  BE --> Providers[External providers via env]
  Mobile[Expo app on host / emulator / device] -->|host-reachable API URL:5002| BE
  Init[one-shot mongo-init] -->|replica set setup| Mongo
```

Verified development network: `dream_vyaparsetu-network`. Published ports are host 5173/5002/27017/5432/6379. Databases/cache are host published, which is unnecessary exposure for ordinary development. Production proxy/config is broken and not represented as runtime verified. Mobile is a native host/device client, not a container.
