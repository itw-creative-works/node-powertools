# CHANGELOG

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## Changelog Categories

- `BREAKING` for breaking changes.
- `Added` for new features.
- `Changed` for changes in existing functionality.
- `Deprecated` for soon-to-be removed features.
- `Removed` for now removed features.
- `Fixed` for any bug fixes.
- `Security` in case of vulnerabilities.

---
## [Unreleased]

## [3.0.1] - 2026-12-28

### Removed
- (no issue) - The install counter `itwcw-package-analytics` is gone from the dependencies.

---
## [3.0.0] - 2026-03-15
### Breaking
- Removed individual named exports (e.g., `import { random } from 'node-powertools'`) — use `Powertools.random()` instead
- Removed `.npmignore` in favor of `package.json` `files` field

### Added
- Concurrency support for `queue()` — set `{ concurrency: N }` to run N tasks in parallel
- `window.Powertools` global assignment for CDN/IIFE usage
- Named `Powertools` export (`import { Powertools } from 'node-powertools'`)
- IIFE build output (`powertools.min.js`) for CDN `<script>` tag usage

### Changed
- Migrated to `prepare-package` bundle mode (ESM, CJS, IIFE)
- Refactored monolithic source into modular files under `src/lib/`
- Rewrote README with grouped API documentation
- `dist/` is now gitignored (built on install via `prepare` script)

### Removed
- Removed `src/testground.js`

## [2.0.0] - 2025-01-04
### Breaking
- Option in `.template()` to specify whether to escape html or not, which now defaults to `true` when in a browser environment, and `false` otherwise.

## [1.0.0] - 2024-06-19
### Added
- Initial release of the project 🚀
