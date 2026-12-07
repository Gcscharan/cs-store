# Android native, Expo config and OS lifecycle audit

Static source inspection only. Generated build output, installed dependencies and third-party native manifests were excluded from the coverage ledger. No Android build, emulator, notification provider or location session was run.

## App identity and native entry

- Expo identity is in `apps/customer-app/app.json`: slug `vyaparsetu-monorepo`, scheme `vyaparsetu-customer`, Android package `com.vyaparsetu.customer`, iOS bundle `com.vyaparsetu.customer`; Google services config is declared at `./google-services.json`.
- Checked-in Android `android/app/build.gradle` sets `applicationId "com.vyaparsetu"` and namespace `com.vyaparsetu`; `android/app/src/main/AndroidManifest.xml` and Kotlin package declarations also use `com.vyaparsetu`. The provided Google services client package is `com.vyaparsetu.customer`. This is a concrete configuration mismatch to reconcile before Firebase or release identity claims. The Google services Gradle plugin does not appear in the inspected checked-in root/app Gradle build files; whether Expo prebuild or another build step supplies it is unresolved.
- `MainActivity` starts a single-task `main` React component and wraps the default React Native delegate with Expo. `MainApplication` initializes React Native and Expo lifecycle dispatch. The checked-in Android manifest registers only launcher MAIN/LAUNCHER intent handling; it has no explicit `vyaparsetu-customer` URI intent filter or app-link host. Expo config declares a scheme, but its realization in the committed native project/release package was not verified.
- The app config sets `usesCleartextTraffic: true`; Android debug and debugOptimized manifests also allow cleartext. The checked-in main manifest does not set the flag. Effective release behavior depends on native prebuild/manifest merge and must be inspected in the actual release artifact.
- Release `build.gradle` currently signs with the debug signing configuration, uses versionCode 1/versionName 1.0, and leaves minification off by default. This identifies the checked-in build configuration; it is not evidence of the signing configuration used by a separate release pipeline.

## Location permission and delivery tracking lifecycle

- Expo config declares fine, coarse, and background Android location permissions (fine/coarse entries are duplicated) and enables the `expo-location` background-location plugin. `useDeliveryLocation` requests foreground permission first, then background permission; background denial logs a warning and proceeds with foreground-only tracking.
- The checked-in `android/app/src/main/AndroidManifest.xml` itself has no location or foreground-service permission declarations. This means the required Android permissions must be supplied by Expo prebuild/plugin output. The declared config and committed native manifest need parity verification for the build actually shipped; generated merge output was intentionally not treated as source-of-truth evidence.
- Tracking starts only while app state is active and a current route exists. It checks location services, stores active route ID, starts balanced-accuracy updates at 20m/3000ms, and declares a foreground-service notification. Returning to foreground attempts a restart after 500ms. No active route or duty off calls stop; a stale task is stopped before restart.
- Background task drops mocked points and accuracy >50m, locally throttles to 2 seconds, requires stored access token and route ID, then sends a direct authenticated PUT to `/delivery/location`. On 422 it clears route ID and stops location updates. Other errors enqueue an offline `LOCATION_UPDATE`; `lastSentTime` updates only on successful request, so queued retries are a separate path. See the delivery-specific report for server validations and offline queue consumers.

## Push notification OS behavior

- Active app startup in `App.tsx` invokes `ExpoPushNotificationService.registerForPushNotificationsAsync()` once on mount, then checks last notification response and installs receipt/tap/token-rotation listeners.
- Android Expo channels are registered as `default`, `orders`, `payments`, and `promotions`. The Expo notification handler suppresses foreground system banners/sound while retaining notification list/badge behavior; the app expects socket-driven in-app toast for visible foreground alerts.
- Push permission is requested during app startup when running on a physical device. Registration is not gated on user role or notification preference. `saveTokenToBackend` returns without saving if auth state is not ACTIVE. Because registration runs once before auth bootstrap/login may finish, there is no explicit status-change retry in `App.tsx`; a later token-rotation event is the only re-save trigger visible in this path. Token registration and auth bootstrap ordering should be checked on cold start.
- A separate Firebase Messaging helper (`PushNotificationService`) exists and can request permission, get FCM token, and configure foreground/background handlers, but no production invocation of its setup methods was found in the searched app source. The app's visible active push path is Expo Notifications. Keep this distinction when mapping native Firebase dependencies.
- iOS location usage descriptions/background location and plugins are present in Expo config, but this audit is Android-focused and did not inspect the generated iOS app.

## Coverage and evidence

Reviewed files are listed in `extra-android-native-coverage.json`. Relevant source: app config, checked-in manifest/Gradle/Kotlin entry points, app startup, Expo and Firebase notification services, delivery location hook and TaskManager task. Generated Android build directories and dependency manifests were excluded because they are artifacts or third-party input; they are not used to claim source coverage.

## Verification required

1. Align Expo package, Android `applicationId`/namespace, Google services client identity, Firebase plugin wiring, and release signing configuration.
2. Confirm prebuild produces location/background/foreground-service and Android 13+ notification permissions in the release manifest.
3. Verify scheme/deep-link intent filters, notification cold-start navigation, and channel behavior in a packaged Android app.
4. Verify the push token save order when the app starts unauthenticated and later logs in.
5. Verify background location permission downgrade, foreground-service start/recovery, task cleanup and offline replay on supported Android versions.

