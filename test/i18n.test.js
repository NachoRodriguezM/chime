const fs = require('fs')
const path = require('path')
const assert = require('assert')
const root = path.join(__dirname, '..')
const catalog = language => JSON.parse(fs.readFileSync(path.join(root, 'i18n', language + '.json'), 'utf8'))
const en = catalog('en')
const es = catalog('es')
assert.deepStrictEqual(Object.keys(es).sort(), Object.keys(en).sort(), 'Spanish and English keys must match')
for (const [key, value] of Object.entries(en)) {
  assert.strictEqual(typeof value, 'string', key)
  assert.strictEqual(typeof es[key], 'string', key)
  const placeholders = text => (text.match(/%\d+/g) || []).sort()
  assert.deepStrictEqual(placeholders(es[key]), placeholders(value), `placeholder mismatch: ${key}`)
}
for (const file of ['Panel.qml', 'Service.qml']) {
  const source = fs.readFileSync(path.join(root, file), 'utf8')
  for (const match of source.matchAll(/strings\.t\("([^"]+)"\)/g)) {
    assert.ok(en[match[1]], `${file}: missing English key ${match[1]}`)
  }
}
console.log(`ok - ${Object.keys(en).length} translation keys checked`)
