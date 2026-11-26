# dsh-hooks-adapter

Универсальный слой совместимости хуков для DeepSeek Harness (dsh). Плагин читает
объявления хуков, написанные для других agent-харнессов, — Claude Code
(`.claude/settings.json`), Codex (`.codex/hooks.json`), opencode (`opencode.json`)
и собственный native-формат, — отображает их события жизненного цикла на точки
расширения dsh и выполняет хук-обработчики без изменений. Конфиги только
читаются: ничего не мигрирует и не переписывается.

## Типы обработчиков

| Тип в конфиге | Поведение |
| --- | --- |
| `command` | запускает shell-процесс, подаёт JSON-контракт на stdin; код 2 или `decision: "block"` блокирует вызов |
| `http` | отправляет JSON по HTTP; тело ответа — решение |
| `prompt` | спрашивает LLM-эндпоинт; `{ok: false}` отклоняет |
| `agent` / `subagent` | делегирует payload субагенту |

## Что делают события

- `PreToolUse` — блокировка или запрос подтверждения перед вызовом инструмента; `PostToolUse` / `PostToolUseFailure` — реакция на результат
- `UserPromptSubmit`, `SessionStart`, `Stop`, `SubagentStart` / `SubagentStop`, `SessionEnd` — внедрение контекста, отклонение промпта, принудительное продолжение
- `Notification`, `PreCompact` — вручную или через stdio-протокол

## Источники конфига

Стандартные расположения в домашнем каталоге и в каталоге проекта находятся и
объединяются автоматически (девять файлов в фиксированном порядке); один файл
можно закрепить через `configPath` + `discover: false` в `cordis.patch.yml`
профиля. Сломанный конфиг даёт только диагностику — запуск им не блокируется.

## CLI

`hooks-adapter validate | run | dump | list | listen` — разовые проверки и
stdio JSON-lines сервер для любого хоста:

```sh
hooks-adapter validate   # проверить все находимые конфиги
hooks-adapter run --event PreToolUse --payload payload.json
```

## Ссылки

- [CONFIG.md](CONFIG.md) — форматы конфигов и порядок обнаружения
- [EVENTS.md](EVENTS.md) — полное отображение событий и семантика matcher
- [CONTRACT.md](CONTRACT.md) — контракт stdin/stdout и stdio-протокол
- [INTEGRATION.md](INTEGRATION.md) — установка и настройка плагина
- [CLI.md](CLI.md) — справочник CLI

Нулевые зависимости, Node ≥ 18, лицензия MIT.
