[English](README.md) · [简体中文](README.zh.md)

# dsh-hooks-adapter

**Слой совместимости конфигураций хуков** для DeepSeek Harness (dsh): читает готовые файлы конфигурации хуков из распространённых agent-харнессов (объявления hooks в `.claude/settings.json`, `.codex/hooks.json`, секцию hooks в `opencode.json`), отображает их события жизненного цикла на точки расширения dsh и выполняет четыре типа обработчиков — **shell / webhook / oracle / proxy** — чтобы один и тот же конфиг хуков переиспользовался без изменений в разных харнессах.

- Нулевые зависимости рантайма (Node ≥ 18, чистый ESM + типы JSDoc)
- Конфиг только читается, без миграции: ваши объявления хуков остаются как есть
- Поддержаны все четыре типа обработчиков: запуск команд, HTTP-колбэки, оценка через LLM, делегирование субагенту
- Контроль таймаутов, политика деградации при сбое и понятная проверка конфига (подкоманда `validate`)
- Три режима интеграции: плагин dsh (Cordis `apply`), stdio-протокол JSON-lines (любой хост), разовый CLI

```
dsh-hooks-adapter/
├── package.json        # манифест бандла dsh (dsh.bundle + exports)
├── cordis.patch.yml    # слой составного пакета: вставляет плагин в дерево плагинов
├── locale/             # тексты карточки плагина (en, ru) для панели Plugins в DSH
├── icon.svg            # иконка карточки плагина
├── dsh/plugin.js       # точка входа dsh: плагин Cordis (name + apply(ctx, config))
├── lib/                # ядро рантайма (работает независимо от dsh)
│   ├── index.js        # точка входа CLI + экспорт программного API
│   ├── events.js       # каталог канонических событий + таблица отображения четырёх диалектов + семантика matcher
│   ├── discover.js     # обнаружение файлов конфига (глобальный/проектный/локальный)
│   ├── parse.js        # парсеры четырёх диалектов (все возвращают диагностику, не бросают исключения)
│   ├── config.js       # сборка рантайма: слияние, disableAllHooks, значения по умолчанию
│   ├── contract.js     # построение stdin-контракта + разбор ответа + свёртка решений
│   ├── execute.js      # исполнитель четырёх типов обработчиков + таймаут + очистка дерева процессов
│   ├── dispatch.js     # конвейер диспетчеризации: сопоставление matcher, упорядоченный запуск, блокирующие ограничения
│   └── serve.js        # stdio JSON-lines сервер
├── docs/               # форматы конфигов, отображение событий, контракт, интеграция, справочник CLI
├── examples/           # примеры конфигов четырёх диалектов + локальная mock-LLM
└── test/               # тесты node:test (116 штук)
```

## Что умеет

Объявите хуки в `.claude/settings.json` (неважно, для какого харнесса они написаны) — и в dsh они продолжат работать:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          { "type": "command", "command": "guard.sh", "timeout": 10 }
        ]
      }
    ],
    "Stop": [
      { "hooks": [ { "type": "command", "command": "notify-send done" } ] }
    ]
  }
}
```

Файлы конфигурации должны быть строгим JSON (без комментариев); полные примеры четырёх диалектов — в `examples/`.

- `PreToolUse` → точка перехвата перед выполнением инструмента: код выхода 2 или JSON `decision: "block"` **блокируют** вызов инструмента (либо превращают его в запрос подтверждения у человека)
- `PostToolUse` / `PostToolUseFailure` → после выполнения инструмента (взаимоисключающие триггеры): отклонение записи результата как обратной связи, добавление контекста
- `UserPromptSubmit` / `SessionStart` / `Stop` / `SubagentStart` / `SubagentStop` / `SessionEnd` → внедрение контекста, отклонение промптов, принудительное продолжение модели
- `Notification` / `PreCompact` → запускаются вручную или через stdio-протокол

Четыре типа обработчиков (поле `type` в конфиге следует соглашениям своего харнесса; внутри нормализуется):

| Тип в конфиге | Внутренний тип | Поведение | Таймаут по умолчанию |
| --- | --- | --- | --- |
| `command` | `shell` | запуск shell-процесса, JSON-контракт подаётся на stdin | 600s |
| `http` | `webhook` | POST с JSON по URL, тело ответа — решение | 600s |
| `prompt` | `oracle` | вызов LLM-эндпоинта для оценки, `{ok:false}` отклоняет | 30s |
| `agent` / `subagent` | `proxy` | делегирование субагенту (команда настраивается) | 60s |

## Быстрый старт

### Вариант первый: плагин dsh (рекомендуется)

```sh
# из каталога, где лежит этот чекаут плагина
dsh plugin --profile demo add ./dsh-hooks-adapter
dsh --profile demo
```

После загрузки плагин сам находит конфиги хуков в каталогах проекта и пользователя (см. ниже). Строку конфига в `cordis.patch.yml` профиля можно переопределить:

```yaml
- replace:
    - id: hooks-adapter
      config:
        configPath: /abs/path/to/hooks.json   # закрепить один файл (без обнаружения)
        discover: false
        llm: { baseUrl: "https://api.example.com/v1", model: "eval-small" }
        proxy: { command: "dsh run --quiet" }
