import { describe, expect, test } from 'vitest'
import { formatBytes } from '../src/index.ts'

describe('formatBytes', () => {
  test.each([
    [0, '0 byte'],
    [1, '1 byte'],
    [999, '999 byte'],
    [1000, '1 kB'],
    [1536, '1.5 kB'],
    [999_949, '999.9 kB'],
    [999_950, '1 MB'],
    [-1536, '-1.5 kB'],
    [5e15, '5 PB'],
    [5e18, '5,000 PB'],
  ])('%d is %s', (bytes, text) => {
    expect(formatBytes(bytes, { locale: 'en' })).toBe(text)
  })

  test('uses the language you ask for', () => {
    expect(formatBytes(1536, { locale: 'hu' })).toBe('1,5 kB')
  })

  test('says so when it does not get a number', () => {
    expect(() => formatBytes(Number.NaN)).toThrow('formatBytes needs a number, and got NaN')
  })
})
