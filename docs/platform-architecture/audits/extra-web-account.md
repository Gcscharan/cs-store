# Web account, preferences, referral, and support audit

**Review type:** Static source trace. No browser request, database mutation, or runtime state was exercised. This is a bounded slice, not proof of complete account coverage.

## Reachability and route groups

`frontend/src/App.tsx` mounts public `/privacy`, `/terms`, `/contact-us`, and `/help-support` routes. Customer account routes `/settings`, `/account`, `/account/profile`, `/account/profile/edit`, `/account/settings`, and `/account/notifications` are wrapped in `AuthGate` requiring `customer`. `/refer-and-earn` is authenticated but has no required customer role. `/admin/support` is a separate admin route. `AccountPage` sends language to `/account/settings`; its profile, orders, settings, notification, help, and logout actions are translated-label switch cases (`AccountPage.tsx:37-64`).

## Profile read and update

- `getProfile` in `frontend/src/store/api.ts:191-195` reads `/auth/me`; response unwraps `response.user` when present. The backend mounts auth routes at `/api/auth` when auth is enabled (`backend/src/createApp.ts:262-266`).
- Edit form initializes name, email, phone from the profile and validates non-empty name/email plus a client phone regex. It sends the three fields with `PUT /user/profile`, updates Redux with `result.user`, refetches and redirects (`EditProfilePage.tsx:36-62,83-119`; API mutation `store/api.ts:196-202`).
- Backend `PUT /api/user/profile` is JWT authenticated. Controller only extracts `name`, `phone`, `email`, calls `UserProfileService.updateUserProfile`, then publishes `ACCOUNT_PROFILE_UPDATED`; publish failure is logged and does not fail the profile update (`backend/src/domains/identity/routes/user.ts:24-25`, `controllers/userController.ts:72-114`). Service updates only those three fields and returns `user` with id/name/email/phone/role. It uses `runValidators:true` (`backend/src/domains/user/services/UserProfileService.ts:~35-75`).
- The edit UI logs the entire fetched profile and its name/email/phone/avatar fields (`EditProfilePage.tsx:47-55`), which may place account PII in browser developer/telemetry logs. Avatar is displayed in read-only `ProfilePage` only as an initial; edit DTO does not upload or update avatar.
- Profile surfaces are duplicated: `/profile` renders `ProfilePage`; `/account/profile` renders `AccountPage`; edit is `/account/profile/edit`. This creates separate display/action behaviors. No dedicated profile image change flow is wired in the audited web pages.

## Account settings, logout, and deletion

`SettingsPage` loads notification preferences, language, currency, logout, and deletion controls.

- Language/currency use client contexts/local state; language is persisted under `app-language` in `LanguageContext.tsx:38-46`. No backend preference update is called by those selectors. Currency is also a client preference (provider wiring remains outside this slice).
- Settings notification toggles maintain four flat booleans (`orderUpdates`, `promotions`, `newsletter`, `sms`) and call the shared preference API with those keys (`SettingsPage.tsx:60-89`). The backend endpoint instead defines channel/category-shaped preferences. Flat keys are not consumed by the notification channel logic observed in the API contract.
- Logout asks `window.confirm`, clears all local and session storage, dispatches Redux `logout`, navigates home, and displays success without waiting for `/auth/logout` (`SettingsPage.tsx:92-107`). The separate `useLogout` hook does call `/auth/logout` first with a bearer token and refresh token, then clears an explicit list of auth/cache keys and dispatches full app/API reset; `AccountPage` uses this hook. Thus two web logout entry points have different server revocation and cleanup semantics. `useLogout` also writes debug audit messages while handling storage keys and tokens; confirm logs never contain credential values before production use.
- Delete button calls `DELETE /api/user/delete-account` after a confirm dialog (`SettingsPage.tsx:109-129`). The route is authenticated and controller starts a Mongo transaction, deletes cart/payment/OTP/notification records, anonymizes rather than deletes order records, and deletes the user record (`backend/src/domains/identity/routes/user.ts:60`, `controllers/userController.ts:914-~1020`). The UI's generic “delete account” copy should be read as account removal plus retained anonymized order records. Separate `/api/auth/delete-account` route also exists and maps to a different `deleteAccount` symbol in the auth controller; parity between paths is unresolved here.
- If deletion fails, client shows error and retains session. On success it clears all local/session storage and dispatches logout, while RTK Query `onQueryStarted` resets API cache.

## Notification preferences

Backend routes `GET/PUT /api/user/notification-preferences` require authentication (`backend/src/domains/identity/routes/user.ts:48-57`). GET returns either stored data or a default nested object keyed by `whatsapp/email/sms/push/desktop/inapp`, each with `enabled` and `categories` (`userController.ts:1041-1193`). PUT accepts either a full `preferences` object or granular `{channelId, categoryKey, subcategoryKey, enabled}`; full-object path stores the supplied object without schema/shape validation (`userController.ts:1195-1230`).

There are two incompatible callers:

