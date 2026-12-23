const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte'] as const

export interface FormatBytesOptions {
  /** The language for the number and the unit, for example `hu`. Without it you get the language of the computer. */
  locale?: string
  /** The most digits after the decimal point. The default is 1. */
  digits?: number
}

/**
 * Writes a file size the way people read it.
 *
 * @example
 * formatBytes(1536, { locale: 'en' }) // => '1.5 kB'
 */
export function formatBytes(bytes: number, { locale, digits = 1 }: FormatBytesOptions = {}): string {
  if (!Number.isFinite(bytes)) throw new RangeError(`formatBytes needs a number, and got ${bytes}`)

  const factor = 10 ** digits
  let size = bytes
  let unit = 0
  // Round first, so 999,999 bytes are 1 MB and not 1,000 kB.
  while (Math.round(Math.abs(size) * factor) / factor >= 1000 && unit < UNITS.length - 1) {
    size /= 1000
    unit += 1
  }

  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: UNITS[unit],
    maximumFractionDigits: digits,
  }).format(size)
}
