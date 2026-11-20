// Манифест бандла: после переименования пакета в `dsh-hooks-adapter` остался `name: hooks-adapter`
// в cordis.patch.yml — DSH импортировал несуществующий пакет, плагин не включался
// (ERR_MODULE_NOT_FOUND: Cannot find package 'hooks-adapter'). Здесь два поля проверяются вместе,
// потому что расходятся они молча: `id` — идентификатор плагина, `name` — имя пакета для import.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')

/** Первое поле `id:`/`name:` в файле патча, без кавычек. */
function field(name) {
  const match = patch.match(new RegExp(`^\\s*(?:-\\s+)?${name}:\\s*(.+)$`, 'm'))
  return match ? match[1].trim().replace(/^['"]|['"]$/g, '') : undefined
}

test('manifest: plugin id is stable and name matches package.json', () => {
  assert.equal(field('id'), 'hooks-adapter')
  assert.equal(field('name'), pkg.name, 'DSH imports this specifier — it must equal the package name')
})

test('manifest: exported plugin name matches the id', async () => {
  const mod = await import('../dsh/plugin.js')
  assert.equal(mod.name, 'hooks-adapter')
})
