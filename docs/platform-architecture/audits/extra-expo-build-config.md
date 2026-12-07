# Expo, EAS, and native build configuration audit

Static configuration/source inspection only. No EAS build, native compile, device install, store submission, or secret value inspection was performed. Paths are repository relative. Credentials are not reproduced.

## Active project shape

- The mobile app that local scripts run is `apps/customer-app` (`package.json` name `customer-app`, main `index.ts`). Its entry file registers the background location task before registering `App` (`apps/customer-app/index.ts:1-13`).
- A second root `app.json` and root `eas.json` also define an Expo project. Root app config says `entryPoint: ./apps/customer-app/index.ts`, but gives Android package `com.gcscharann.vyaparsetumonorepo`; app-local config sets Android/iOS IDs to `com.vyaparsetu.customer`. Both configs reuse the same project ID and slug/scheme. Which directory is the canonical EAS project is therefore invocation-dependent and should be made explicit.
- Root `package.json` has direct mobile commands that `cd apps/customer-app`, but workspace shortcuts use `@vyaparsetu/customer-app` and `@vyaparsetu/delivery-app`; app package is named `customer-app`, and no delivery app workspace directory/package was found. Those workspace shortcuts are inconsistent with the declared workspaces.

## EAS profiles and environment

`apps/customer-app/eas.json` has development, preview, and production profiles. Development is an internal APK and hard-codes `EXPO_PUBLIC_API_URL` to a private-network address. Production is an AAB and hard-codes the Railway API URL; preview has no profile `env`. The app requires `EXPO_PUBLIC_API_URL` in non-development builds (`src/api/baseApi.ts:22-54`), so preview success depends on EAS project/account environment variables not enumerated in this file. `.env.example` declares API, maps, Google web client ID, merchant name, Razorpay public key, and Sentry DSN; no values are included here.

There is a second root `eas.json`: it has no per-profile API URL and no Play submit configuration, unlike the app-local file. Root and app-local EAS workflows can therefore produce materially different artifacts. `appVersionSource` is `remote`, while checked-in native Android Gradle and iOS plist still contain version code/build number `1`; the effective release version depends on EAS remote state and was not checked.

The app-local submit profile references `./google-play-service-account.json`; that file was not present at the inspected app root. A service-account key can be supplied through EAS-managed secure credentials, but this path would need to exist in the build context if used literally. No submit operation was attempted.

## App config and native settings

- App-local Expo config sets scheme `vyaparsetu-customer`, package/bundle ID `com.vyaparsetu.customer`, and version `1.0.0` (`apps/customer-app/app.json:3-7,12-19,33-42`). Generated Android and iOS files also contain Expo dev schemes and a legacy reverse-domain URL scheme.
- Plugins configure SecureStore, foreground/background location, web browser, Google Sign-In, image, speech recognition, notifications, Firebase app and messaging. Android manifest includes background location, foreground service/location, audio, storage permissions, cleartext traffic, notification metadata and a `singleTask` deep-link activity. iOS plist includes location, microphone, speech, photo, camera and background location/fetch capability strings.
- Android project has `newArchEnabled=true`, Hermes and edge-to-edge enabled (`android/gradle.properties:38-47`). App IDs match app-local config. The app-local release Gradle build signs `release` with the debug signing config (`android/app/build.gradle:100-119`), a production signing blocker unless EAS/build tooling overrides this configuration. The source comment itself says a production keystore is needed.
- `usesCleartextTraffic=true` is set both in Expo app config and the generated Android manifest (`app.json:15`, `AndroidManifest.xml:27`). This allows HTTP; the development EAS API URL uses HTTP. iOS ATS separately disallows arbitrary loads but allows local networking.
- App config sets Android Maps `apiKey` to a shell-style `$(EXPO_PUBLIC_GOOGLE_MAPS_API_KEY)` token; the checked-in Android manifest has the same literal, and no `manifestPlaceholders` declaration was found. JS route arrangement independently reads the Expo public variable. Whether native build tooling substitutes that token must be confirmed by inspecting a built manifest / Maps runtime; source-only review cannot confirm the native Maps key is populated.
- Firebase config path in app.json points to `./google-services.json`; a file exists at that app-root path and another generated copy is under `android/app/`. Actual project matching/runtime Firebase registration was not tested.
- Expo Updates are disabled in generated Android and iOS configs even though check-on-launch metadata says ALWAYS. This is inert while `ENABLED=false` / `EXUpdatesEnabled=false`; no OTA update behavior should be inferred from the check setting.

## Runtime environment consumption

- `EXPO_PUBLIC_API_URL` is read directly by RTK Query base API, background location task, and several socket hooks. `baseApi.ts` has a developer-only `.local` fallback and throws in production when missing, but logs the complete API base URL at startup.
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` is read in JavaScript route arrangement. The native app.json uses a literal shell-style placeholder, not a statically resolved value.
- `EXPO_PUBLIC_SENTRY_DSN` gates crash reporting in error boundary/base query outside development. Razorpay public key lookup appears under `Constants.expoConfig.extra.EXPO_PUBLIC_RAZORPAY_KEY_ID` in checkout; that key is not listed in app.json `extra` (the app config only places the EAS project ID there), so the configured fallback/env path needs to be traced in the checkout implementation. Environment variable access in JS and `Constants.expoConfig.extra` are separate mechanisms.
- `storage.ts` uses Expo SecureStore on iOS/Android, but AsyncStorage on web. Errors are silently swallowed and reads return null; no storage migration or fallback is implemented in this wrapper.

## Evidence ledger

Detailed coverage paths are in `extra-expo-build-config-coverage.json`. Primary reviewed files: root and app-local `app.json` / `eas.json`, root and app package manifests, app entrypoint, Metro and TypeScript config, EAS build environment files, Android Gradle/manifest/properties, iOS Info.plist/entitlements/Expo.plist, base API and storage.

## Unresolved checks

1. Confirm which Expo project directory is the supported EAS build root; align duplicate app and EAS definitions.
2. Verify preview profile has `EXPO_PUBLIC_API_URL` configured in EAS account/project environment.
3. Build a native APK/AAB and inspect resolved Maps API key and Firebase config. Avoid publishing API credentials in reports.
4. Establish production release signing ownership and remote version values; do not infer them from debug/local Gradle values alone.
5. Confirm Android/iOS build outputs actually include background location, notification and speech plugins as intended.
6. Confirm whether checked-in release target config is overridden by EAS profiles/build properties.
7. Resolve stale workspace shortcuts and whether a distinct delivery app is still intended.
