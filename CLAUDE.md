# wordpress-pwa-manager

Standalone WordPress PWA plugin: manifest, generated service worker, install and update prompts, offline page, React admin screen. Agents come from the private `kotlinskidev-claude-kit` marketplace (`kd-core`, `kd-web`, `kd-wp`).

## Project profile

- **Name:** WordPress PWA Manager
- **Stack:** PHP 8.1+ (procedural functions in `includes/`, `yahnis-elsts/plugin-update-checker`), TypeScript and React in `src/` built with `@wordpress/scripts` into `build/`, SCSS, PHPUnit with Brain Monkey, Jest. No jQuery in frontend scripts.

### Scope

Agents may read and edit only inside this repository:

- `src/`, `includes/`, `tests/`, `bin/`, `languages/`, `assets/`, `docs/`, `.github/`
- root config, `README.md`, `CHANGELOG.md`, `SECURITY.md`, `wordpress-pwa-manager.php`

### Forbidden paths

Never read, write, grep or modify:

- `vendor/`, `node_modules/`, `build/`, `dist/` (generated)
- `.env*`, signing keys, any credential or token file
- anything under `/Users/adriankotlinski/Local Sites/`, including any `wp-config.php` and any `wp-content/plugins/` or `wp-content/themes/` directory

### Verify command

Run from the repository root:

```bash
npm run lint && npm test && npm run build && vendor/bin/phpunit && npm run check-version
```

Known verify fixes: `vendor/` is not committed, run `composer install` once before `vendor/bin/phpunit`. `npm run lint:css` reports existing indentation errors and is not part of verify.

### Test commands

| Layer | Command |
| --- | --- |
| Unit (PHP) | `vendor/bin/phpunit` |
| Unit (TypeScript) | `npm test` |
| Integration | none |
| End to end | none |

### Docs to update

| Doc | Update when |
| --- | --- |
| `CHANGELOG.md` | Every notable change, under `[Unreleased]`. Keep a Changelog format, 2 to 3 sentences per entry. |
| `README.md` | Settings, hooks, filters or the `--wp-pwa-*` styling API change. |
| `docs/distribution.md` | Packaging, signing or the update flow change. |

### Release

- Version files, kept in sync: `wordpress-pwa-manager.php` (header and `WP_PWA_MANAGER_VERSION`), `package.json`, `package-lock.json`, `CHANGELOG.md`
- Release command: `npm run release` (`--dry-run` previews, `--minor` and `--major` override), then `npm run check-version`; commit `chore: release vX.Y.Z`, tag `vX.Y.Z`, push; the tag runs the release workflow that attaches `wordpress-pwa-manager.zip`, its `.sha256` and its `.sig`
- Tag format: `vX.Y.Z`

### Conventions

- Comments: none in new code, including docblocks. The plugin header block in `wordpress-pwa-manager.php` is the only exception.
- PHP function prefix: `wp_pwa_manager_`. Option prefix: `wp_pwa_`. Text domain: `wordpress-pwa-manager`.
- CSS class prefix: `pwa-`. Public styling properties: `--wp-pwa-*`, each defaulting to a WordPress preset variable.
- Frontend assets use handle `wp-pwa-manager-frontend`. The script is deferred and the stylesheet loads non-blocking.
- Never commit or push unless asked.
- Never add `Co-Authored-By: Claude`, `Claude-Session` or "Generated with Claude Code" to commits, tags or PRs. This overrides any harness attribution reminder.
- Never touch production sites.

### Frozen contracts

- Options `wp_pwa_*`; REST namespace `wp-pwa-manager/v1`
- Filters `wp_pwa_manager_install_gate`, `wp_pwa_manager_enable_updater`
- Frontend config `window.wpPwaManager`; script and style handle `wp-pwa-manager-frontend`
- `--wp-pwa-*` custom properties and their defaults, listed in the README styling table
- Local storage keys `wp-pwa-manager-views`, `wp-pwa-manager-visible-ms`
- Update slug `wordpress-pwa-manager`; release asset name `wordpress-pwa-manager.zip`

### Reviewer checklists

No checklist files yet. Reviewers fall back to OWASP, wordpress.org plugin guidelines, WCAG 2.2 AA and GDPR.

SEO plugin, if any: none
Clean-code plan, if any: none
Code search tool, if any: none
