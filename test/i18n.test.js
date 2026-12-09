const fs = require('fs')
const path = require('path')
const assert = require('assert')
const root = path.join(__dirname, '..')
const catalog = language => JSON.parse(fs.readFileSync(path.join(root, 'i18n', language + '.json'), 'utf8'))
const en = catalog('en')
const pluralRules = require(path.join(process.env.OMARCHY_PATH || '/usr/share/omarchy', 'shell', 'Commons', 'Plural.js'))
const languages = fs.readdirSync(path.join(root, 'i18n'))
  .filter(file => file.endsWith('.json') && file !== 'en.json')
  .map(file => file.slice(0, -5))
for (const language of languages) {
  const translated = catalog(language)
  assert.deepStrictEqual(Object.keys(translated).sort(), Object.keys(en).sort(), `${language}: catalog keys must match English`)
  for (const [key, value] of Object.entries(en)) {
    const forms = item => typeof item === 'string' ? {other: item} : item
    const english = forms(value)
    const local = forms(translated[key])
    assert.ok(english.other && local.other, `${language}: missing other form: ${key}`)
    if (typeof value !== 'string') {
      for (const category of pluralRules.categories(language)) {
        assert.ok(local[category], `${language}: missing ${category} plural form: ${key}`)
      }
    }
    const placeholders = text => (text.match(/%\d+/g) || []).sort()
    for (const [form, text] of Object.entries(local)) {
      assert.deepStrictEqual(placeholders(text), placeholders(english[form] || english.other), `${language}: placeholder mismatch: ${key}.${form}`)
    }
  }
}
for (const file of ['Panel.qml', 'Service.qml']) {
  const source = fs.readFileSync(path.join(root, file), 'utf8')
  for (const match of source.matchAll(/strings\.t(?:n)?\("([^"]+)"/g)) {
    assert.ok(en[match[1]], `${file}: missing English key ${match[1]}`)
  }
}
console.log(`ok - ${Object.keys(en).length} translation keys checked`)
