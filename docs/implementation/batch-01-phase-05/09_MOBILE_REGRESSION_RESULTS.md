# Mobile regression results

Phase 4 baseline carried into Phase 5: **84/84 suites, 1,315/1,315 tests passed**.

Phase 5 regression rerun completed after backend integration on 2026-12-07:

- Mobile Jest: **84/84 suites, 1,315/1,315 tests passed**; JSON `/tmp/vyaparasetu-phase5-mobile-final.json`, log `/tmp/vyaparasetu-phase5-mobile-final.log`.
- `npx tsc --noEmit`: exited **0**.
- `npx expo export --platform android --output-dir /tmp/vyaparasetu-phase5-android-export`: exited **0**.
- Loopback API/socket contract: **1 suite, 4/4 tests passed** with actual loopback services and mocked app dependencies; command and scope documented in [Phase 4 verification matrix](../batch-01-phase-04/verification-matrix.md#10-local-api-and-socket-contract-integration).

No mobile source was changed during Phase 5; these are explicit post-integration regression reruns. Physical-device/emulator behavior remains deferred.
