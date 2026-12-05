import type { Reading } from '../data/scenario'
import { isReading } from './serial'

export type LogEntry = { elapsedMs: number; row: Reading }
export const logKey = 'climapath.usb-log.v1'

export function loadLog(): LogEntry[] {
  const raw = localStorage.getItem(logKey)
  if (!raw) return []
  const rows: unknown = JSON.parse(raw)
  if (!Array.isArray(rows) || !rows.every((entry, index) =>
    entry && isReading(entry.row) && Number.isFinite(entry.elapsedMs) &&
    entry.elapsedMs >= (index ? rows[index - 1].elapsedMs : 0))) {
    throw new Error('Invalid saved USB log.')
  }
  return rows
}

export function replayLog(entries: readonly LogEntry[], receive: (row: Reading) => void, finish: () => void) {
  const start = performance.now()
  let index = 0
  let timer: ReturnType<typeof setTimeout>
  function next() {
    while (index < entries.length && entries[index].elapsedMs <= performance.now() - start) {
      receive(entries[index++].row)
    }
    if (index === entries.length) finish()
    else timer = setTimeout(next, entries[index].elapsedMs - (performance.now() - start))
  }
  timer = setTimeout(next, 0)
  return () => clearTimeout(timer)
}
