import type { Reading } from '../data/scenario'

export interface SensorPort {
  readonly readable: ReadableStream<Uint8Array> | null
  open(options: { baudRate: number }): Promise<void>
  close(): Promise<void>
}

export async function requestSensorPort(): Promise<SensorPort> {
  const browser = navigator as Navigator & { serial?: { requestPort(): Promise<SensorPort> } }
  if (!browser.serial) throw new Error('Open this page in desktop Chrome on localhost to connect USB.')
  return browser.serial.requestPort()
}

export function isReading(value: unknown): value is Reading {
  if (typeof value !== 'object' || value === null) return false
  const row = value as Partial<Reading>
  return Number.isFinite(row.t) && Number(row.t) >= 0 &&
    (row.tempC === null || Number.isFinite(row.tempC)) &&
    (row.mm === null || Number.isFinite(row.mm))
}

export async function openSerial(port: SensorPort, receive: (row: Reading) => void, warn: (msg: string) => void) {
  await port.open({ baudRate: 115200 })
  let reader: ReadableStreamDefaultReader<Uint8Array>
  try {
    if (!port.readable) throw new Error('The serial port has no readable stream.')
    reader = port.readable.getReader()
  } catch (error) {
    await port.close()
    throw error
  }

  let stopping = false
  const done = (async () => {
    const decoder = new TextDecoder()
    let buffer = ''
    let discard = false
    try {
      while (!stopping) {
        const packet = await reader.read()
        if (packet.done || stopping) break
        const pieces = decoder.decode(packet.value, { stream: true }).split('\n')
        for (const [index, piece] of pieces.entries()) {
          if (!discard) buffer += piece
          if (buffer.length > 4096) {
            warn('Skipped an oversized serial line.')
            discard = true
            buffer = ''
          }
          if (index === pieces.length - 1) break
          if (!discard && buffer.trim()) {
            let record: unknown
            try { record = JSON.parse(buffer) } catch { /* Report invalid lines below. */ }
            if (isReading(record)) receive(record)
            else warn('Skipped an invalid serial line. Expecting t, tempC and mm.')
          }
          discard = false
          buffer = ''
        }
      }
      if (!stopping) warn('The serial stream ended. Check the USB cable and reconnect.')
    } catch (error) {
      if (!stopping) warn('Serial connection lost. ' + String(error))
    } finally {
      reader.releaseLock()
      try { await port.close() } catch (error) { warn('Port close failed. ' + String(error)) }
    }
  })()
  return {
    done,
    async stop() {
      if (!stopping) {
        stopping = true
        try { await reader.cancel() } catch { /* The device may already be unplugged. */ }
      }
      await done
    },
  }
}
