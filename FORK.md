# dsh-hooks-adapter (локальный форк `hooks-adapter`)

Форк пакета `hooks-adapter` 0.1.0: вендорен 18.11.2026 в репозиторий `agents`,
19.11.2026 переехал в `dsh/core`, затем выделен в отдельный репозиторий
`dsh-hooks-adapter` — чтобы правки не терялись при переустановке плагина и были
в общем git.

- Апстрим: https://github.com/JohnXu22786/hooks-adapter
- Коммит, с которого снят каталог: `bc9886481651f12a8fc79cd74061d8d505552060` (2026-09-30)
- Репозиторий: https://git.effectivetrade.ru/dsh/dsh-hooks-adapter, локальный чекаут
  `C:\CloudFactory\repo\dsh\dsh-hooks-adapter`.
- Пакет переименован в `dsh-hooks-adapter` — имя репозитория и `name` в `package.json`
  совпадают. Идентификатор плагина в DSH остался `hooks-adapter`: на него завязаны
  `export const name` в `dsh/plugin.js`, `cordis.patch.yml` и источник внедряемого
  контекста `plugin:hooks-adapter` (см. правку 1 ниже), а исторические записи сессий
  выводятся в это же имя. Команда CLI тоже осталась `hooks-adapter` (`bin` в
  `package.json`), как и в документации.
- Профиль DSH `desktop` подключает этот каталог ссылкой
  (`link:C:/CloudFactory/repo/dsh/dsh-hooks-adapter` в `package.json` профиля), а не
  с GitHub.

## Что изменено против апстрима

Все правки сделаны вендорно: `lib/` и `dsh/` в этом пакете и есть исходники (сборки нет), поэтому менялись они напрямую, вместе с тестами и документацией.

### 1. Источник внедряемого контекста: `dsh/plugin.js`

Было `{ kind: 'plugin', plugin: 'hooks-adapter' }` — отозванная в формате сессии v4 форма. Стало `{ kind: `plugin:${name}` }` → `plugin:hooks-adapter`.

Причина: v4 отказывает в записи сообщения с catch-all `plugin` (`format v4 message requires a producer-owned source kind`). Плагин вставляет контекст хука как пользовательское сообщение, поэтому отказ убивает ход **до** обращения к модели: в панели запроса видно 76 мс и 0 вызовов инструментов, в логе сессии — последнее событие `hook/invoked` и тишина. Воспроизводится только на тех промптах, где хук реально вернул контекст (у нас — хуки памяти `~/.claude/settings.json`, ответ на идентификатор вроде `EFF-25480`).

`plugin:<имя>` — то же написание, что выводит миграция v3→v4 из исторической записи `{ kind: 'plugin', plugin: 'hooks-adapter' }`, поэтому старые и новые записи дают одну личность производителя.

Тест: `test/plugin.test.js` → «UserPromptSubmit denial rejects the step…» (ожидание обновлено на `plugin:hooks-adapter`).

### 2. Сырой JSON больше не дублируется в контекст: `lib/contract.js`

`decodeOutcome` помечает исход, у которого stdout разобран как структурированный JSON-ответ хука (`stdoutStructured`), а `foldOutcomes` не добавляет такой stdout вторым блоком контекста при `contextFromStdout`.

Было: хук печатает `{"hookSpecificOutput": {"additionalContext": "…"}}`, и модель получала два блока — сам текст и его JSON-обёртку. Стало: один блок. Плоский текст и битый JSON по-прежнему попадают в контекст как раньше.

Тесты: `test/contract.test.js` → «structured JSON stdout is not repeated as raw context», «malformed JSON on a clean exit stays plain-text context».

### 3. Документация: `docs/CONTRACT.md`

Уточнены три места (таблица кодов выхода, разбор stdout JSON, правило слияния контекстов) — что разобранный JSON не учитывается повторно.

### 4. `stop_hook_active` на повторе остановки: `dsh/plugin.js`

Хук `Stop` получал `stop_hook_active: false` всегда — плагин собирал нагрузку с жёстким `false`. У Claude Code этот флаг говорит хуку, что ход уже продолжается после его собственного отказа; без него хук, который отказывает на `Stop`, зацикливает ход.

Стало: плагин запоминает ход, на котором отказ привёл к `agent.steer`, и на следующей остановке **того же хода** передаёт `stop_hook_active: true`. Новый ход — новый ключ, флаг сбрасывается сам, и хук может отказать снова. Повод: `mem.py hook-stop` из памяти агента отказывает, пока не выполнен анонс правки скилла; на повторной остановке ему нужно увидеть флаг, иначе он либо зациклит, либо (как было) не увидит и будет полагаться только на свой маркер.

Тест: `test/plugin.test.js` → «stop_hook_active is reported on the repeated stop of the same turn», скрипт `test-support/scripts/deny-unless-stop-active.mjs`.

### 5. Имя пакета в манифесте бандла: `cordis.patch.yml`

В строке `insert` осталось `name: hooks-adapter` от апстрима. После переименования пакета в `dsh-hooks-adapter` DSH импортировал несуществующий модуль и плагин не включался: `dsh: warning: 1 entry did not activate hooks-adapter (hooks-adapter): failed to import: Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'hooks-adapter' imported from C:\Users\dever\.dsh\profiles\desktop\`.

Разделены два поля: `id` — идентификатор плагина в DSH, он остаётся `hooks-adapter` (на него завязан источник внедряемого контекста `plugin:hooks-adapter`); `name` — имя пакета для `import`, оно обязано совпадать с `package.json`, теперь `dsh-hooks-adapter`. То же у соседних бандлов в профиле: `id: budget` / `name: dsh-budget`, `id: browser` / `name: dsh-browser`.

Тест: `test/manifest.test.js` — сверяет `name` с `package.json`, `id` с `export const name` из `dsh/plugin.js`. Расхождение ловится до установки, а не сообщением «плагин не включился».

## Проверка

```bash
node --test test/*.test.js
```

116 тестов, все проходят. Дополнительно правка источника проверена кодеком DSH: `releasedV4SessionFormatCodec.encodeEvent` отвергает старую форму с тем самым текстом ошибки и принимает новую.

## Синхронизация с апстримом

```bash
git clone --depth 1 https://github.com/JohnXu22786/hooks-adapter /tmp/hooks-adapter-upstream
diff -r /tmp/hooks-adapter-upstream . --exclude=.git
```

Чужие изменения переносятся вручную. После каждого обновления проверять, что правки 1, 2, 4 и 5 на месте: в апстриме на 18.11.2026 ни одна не исправлена. Полезно отправить их в апстрим отдельным PR — тогда синхронизация перестанет их терять.
