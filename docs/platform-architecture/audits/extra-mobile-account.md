# Mobile account, settings and support audit

Static source review only. No mobile runtime or backend mutation was invoked. Scope: account/profile/settings/info screens, navigation, mobile API clients, and relevant identity controller/service paths.

## Account navigation and profile

`AccountScreen` is the profile tab root. Its menu links to orders, saved addresses, notifications, referral, settings, edit profile, help/contact, cancellation policy, privacy, terms and about. It calls `useGetProfileQuery` and supports pull-to-refresh; loading and query-error states replace the account menu with a loader or retry view.

Profile GET in `profileApi.ts` uses `GET /auth/me`, which resolves the identity via PostgreSQL `IdentityRepository` and returns a safe response containing profile-completion information. A separate `GET /user/profile` is mounted and uses `UserProfileService`/Mongo-backed user repository, but this mobile client does not use it for profile read. The API client therefore has two profile read authorities in the backend.

Edit Profile initializes name, phone and avatar from the `/auth/me` result. Name is required; phone is optional but if supplied must match ten digits beginning 6–9. Image picker requests media-library permission, selects/crops a square image at quality 0.7, encodes base64, and POSTs `/uploads/cloudinary` with bearer token read directly from storage; on success it expects `data.full`. Profile save sends name/phone/avatar to `PUT /user/profile`. However, the controller destructures only `name`, `phone`, `email` and the `UserProfileService` update DTO also omits avatar, so the profile picture value returned by the upload is not persisted by this update call. The route can publish an `ACCOUNT_PROFILE_UPDATED` event best-effort after persistence; event failure is logged but does not fail the update.

The `/user/profile` service applies Mongo document validators via `runValidators:true`, but the controller does not show explicit field-level validation. Phone validation in this screen is client-side; backend schema rules must be treated as the ultimate guard. Redux profile mapping in the screen updates id/name/email/phone/role after a successful update, omitting avatar.

## Logout

Account logout removes the Expo push token while authenticated, resets RTK Query state, purges Redux Persist state, dispatches auth logout, and removes access/refresh tokens. These sequential operations are not wrapped in a `try/finally`; a token deregistration or persistence failure can prevent subsequent cleanup. The screen logs user ID and timestamp after completion (no token). Auth API also exposes `/auth/logout`, but this account action does not call it; whether the server revokes/blacklists refresh credentials on mobile logout requires separate auth-flow verification.

## Notification preferences: incompatible client shapes

Two different preference screens and API definitions coexist:

1. `SettingsScreen` uses `profileApi`'s flat booleans `{orderUpdates,promotions,newsletter,sms}`. It GETs `/user/notification-preferences`; toggle performs an optimistic local update then PUTs the entire flat object and reverts to the captured previous object on failure.
2. `NotificationPreferencesScreen` uses `settingsApi`'s nested shape with `push`, `inapp`, `socket` channel toggles and category maps (`orders`, `delivery`, `payments`, `account`, `promotions`). It merges server values with all-true defaults, updates optimistically, and sends `{preferences: next}`. It can toggle a category across every channel. The category-enabled indicator returns true when at least one enabled channel allows that category; it does not mean all channels are enabled.

Backend `updateNotificationPreferences` accepts either a complete `{preferences: object}` replacement or a legacy granular body using `channelId/categoryKey/subcategoryKey/enabled`. The flat shape from `SettingsScreen` is neither wrapped in `preferences` nor one of the granular forms, yet the screen types it as accepted. The nested screen's request matches the full-object branch, but backend GET returns a richer stored/default object (including email/WhatsApp and nested categories); it does not normalize to the UI's push/inapp/socket structure. Consequently both screens can replace each other's preference schemas or display defaults that differ from server defaults. Backend storage writes the full submitted object without visible schema validation in the controller. A separate profile screen and settings screen share the same endpoint but do not invalidate preference query tags.

`NotificationPreferencesScreen` is registered in `RootNavigator` under `NotificationPreferences`, but account menu and `ProfileNavigator` route to `Settings` / `Notifications`, and no navigation call to `NotificationPreferences` was found in the scoped screen set. Treat this richer screen's reachability as unverified; it may be opened by an external deep link or another caller outside this scope.

Backend's nested defaults cover email/WhatsApp and categories. The UI notes that critical notifications (payment failures/security) always deliver regardless of preferences; backend dispatcher enforcement was not traced in this mobile account slice.

