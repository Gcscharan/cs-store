# Deferred runtime verification

| Area | Remaining evidence | Reason |
|---|---|---|
| PostgreSQL | Identity, OTP and auth operations against a disposable PostgreSQL database | User instructed proceeding without PostgreSQL runtime verification. |
| Legacy identity reconciliation | Reviewed candidate links and owner-approved migration | Current audit is read-only; duplicate/ambiguous identities must not be linked automatically. |
| Android device/emulator | Native GPS, permissions, maps, authentication and checkout flows | Phase 3 found no connected device or available emulator binary. |
| Cloudinary | Live authorized media upload and cleanup | Mock SDK contracts pass; live upload was not authorized. |
| Deployed Redis/inventory | Real configured infrastructure and deployed workflows | Loopback/mocked tests do not establish deployment behavior. |
| Customer/admin/delivery E2E | Complete flows with actual application services and dependencies | Local contract fixtures must be reported separately. |

One Google Routes live request was authorized and used in Phase 3. No additional live provider requests are authorized by this phase.
