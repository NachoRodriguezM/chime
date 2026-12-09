const fs = require('fs')
const path = require('path')
const assert = require('assert')
const root = path.join(__dirname, '..')
const catalog = language => JSON.parse(fs.readFileSync(path.join(root, 'i18n', language + '.json'), 'utf8'))
const en = catalog('en')
const es = catalog('es')
assert.deepStrictEqual(Object.keys(es).sort(), Object.keys(en).sort(), 'Spanish and English keys must match')
for (const [key, value] of Object.entries(en)) {
  const forms = item => typeof item === 'string' ? {other: item} : item
  const english = forms(value)
  const spanish = forms(es[key])
  assert.ok(english.other && spanish.other, `missing other form: ${key}`)
  const placeholders = text => (text.match(/%\d+/g) || []).sort()
  for (const [form, text] of Object.entries(spanish)) {
    assert.deepStrictEqual(placeholders(text), placeholders(english[form] || english.other), `placeholder mismatch: ${key}.${form}`)
  }
}
for (const file of ['Panel.qml', 'Service.qml']) {
  const source = fs.readFileSync(path.join(root, file), 'utf8')
  for (const match of source.matchAll(/strings\.t(?:n)?\("([^"]+)"/g)) {
    assert.ok(en[match[1]], `${file}: missing English key ${match[1]}`)
  }
}
console.log(`ok - ${Object.keys(en).length} translation keys checked`)
