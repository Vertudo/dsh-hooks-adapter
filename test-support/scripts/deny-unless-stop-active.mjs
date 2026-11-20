// Stop hook: denies the first stop of a turn, allows the continuation it caused.
// Proves that the host reports `stop_hook_active` on the repeated stop — without it the
// hook would deny forever and the turn would never end.
let raw = ''
for await (const chunk of process.stdin) raw += chunk

let payload = {}
try {
  payload = JSON.parse(raw || '{}')
} catch {
  payload = {}
}

if (payload.stop_hook_active === true) process.exit(0)

process.stderr.write('blocked by hook: stop_hook_active was not set')
process.exit(2)
