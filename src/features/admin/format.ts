const DATE_TIME = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export const formatDateTime = (iso: string): string => DATE_TIME.format(new Date(iso))

export const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`

export const pageCount = (total: number, pageSize: number): number =>
  Math.max(1, Math.ceil(total / pageSize))

/** Ganadores que saldrán: N = min(premios activos, elegibles). */
export const drawSize = (stats: { eligible: number; prizesActive: number }): number =>
  Math.min(stats.eligible, stats.prizesActive)

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
const pad = (n: number): string => String(n).padStart(2, '0')

/** Solo fechas `AAAA-MM-DD` ya pasadas (hora local); un texto libre no se puede juzgar. */
export const isPastDay = (value: string, now = new Date()): boolean =>
  ISO_DAY.test(value) &&
  value < `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
