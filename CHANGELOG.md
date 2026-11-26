# Changelog

## 0.1.4 — 2026-11-26

Prepared for npm publication. `package.json`: `repository` / `homepage` / `bugs` /
`author` / `publishConfig`, `engines.dsh >=0.2.2 <0.3.0`, plugin-card fields
(`icon`, `locale/*.json`, `docs/DETAIL.md` + `docs/DETAIL.ru.md`); `CHANGELOG.md`
added to `files`. Docs now install `dsh-hooks-adapter` (npm name or the
`Vertudo/dsh-hooks-adapter` GitHub repo) instead of the upstream package; the test
count in the README tree is corrected to 116. FORK.md is cleaned up for the public
repo (internal host and local paths removed). A Russian README (`README.ru.md`)
joins the language switcher. CI: `.github/workflows/check.yml` runs the test
suite on Linux and Windows, Node 18 and 22. The `bin` target lost its `./` prefix —
npm 11 considers such a target invalid and silently drops `bin` at publish.

## 0.1.3 — 2026-11-20

Fork-only fix: `cordis.patch.yml` still carried `name: hooks-adapter` after the package was renamed,
so dsh failed to import the bundle (`ERR_MODULE_NOT_FOUND`) and the plugin did not activate. `name`
now matches `package.json`; `id` stays `hooks-adapter`. See FORK.md, правка 5.

## 0.1.2 — 2026-11-20

Fork-only fix: the `Stop` hook now receives `stop_hook_active: true` on the repeated stop of a turn
whose first stop it denied, so a denying Stop hook can end the turn instead of looping. dsh has no
such flag, so the plugin tracks the steered turn itself; a new turn resets it. See FORK.md, правка 4.

## 0.1.1 — 2026-11-19

Fork-only release: the package moved to its own repository and is renamed
`dsh-hooks-adapter`, so the repository and the npm name match. The DSH plugin id, the
`hooks-adapter` CLI command and the injected-context source `plugin:hooks-adapter` are
unchanged — see FORK.md.

## 0.1.0 — 2026-08-17

Initial release: a universal hooks compatibility layer for DeepSeek Harness (dsh).

- Reads hooks configs from Claude Code (`.claude/settings.json`), Codex (`.codex/hooks.json`),
  opencode (`opencode.json`) and native configs; maps lifecycle events to dsh extension points.
- Four handler kinds: shell, webhook, oracle (LLM evaluation) and proxy (subagent delegation).
- Timeout control with whole-process-tree cleanup, `onError` degradation policy
  (ignore/warn/block), and strict-JSON contract decoding (incl. markdown-fenced oracle answers).
- Three integration modes: dsh Cordis plugin (`dsh/plugin.js`), stdio JSON-lines protocol
  (`listen`), and a one-shot CLI (`validate`/`run`/`dump`/`list`).
- Zero runtime dependencies, pure ESM + JSDoc types, `node --test` suite (111 items).
