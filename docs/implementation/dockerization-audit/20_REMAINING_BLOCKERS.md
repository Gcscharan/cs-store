# Remaining blockers

1. Production Compose invalid (missing Nginx build/image; target mismatch) and wrong proxy upstream port.
2. Current containers still have host-wide unauthenticated database/cache port bindings. Compose source now binds these to loopback, effective after recreation; production secret/config isolation is still missing.
3. General logger/Sentry redaction remains incomplete and worker logs include full job payloads. Rotate/revoke credentials removed from identified email helper source.
4. Mobile dev API port/host mismatch and Socket.IO URL normalization bug; verify on emulator and physical device.
5. No end-to-end authenticated customer/admin/delivery validation; do not use production-like records to test.
6. Product API samples currently point at placeholder images; source/runtime image persistence parity unverified.
7. Worker logs include full job data. Compose `local` log-driver rotation takes effect when containers are next recreated.
8. Duplicate stale `docker-compose.dev.yml` causes conflicting ports and different DB semantics.
9. Current tests/builds are unrun; current baseline unknown. Mobile, provider callbacks, push, maps, payment and persistent restart behavior remain partly unverified.
10. Production DB auth, backups, migration lifecycle and reverse-proxy TLS were not established by this audit.
