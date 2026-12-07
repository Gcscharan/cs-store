# Cross-platform localization audit

**Method:** static source inspection of language setup, selectors, locale resources, and visible translation consumers. No device/browser language switch was exercised. This report covers the localization subsystem, not every individual UI string.

## Web

`frontend/src/App.tsx` wraps the routed app in `LanguageProvider`. `frontend/src/contexts/LanguageContext.tsx` defines the supported union `en | te | hi`, imports three JSON resource trees and reads/writes `localStorage["app-language"]`. `SettingsPage.tsx` updates the context from a selector with exactly those three options. Changing the selection updates the context synchronously; components using `useLanguage()` rerender.

The `t(key, params)` helper resolves a dotted key in the chosen locale, then English, then returns the key. A non-string lookup also returns the key. Interpolation replaces the first occurrence of each `{{param}}`; repeated placeholders are not globally replaced. `localStorage` is read without a try/catch and the persisted value is cast to `Language` without validating its membership. Invalid values usually fall through to English in `t`, but `language` is still invalid and direct consumers such as product name translation may not behave consistently.

The three web JSON locales have matching key sets: 1,537 leaf entries each. A static comparison found 525 translated-locale string values identical to English in both Hindi and Telugu (about 34%). This is a localization completeness signal, not proof every identical string is wrong; proper nouns and shared labels can intentionally remain unchanged. The resource sets should be reviewed for untranslated copy. Some visible pages use `useLanguage`, while many other JSX literals remain hard-coded English; there is no global automatic extraction or runtime missing-key reporting.

## Mobile

`apps/customer-app/App.tsx` imports `src/i18n` before rendering. That module configures i18next/react-i18next with shared `@vyaparsetu-platform/i18n` resources, an asynchronous AsyncStorage language detector, and English fallback. The detector reads `AsyncStorage["user-language"]`; its `cacheUserLanguage` writes the same key when i18next changes language. The shared resource package contains `en`, `hi`, and `te` only.

The Settings screen uses a separate key `@vyaparsetu_language`. It loads and saves a local `selectedLanguage` React state and offers `en`, `hi`, `te`, and `ta`. `handleLanguageChange` does not call `i18n.changeLanguage` and writes a key the detector never reads. Consequently the picker can display a newly selected language while the app continues rendering in the language selected at i18next initialization. Tamil has no corresponding resource or imported locale data. Device-level Intl data imports only cover English, Hindi and Telugu.

Only a narrow mobile surface uses `useTranslation` in the inspected application source: HomeScreen, CustomerDashboardScreen and HomeSearchBar. HomeScreen and HomeSearchBar wrap several strings with `safeT`, which replaces missing keys with custom text or a humanized key. The utility does not make application-wide translation safe; most screens, including Settings, render English literals. Direct `t` usage outside `safeT` can show raw i18next keys when a key is absent. Initialization is started during module import and not awaited by the root render; `useSuspense:false` permits rendering before detector resolution, so the initial language can switch after async storage responds.

Shared mobile locale key sets are 1,541 (English) and 1,537 (Hindi/Telugu) leaves. Hindi and Telugu each have 524 values identical to English (about 34%); English has four additional keys. This deserves editorial review. The shared package's `initI18n(language)` helper sets an explicit `lng` only on first initialization; the mobile app instead builds its own detector configuration and imports `resources` directly.

## Cross-platform findings

| Area | Web | Mobile | Finding |
|---|---|---|---|
| Preference persistence | `app-language` in localStorage | i18next reads `user-language`; settings writes `@vyaparsetu_language` | Mobile setting is disconnected from active detector. |
| Supported choices | en, hi, te | picker offers en, hi, te, ta; resources only en, hi, te | Tamil is a selectable but unsupported language. |
| Translation mechanism | Custom context lookup | i18next + react-i18next | Two separate implementations and resource consumption models. |
| Missing values | English fallback, then raw key | i18next English fallback; `safeT` only on selected screens | Fallback behavior is not uniformly user-friendly. |
| Coverage | Broad `useLanguage` adoption but some hard-coded strings | Only a few `useTranslation` consumer files; many screens are English literals | Language selector does not imply whole-app localization. |
| Locale key parity | en/hi/te keys align | en has four more leaves than hi/te | Resource parity should be enforced in CI. |

## Evidence paths

- `frontend/src/contexts/LanguageContext.tsx` — supported locales, persistence, lookup/fallback and interpolation.
- `frontend/src/App.tsx` — provider activation.
- `frontend/src/pages/SettingsPage.tsx` — web language selector.
- `frontend/src/locales/{en,hi,te}.json` — web resources.
- `apps/customer-app/App.tsx` — mobile i18n module import.
- `apps/customer-app/src/i18n/index.ts` — detector key, resources, fallback and async initialization.
- `apps/customer-app/src/screens/settings/SettingsScreen.tsx` — separate preference key and four-option picker.
- `apps/customer-app/src/utils/safeTranslate.ts` — opt-in missing-key fallback.
- `apps/customer-app/src/screens/home/HomeScreen.tsx`, `CustomerDashboardScreen.tsx`, `components/HomeSearchBar.tsx` — observed mobile translation consumers.
- `packages/i18n/src/index.ts`, `packages/i18n/src/locales/{en,hi,te}.json` — shared mobile resource package.

## Gaps / verification work

1. Connect the mobile language selector to the detector key and `i18n.changeLanguage`, or remove the nonfunctional choice.
2. Decide whether Tamil is a supported product locale; add translations and locale-data dependencies before exposing it.
3. Choose one shared language preference contract across web/mobile if preference portability is intended.
4. Audit hard-coded user-facing strings and replace direct `t` calls where missing keys could render raw identifiers.
5. Review the 524/525 locale values identical to English and the four mobile-only English keys.
6. Validate persisted language values and guard storage access.
7. Add resource-key parity and missing-translation checks to the development workflow; no such check was established in this bounded audit.
8. Verify first-render behavior on a device with each saved language and with storage unavailable; not runtime tested here.