1. `SettingsPage` reads the same endpoint as flat preferences and sends the flat boolean object; it then rolls back local state on request failure but does not refetch preferences (`SettingsPage.tsx:60-89`). Backend stores those keys, whereas the granular preference page expects channel/category keys.
2. `NotificationPreferencesPage` calls `updatePreferences({ preferences: nextSettings })` (`NotificationPreferencesPage.tsx:389-404`). The RTKQ mutation wraps its argument again as `{ preferences }` (`store/api.ts:659-665`), so the outgoing body is `{ preferences: { preferences: nextSettings } }`. The backend full-object path persists that nested wrapper unchanged. The GET result then has no top-level `whatsapp/email/...` channel entries, causing the granular UI's hydration/render assumptions to diverge. Its catch path shows an error but does not revert optimistic local state.

Both pages therefore write incompatible data shapes; the granular page additionally double-wraps. Notification preferences should be mapped as an observed contract conflict, not a functioning end-to-end setting.

## Referral and earnings

- `/refer-and-earn` renders `ReferAndEarnPage`. Only when pathname begins `/delivery/` does it fetch `/api/delivery/referral`; the customer path returns early and never calls the customer referral API (`ReferAndEarnPage.tsx:33-77`).
- Delivery referral endpoint is mounted at `/api/delivery/referral`, authenticated and delivery-role restricted. It returns `{success, referralCode}` (`backend/src/routes/deliveryAuth.ts:63`, `controllers/deliveryAuthController.ts:126-149`). This matches the client field for delivery users.
- Customer endpoints exist at `/api/user/referral` and `/api/user/referral/stats`, both authenticated (`domains/identity/routes/user.ts:29-32`). The former returns `{code, link}`, not `referralCode`; stats calculates count but explicitly fabricates `totalEarned = totalReferrals * 50`, `pending=0`, `completed=totalReferrals` (`userController.ts:846-912`). The customer page does not call either endpoint; its stats are hard-coded zero (`ReferAndEarnPage.tsx:291-310`).
- Delivery link targets `/delivery/signup?ref=...`; whether signup consumes and persists `ref` was not established in this slice. Reward cards show ₹200/₹50/₹500 incentives, while user referral stats use mock ₹50 and no real wallet/reward ledger was found in these call paths.

## Support, contact, legal, and notifications pages

- `ContactUsPage` requires authentication before submit, requires only a 3-character trimmed message, appends optional user-entered name/email into the message body, and calls `POST /api/support/requests` with category `general`, optional subject, and combined message (`ContactUsPage.tsx:32-76`; RTKQ `store/api.ts:718-730`). It does not send `contactPhone` from this form. Failure 401 navigates login; other failures show API error.
- The contact/help page offers hard-coded `tel:+918001234567` and `mailto:support@csstore.com`; live chat is a route to `/customer-care` (HelpSupportPage.tsx:81-90). Privacy page uses `support@yourstore.com` for grievance and support (`PrivacyPolicyPage.tsx:315-325,370-383`), a conflicting placeholder contact. Terms page renders translations and `new Date().toISOString().slice(0,10)` as “last updated”, so the displayed date is current render date rather than a fixed policy revision (`TermsConditionsPage.tsx`, header section). Customer care, FAQ and some corporate routes are separate public pages and were not audited in depth.
- `/account/notifications` route mounts `NotificationsPage`, not `NotificationPreferencesPage`; dedicated granular preferences are `/notification-preferences` (public route entry found in `App.tsx:505`, its auth wrapper should be verified). Account menu's “notifications” action therefore goes to notification inbox, while the settings page owns the flat preference controls.
- Support inbox state/assignment details were assigned to the separate support-domain audit; this report limits itself to customer web submissions and routes.

## Source coverage

Deeply inspected source paths:

- `frontend/src/App.tsx`
- `frontend/src/pages/AccountPage.tsx`
- `frontend/src/pages/ProfilePage.tsx`
- `frontend/src/pages/EditProfilePage.tsx`
- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/pages/NotificationPreferencesPage.tsx`
- `frontend/src/pages/NotificationsPage.tsx` (route relation)
- `frontend/src/pages/ReferAndEarnPage.tsx`
- `frontend/src/pages/ContactUsPage.tsx`
- `frontend/src/pages/HelpSupportPage.tsx`
- `frontend/src/pages/PrivacyPolicyPage.tsx`
- `frontend/src/pages/TermsConditionsPage.tsx`
- `frontend/src/hooks/useLogout.ts`
- `frontend/src/contexts/LanguageContext.tsx`
- `frontend/src/store/api.ts` (relevant endpoints)
- `backend/src/createApp.ts` (mounts)
- `backend/src/domains/identity/routes/user.ts`
- `backend/src/domains/identity/routes/auth.ts` (route declaration)
- `backend/src/domains/identity/controllers/userController.ts` (profile, deletion, preferences, referral excerpts)
- `backend/src/domains/user/services/UserProfileService.ts`
- `backend/src/routes/deliveryAuth.ts`
- `backend/src/controllers/deliveryAuthController.ts` (delivery referral excerpt)

## Unresolved items

- Confirm effective enablement of auth router and route-level role/access policy for `/notification-preferences`.
- Compare both account deletion endpoints and identify which is linked from any other UI.
- Determine whether referral codes are accepted/stored by customer/delivery signup, and identify real reward ledger/settlement owners.
- Verify support controller persistence, validation, rate limits and admin resolution status transitions (covered by separate support audit).
- Confirm provider-side preference consumers and preference schema validation; static page storage alone does not prove delivery respects settings.
- Review browser logging/redaction behavior for profile and logout flows.
