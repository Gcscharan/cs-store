# First shared-package release readiness

Status: preparation only. Nothing published; no repositories extracted.

## Decisions and missing evidence

| Item | Verified evidence | Required before publishing |
|---|---|---|
| Packages | `@vyaparsetu-platform/types`, `@vyaparsetu-platform/shared-utils`, `@vyaparsetu-platform/i18n`, all `1.0.0` | Confirm each version is unused in the selected registry |
| Registry | `.npmrc.example` proposes npmjs for the scope | Confirm private registry URL and control of the `vyaparsetu` scope; example is not active configuration |
| Owner | Package author text is not registry ownership | Name organization owner, maintainers and authorized release operator |
| Authentication | Environment-token template exists | Configure publisher access and separate client/CI read access in secret storage; prove authentication without printing tokens |
| Shared source repository | Current source is `packages/` in `https://github.com/Gcscharan/cs-store` | Confirm destination repository URL and release branch; no destination has been created |
| Access | Private distribution is intended | Require restricted visibility; verify registry supports it before first release |
| Artifacts | Local tarball consumer and artifact checks passed previously | Rebuild and pack reviewed commit; review contents and retain checksums |
| Clients | Web uses shared-utils `^1.0.0`; mobile uses all three at `^1.0.0` | Generate separate app lockfiles only after registry installation works |

`^1.0.0` is a compatible range, not an exact pin. The client lockfile records the resolved version. Shared-utils declares types `^1.0.0`; i18n declares its translation dependencies and React peer dependency. The types package is intentionally type-only and has no runtime entry.

## Registry and CI preparation

After the owner selects a registry, create an untracked `.npmrc` from the example and adjust both scope URL and authentication host together. Keep credentials in the environment or CI secret store. Grant install jobs read access and reserve publishing access for the release job/operator. Do not place tokens in commands, logs, documentation, or package artifacts. Do not assume a publish dry run proves authentication or private access.

From `packages/`, with the chosen registry configured, run these read-only checks before release:

```sh
npm whoami --registry="$REGISTRY_URL"
npm view @vyaparsetu-platform/types@1.0.0 version --registry="$REGISTRY_URL"
npm view @vyaparsetu-platform/shared-utils@1.0.0 version --registry="$REGISTRY_URL"
npm view @vyaparsetu-platform/i18n@1.0.0 version --registry="$REGISTRY_URL"
```

A lookup failure must be investigated: unauthorized/network failures do not prove a version is available. Existing versions must never be overwritten or deleted to reuse their number.

## Reviewable release commands (not executed)

From `packages/`, using a clean reviewed source snapshot:

```sh
npm ci
npm run build
npm run typecheck
npm run check:artifacts
mkdir -p release-artifacts
npm pack --workspace=@vyaparsetu-platform/types --pack-destination=release-artifacts
npm pack --workspace=@vyaparsetu-platform/shared-utils --pack-destination=release-artifacts
npm pack --workspace=@vyaparsetu-platform/i18n --pack-destination=release-artifacts
shasum -a 256 release-artifacts/*.tgz
```

Review tarball contents and install these exact artifacts in an external consumer before publication. For a registry supporting npm restricted scoped packages, publish the reviewed tarballs in order:

```sh
npm publish release-artifacts/vyaparsetu-types-1.0.0.tgz --access=restricted --registry="$REGISTRY_URL"
# Verify registry metadata and independently install types before proceeding.
npm publish release-artifacts/vyaparsetu-shared-utils-1.0.0.tgz --access=restricted --registry="$REGISTRY_URL"
npm publish release-artifacts/vyaparsetu-i18n-1.0.0.tgz --access=restricted --registry="$REGISTRY_URL"
```

These are future commands, not authorization to publish during this audit. Confirm the registry, owner and access policy first. Record the commit, tarball checksums, versions and publisher in the release record. If only the first package is authorized, stop after types and verify it.

## Mobile release identity evidence

- Expo `apps/customer-app/app.json` selects `com.vyaparsetu.customer` for Android and iOS and EAS project `4fdb021f-e1f7-420f-a095-dd646ee20186`.
- Local `apps/customer-app/android/app/build.gradle` matches `com.vyaparsetu.customer`. Root `android/app/build.gradle` uses `com.vyaparsetu`.
- Both local Gradle files assign debug signing to release builds. Production signing correctness is unverified; do not infer it from EAS profile names.
- `apps/customer-app/eas.json` requests an Android app bundle for production and internal Play submission. A referenced service-account path does not prove account access, signing credentials or Play application ownership.
- `.easignore` excludes native build outputs but does not exclude native project directories. Inspect the actual EAS upload/build archive to determine whether app configuration generates native projects or uploaded native projects control the build.
- Proposed mobile source is the app-specific Expo project. Final canonical Android project, Play package identity and production signing require EAS build history, credential fingerprints, Firebase package registration and Play Console evidence from the owner. Neither Android tree is confirmed as the production release source by this audit.

## Independent client gate after publication

Copy each client into its own temporary directory outside the workspace without node_modules or a parent workspace. Configure registry read access; install only registry packages and generate app-local lockfiles. Confirm dependency resolution contains no root links or file/workspace dependencies. Run each app's declared build and tests, Expo/EAS native builds, and staging API/authentication/checkout/order/socket flows. Record exact commands and outcomes. These full client checks remain pending. Keep repository extraction gated on successful client verification and confirmed mobile identity.
