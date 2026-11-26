# dsh-hooks-adapter

Universal hooks compatibility layer for DeepSeek Harness (dsh). The plugin reads
hooks declarations written for other agent harnesses — Claude Code
(`.claude/settings.json`), Codex (`.codex/hooks.json`), opencode (`opencode.json`)
and its own native format — maps their lifecycle events to dsh extension points
and runs the handlers unchanged. Configs are read-only: nothing is migrated or
rewritten.

## Handler kinds

| Config type | Behavior |
| --- | --- |
| `command` | spawns a shell process, feeds the JSON contract on stdin; exit 2 or `decision: "block"` blocks the call |
| `http` | POSTs JSON to a URL; the response body is the decision |
| `prompt` | asks an LLM endpoint to evaluate; `{ok: false}` rejects |
| `agent` / `subagent` | delegates the payload to a subagent runner |

## What the events do

- `PreToolUse` — block or ask before a tool runs; `PostToolUse` / `PostToolUseFailure` — react to the result
- `UserPromptSubmit`, `SessionStart`, `Stop`, `SubagentStart` / `SubagentStop`, `SessionEnd` — inject context, reject prompts, force continuation
- `Notification`, `PreCompact` — manual or via the stdio protocol

## Config sources

Standard locations in the user home and the project directory are discovered and
merged automatically (nine files in a fixed order); a single file can be pinned
with `configPath` + `discover: false` in the profile's `cordis.patch.yml`. A broken
config file only produces diagnostics — it never blocks startup.

## CLI

`hooks-adapter validate | run | dump | list | listen` — one-shot checks and a
stdio JSON-lines server for any host:

```sh
hooks-adapter validate   # check all discoverable configs
hooks-adapter run --event PreToolUse --payload payload.json
```

## Links

- [CONFIG.md](CONFIG.md) — config formats and discovery order
- [EVENTS.md](EVENTS.md) — full event mapping and matcher semantics
- [CONTRACT.md](CONTRACT.md) — stdin/stdout contract and the stdio protocol
- [INTEGRATION.md](INTEGRATION.md) — plugin installation and configuration
- [CLI.md](CLI.md) — CLI reference

Zero runtime dependencies, Node ≥ 18, MIT license.
