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
const localeRegistry = JSON.parse(fs.readFileSync(path.join(process.env.OMARCHY_PATH || '/usr/share/omarchy', 'default', 'i18n', 'locales.json'), 'utf8'))
for (const locale of Object.keys(localeRegistry)) {
  const base = locale.split('-')[0]
  assert.ok(locale === 'en' || languages.includes(locale) || languages.includes(base), `missing catalog or base-language fallback: ${locale}`)
}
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
      const actual = placeholders(text)
      const expected = placeholders(english[form] || english.other)
      // In plural entries %1 is the count. Some languages use the singular
      // form for counts such as 21, so they may include it even if English
      // omits it for "one"; no other placeholder may be added or lost.
      if (typeof value !== 'string') {
        const withoutCount = items => items.filter(item => item !== '%1')
        assert.deepStrictEqual(withoutCount(actual), withoutCount(expected), `${language}: placeholder mismatch: ${key}.${form}`)
        if (!expected.includes('%1')) assert.ok(actual.filter(item => item === '%1').length <= 1, `${language}: repeated count: ${key}.${form}`)
        else assert.ok(actual.includes('%1'), `${language}: missing count: ${key}.${form}`)
      } else {
        assert.deepStrictEqual(actual, expected, `${language}: placeholder mismatch: ${key}.${form}`)
      }
    }
  }
}
// Any plural category can represent multiple counts. Notifications must
// show the count whenever it exceeds one, even when that category is "one".
for (const language of languages) {
  const translated = catalog(language)
  for (const key of ['notification.missed_timer', 'notification.missed_alarm']) {
    for (let count = 2; count <= 200; count++) {
      assert.ok(pluralRules.pick(translated[key], language, count).includes('%1'), `${language}: ${key} omits the count for ${count}`)
    }
  }
}
for (const file of ['Panel.qml', 'Service.qml']) {
  const source = fs.readFileSync(path.join(root, file), 'utf8')
  for (const match of source.matchAll(/strings\.t(?:n)?\("([^"]+)"/g)) {
    assert.ok(en[match[1]], `${file}: missing English key ${match[1]}`)
  }
}
console.log(`ok - ${Object.keys(en).length} translation keys and ${Object.keys(localeRegistry).length} locales checked`)
