import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_TZ, resolveTimeZone } from '../lib/timezone.js'

test('жарамды белдеу сол күйі қалады, шетіндегі бос орын кесіледі', () => {
  assert.equal(resolveTimeZone('Europe/London'), 'Europe/London')
  assert.equal(resolveTimeZone(' Asia/Tokyo\n'), 'Asia/Tokyo')
})

test('бос не жарамсыз APP_TZ әдепкі белдеуге түседі', (t) => {
  t.mock.method(console, 'warn', () => {})
  for (const value of [undefined, '', '  ', '"Asia/Almaty"', 'Asia/Nowhere']) {
    assert.equal(resolveTimeZone(value), DEFAULT_TZ)
  }
})