```

Подробности интеграции: [docs/INTEGRATION.md](docs/INTEGRATION.md).

## Установка в DSH

Установка из npm или напрямую из репозитория GitHub:

```sh
dsh plugin --profile demo add dsh-hooks-adapter
# или, пока релиз в npm не вышел:
dsh plugin --profile demo add github:Vertudo/dsh-hooks-adapter
```

Пакет — это бандл dsh (`dsh.bundle.patch` → `cordis.patch.yml`); после добавления он вставляет себя в дерево плагинов и при следующем запуске dsh сам находит конфиги хуков. Удаление:

```sh
dsh plugin --profile demo remove hooks-adapter
```

### Вариант второй: stdio-протокол (любой хост)

```sh
echo '{"op":"ping"}' | node lib/index.js listen --config hooks.json
echo '{"op":"dispatch","event":"PreToolUse","payload":{"tool_name":"Bash","tool_input":{}}}' | node lib/index.js listen
```

Протокол: [docs/CONTRACT.md](docs/CONTRACT.md#stdio-协议).

### Вариант третий: разовый CLI

```sh
node lib/index.js validate            # проверить все находимые конфиги, код выхода 0/1
node lib/index.js run --event PreToolUse --payload payload.json
node lib/index.js dump                # напечатать итоговый объединённый конфиг
node lib/index.js list                # перечислить найденные файлы конфига
```

Справочник CLI: [docs/CLI.md](docs/CLI.md).

## Откуда берётся конфиг

Находятся автоматически и объединяются по порядку (поздние файлы дописывают группы для одноимённых событий; `disableAllHooks` берётся из самого конкретного файла):

| Порядок | Файл | Диалект |
| --- | --- | --- |
| 1 | `~/.claude/settings.json` | claude |
| 2 | `~/.codex/hooks.json` | codex |
| 3 | `~/.config/opencode/opencode.json` | opencode |
| 4 | `~/.config/hooks-adapter/hooks.json` | native |
| 5 | `<project>/.claude/settings.json` | claude |
| 6 | `<project>/.codex/hooks.json` | codex |
| 7 | `<project>/opencode.json` | opencode |
| 8 | `<project>/.dsh-hooks.json` | native |
| 9 | `<project>/.claude/settings.local.json` | claude |

- Переменные окружения `HOOKS_ADAPTER_CONFIG` (то же, что `--config`) и `HOOKS_ADAPTER_HOME` (то же, что `--home`)
- Отсутствующие файлы пропускаются молча; **если в существующем файле есть проблемы, это даёт только диагностику** — запуск не блокируется
- Формат файла конфига: [docs/CONFIG.md](docs/CONFIG.md)

## Отображение событий

Имена событий каждого харнесса отображаются на набор **канонических событий** (`session:start`, `tool:before`, ...), а те привязываются к точкам расширения dsh:

| Каноническое событие | диалект claude | диалект codex | диалект opencode | точка расширения dsh |
| --- | --- | --- | --- | --- |
| `session:start` | `SessionStart` | `SessionStart` | `session.created` | `agent/session-start` |
| `session:end` | `SessionEnd` | `SessionEnd` | `session.deleted` | `session/disposed` |
| `prompt:submit` | `UserPromptSubmit` | `UserPromptSubmit` | `chat.message` | `agent/pre-step` |
| `tool:before` | `PreToolUse` | `PreToolUse` | `tool.execute.before` | `tools/pre-execute` |
| `tool:after` | `PostToolUse` / `PostToolUseFailure` | `PostToolUse` | `tool.execute.after` | `tools/post-execute` |
| `turn:stop` | `Stop` | `Stop` | `session.idle` | `agent/turn-stopping` |
| `subagent:start` | `SubagentStart` | `SubagentStart` | `tool.execute.before.subagent` | `subagent/start` |
| `subagent:end` | `SubagentStop` | `SubagentStop` | `tool.execute.after.subagent` | `subagent/end` |
| `notice` | `Notification` | `Notification` | `notification` | вручную / stdio |
| `compact:before` | `PreCompact` | — | `experimental.session.compacting` | вручную / stdio |

Полная семантика (блокируемость, правила matcher, поля payload): [docs/EVENTS.md](docs/EVENTS.md).

## Контракт

- **JSON на stdin**: `session_id`, `transcript_path`, `cwd`, `hook_event_name`, `permission_mode` + поля события (`tool_name`/`tool_input`/`tool_use_id`/`tool_response`/`prompt`/`source` ...)
- **Коды выхода**: `0` = разрешить (если в stdout JSON, решение берётся из него); `2` = блокировать (stderr — причина); любой другой ненулевой = ошибка без блокировки
- **JSON в stdout**: `decision`, `continue`/`stopReason`, `systemMessage`, `hookSpecificOutput.permissionDecision` (`allow`/`deny`/`ask`), `additionalContext`, `updatedInput`; oracle отвечает `{ok: true|false, reason}`
- **Свёртка нескольких хуков**: `deny > ask > allow`; любой `continue:false` останавливает; контекст накапливается в порядке хуков
- Подробности и stdio-протокол: [docs/CONTRACT.md](docs/CONTRACT.md)

## Тестирование

```sh
node --test
```

(Режим обнаружения тестов по умолчанию прогоняет все 116 тестов; вспомогательные скрипты лежат в `test-support/` и не считаются тестами.)

## Лицензия

Распространяется по [лицензии MIT](LICENSE).
