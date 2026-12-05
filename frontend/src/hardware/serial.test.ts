import { describe, expect, it, vi } from 'vitest'
import { isReading, openSerial } from './serial'

describe('serial transport', () => {
  it('accepts finite numbers, zero and null, and rejects incomplete or nonfinite packets', () => {
    expect(isReading({ t: 0, mm: null, tempC: 0 })).toBe(true)
    for (const invalid of [null, {}, { t: 1, mm: 10 }, { t: null, mm: 0, tempC: 0 },
      { t: -1, mm: null, tempC: null }, { t: 0, mm: Infinity, tempC: 0 }, { t: 0, mm: 1, tempC: '20' }]) {
      expect(isReading(invalid)).toBe(false)
    }
  })

  it('handles fragmented UTF-8, multiple rows, bad input and reconnect on the same port', async () => {
    const receive = vi.fn(), warn = vi.fn(), cancel = vi.fn()
    let stream!: ReadableStream<Uint8Array>
    let writer!: ReadableStreamDefaultController<Uint8Array>
    const port = {
      get readable() { return stream },
      open: vi.fn(async () => {
        stream = new ReadableStream({ start(controller) { writer = controller }, cancel })
      }),
      close: vi.fn(async () => { expect(stream.locked).toBe(false) }),
    }
    const first = await openSerial(port, receive, warn)
    const good = { t: 0, mm: 0, tempC: null, note: '°' }
    const bytes = new TextEncoder().encode('bad\n' + 'x'.repeat(4097) + '\n' + JSON.stringify(good) + '\r\n' + JSON.stringify(good) + '\n')
    const split = bytes.indexOf(0xc2) + 1
    writer.enqueue(bytes.slice(0, split))
    writer.enqueue(bytes.slice(split))
    await vi.waitFor(() => expect(receive).toHaveBeenCalledTimes(2))
    expect(receive).toHaveBeenCalledWith(good)
    expect(warn).toHaveBeenCalledTimes(2)
    await first.stop()
    expect(cancel).toHaveBeenCalledOnce()
    const second = await openSerial(port, receive, warn)
    expect(port.open).toHaveBeenCalledWith({ baudRate: 115200 })
    writer.error(new Error('device unplugged'))
    await second.done
    expect(warn).toHaveBeenLastCalledWith(expect.stringContaining('connection lost'))
    expect(port.close).toHaveBeenCalledTimes(2)
  })
})
