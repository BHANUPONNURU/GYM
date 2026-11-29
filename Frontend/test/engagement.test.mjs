import test from 'node:test'
import assert from 'node:assert/strict'
import { classifyEngagement, getExpiryStatus } from '../src/features/engagement/analytics.js'
import { addMonths, toLocalISO } from '../src/utils/date.js'

test('classifies engagement without fabricating a visit date', () => {
  assert.equal(classifyEngagement(null, 0), 'No Attendance History')
  assert.equal(classifyEngagement(7, 10), 'Inactive')
  assert.equal(classifyEngagement(2, 2), 'Low Engagement')
  assert.equal(classifyEngagement(2, 3), 'Active')
})

test('classifies membership expiry windows', () => {
  assert.equal(getExpiryStatus(-1), 'Expired')
  assert.equal(getExpiryStatus(7), 'Expiring in 7 days')
  assert.equal(getExpiryStatus(15), 'Expiring in 15 days')
  assert.equal(getExpiryStatus(16), 'Active')
})

test('date utilities preserve local calendar dates', () => {
  assert.equal(toLocalISO(new Date(2026, 0, 5)), '2026-01-05')
  assert.equal(addMonths('2026-01-05', 3), '2026-04-05')
})
