# VyaparSetu Shared Packages

This directory is structured so it can become the root of a standalone shared-packages repository. It remains inside the existing monorepo until a registry and repository are configured.

## Packages

| Package | Current consumers | Responsibility |
|---|---|---|
| `@vyaparsetu-platform/types` | Mobile; shared-utils dependency | Shared client-facing TypeScript types |
| `@vyaparsetu-platform/shared-utils` | Web and mobile | Deterministic, platform-neutral helper functions |
| `@vyaparsetu-platform/i18n` | Mobile | Shared translation resources and i18next initialization |

The backend remains authoritative for business rules and API behavior. Shared client packages must not become a second backend implementation.

## Local development

From this directory:

```sh
npm install
npm run build
npm run typecheck
npm run check:artifacts
```

Each package declares its own entry points and package dependencies. `shared-utils` and `i18n` build distributable JavaScript and declarations before packing. `types` is type-only and publishes its `src` declarations.

## Client dependency rule

Clients use explicit semver ranges matching released package versions. Do not use wildcard workspace versions or TypeScript path aliases into this directory. Before independent client repositories can install, publish these packages to the selected private npm registry and configure CI with registry read access. Never commit registry tokens.

## Release sequence

1. Build and review the package changes, then run `npm run check:artifacts` to verify each packed artifact contains its declared export targets and publishable internal dependency ranges.
2. Publish `@vyaparsetu-platform/types` before a new `@vyaparsetu-platform/shared-utils` release that depends on it.
3. Publish `@vyaparsetu-platform/shared-utils` and `@vyaparsetu-platform/i18n` as immutable versions.
4. Pin the selected versions in web/mobile manifests and regenerate their lockfiles from clean checkouts.

Local package artifacts were packed and installed together in a temporary consumer outside the monorepo; the shared-utils/i18n runtime entries and shared type declarations resolved there. This verifies the local tarball contents, not registry authentication or client app builds.

No packages have been published by this change. The registry, package maintainers, and release credentials still need to be assigned.

See [first release readiness and commands](RELEASE_READINESS.md) for missing ownership decisions, registry setup, mobile identity evidence, and the unpublished release procedure.