## Language and settings

`SettingsScreen` offers English, Hindi, Telugu and Tamil; selection is stored under AsyncStorage key `@vyaparsetu_language`. Separately, app i18n initializes an async detector reading/writing `user-language`. Settings does not call `i18n.changeLanguage` or use the detector key. Thus the visible selection persists in its screen but source does not connect it to the active translation engine. Selection/storage errors are silently swallowed.

Currency is a static ₹ INR label and app version is hard-coded `1.0.0`. Terms and Privacy rows in Settings are visual rows with no press handler. The account menu separately navigates to Terms and Privacy screens.

## Account deletion

Settings displays a destructive confirmation warning and calls `DELETE /user/delete-account`. On success it removes access/refresh tokens, dispatches auth logout and shows a deleted alert. It does not explicitly reset API cache or purge persisted Redux state as `AccountScreen` logout does. Failure shows backend error text when available.

The mounted `/user/delete-account` controller starts a Mongo transaction, deletes cart, anonymizes order owner/name/phone while retaining orders, deletes Payment, OTP and Notification rows, then deletes User; transaction aborts on caught errors. The response calls this deletion of “all personal data”, though order addresses retain their structure with name/phone replaced by `DELETED_USER`, and the scoped sequence does not show cleanup of PostgreSQL identity/device-token rows, referral relationships, push-token registry rows, or other domain records. A second authenticated `DELETE /auth/delete-account` handler exists and simply deletes User directly without the comprehensive transaction/anonymization. Since the mobile client calls `/user/...`, it reaches the comprehensive handler; duplicate endpoint semantics are a backend consistency risk. The UI warning says all orders are deleted, while backend explicitly anonymizes/preserves them. Backend deletion logs user email/name and returns detailed deleted counts; check log/privacy policy and retention against intended policy.

## Referral

`ReferEarnScreen` calls authenticated GET `/user/referral` and `/user/referral/stats`, allows copy via Expo Clipboard and invokes native share sheet. If referral GET fails or has no code, it synthesizes `VS` + last four phone digits (or `XXXX`). Screen advertises ₹50 to referrer and friend, first-order-above-₹200 terms, and wallet credits. Backend creates a persistent referral code if absent using `VS` plus uppercase last six user-ID characters; stats use `User.countDocuments({referredBy:userId})` and `totalEarned=totalReferrals*50` explicitly labeled mock, with completed equal to total referrals. No referral attribution/discount/wallet-credit mutation was found in this path; displayed benefit copy is not evidence of implemented rewards. Clipboard/share errors do not have visible recovery UI.

## Help, contact, legal and policy content

Help screen contains static FAQ copy and opens telephone, WhatsApp URI or support email with basic `canOpenURL`/catch handling. Contact screen opens phone/email/maps to a hard-coded Hyderabad coordinate and displays social buttons without handlers. Privacy Policy is static text last updated March 2024 and includes data-use, third-party sharing, deletion and rights claims; Terms and Cancellation pages are static policies. No ticket submission, support case storage, staff assignment or case status API is invoked by these screens. Some FAQ policy claims (returns within 7 days/refund 5–7 business days) require reconciliation against backend eligibility and provider logic.

## Source paths reviewed

- `apps/customer-app/src/screens/profile/AccountScreen.tsx`
- `apps/customer-app/src/screens/profile/EditProfileScreen.tsx`
- `apps/customer-app/src/screens/settings/SettingsScreen.tsx`
- `apps/customer-app/src/screens/settings/NotificationPreferencesScreen.tsx`
- `apps/customer-app/src/screens/info/{ReferEarnScreen,HelpSupportScreen,ContactScreen,PrivacyPolicyScreen,CancellationScreen,TermsScreen}.tsx`
- `apps/customer-app/src/api/{profileApi,referralApi,settingsApi,authApi}.ts`
- `apps/customer-app/src/navigation/{ProfileNavigator,RootNavigator}.tsx`
- `apps/customer-app/src/i18n/index.ts`
- `backend/src/domains/identity/routes/{user,auth}.ts`
- `backend/src/domains/identity/controllers/{userController,authController}.ts`
- `backend/src/domains/user/services/{UserProfileService,UserAccountService}.ts`

All listed files were read for relevant paths; this is not a complete audit of every helper, middleware, storage repository, backend event consumer, or account-related model. No runtime verification performed.
