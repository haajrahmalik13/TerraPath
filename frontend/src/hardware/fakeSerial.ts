import type { SensorPort } from './serial'

// Fragmented, newline-delimited bytes take the same path as USB input.
export function fakeSerialPort(): SensorPort {
  let timer: ReturnType<typeof setInterval>
  const encoder = new TextEncoder()
  return {
    readable: new ReadableStream({
      start(controller) {
        let t = 0
        timer = setInterval(() => {
          const phase = t / 6000
          const line = JSON.stringify({
            t, tempC: 25 + 5 * Math.sin(phase), mm: Math.round(160 + 25 * Math.cos(phase)),
          }) + '\n'
          controller.enqueue(encoder.encode(line.slice(0, 9)))
          controller.enqueue(encoder.encode(line.slice(9)))
          t += 250
        }, 250)
      },
      cancel() { clearInterval(timer) },
    }),
    async open() {},
    async close() { clearInterval(timer) },
  }
}
