import { useEffect, useReducer, useRef, useState } from 'react'
import { newLab, updateLab } from '../algorithms/sensing'
import type { Reading } from '../data/scenario'
import { openSerial, requestSensorPort } from './serial'
import { loadLog, logKey, replayLog, type LogEntry } from './recording'

type Mode = 'offline' | 'connecting' | 'usb' | 'generator' | 'replay' | 'closing'

export function useLiveLab() {
  const [lab, dispatch] = useReducer(updateLab, undefined, () => newLab('live', performance.now()))
  const [mode, setMode] = useState<Mode>('offline')
  const [now, setNow] = useState(() => performance.now())
  const [saved, setSaved] = useState(() => {
    try { return { rows: loadLog(), message: '' } }
    catch { return { rows: [] as LogEntry[], message: 'Could not read the saved USB log.' } }
  })
  const [warning, setWarning] = useState('')
  const [recording, setRecording] = useState(false)
  const capture = useRef<{ start: number; rows: LogEntry[] } | null>(null)
  const serial = useRef<Awaited<ReturnType<typeof openSerial>> | null>(null)
  const replay = useRef<(() => void) | null>(null)
  const session = useRef(Symbol())

  useEffect(() => {
    const timer = setInterval(() => {
      const time = performance.now()
      setNow(time)
      dispatch({ type: 'tick', now: time })
    }, 250)
    return () => {
      clearInterval(timer)
      session.current = Symbol()
      void serial.current?.stop()
      replay.current?.()
    }
  }, [])

  function finishRecording() {
    const active = capture.current
    capture.current = null
    setRecording(false)
    if (!active) return
    if (!active.rows.length) {
      setWarning('No valid USB packets arrived during this recording.')
      return
    }
    let message = ''
    try { localStorage.setItem(logKey, JSON.stringify(active.rows)) }
    catch { message = 'Browser storage is full or unavailable. This recording can be replayed in this session.' }
    setSaved({ rows: active.rows, message })
  }

  function toggleRecording() {
    if (capture.current) finishRecording()
    else if (mode === 'usb') {
      capture.current = { start: performance.now(), rows: [] }
      setRecording(true)
    }
  }

  async function connect(generator = false) {
    if (mode !== 'offline') return
    const id = Symbol()
    session.current = id
    setWarning('')
    setMode('connecting')
    try {
      const port = generator && import.meta.env.DEV
        ? (await import('./fakeSerial')).fakeSerialPort() : await requestSensorPort()
      if (id !== session.current) return
      dispatch({ type: 'start', source: generator ? 'simulated' : 'live', now: performance.now() })
      const connection = await openSerial(port, row => {
        if (id !== session.current) return
        const time = performance.now()
        dispatch({ type: 'row', row, now: time })
        if (!generator && capture.current) {
          capture.current.rows.push({ elapsedMs: time - capture.current.start, row })
        }
      }, message => { if (id === session.current) setWarning(message) })
      if (id !== session.current) { await connection.stop(); return }
      serial.current = connection
      setMode(generator ? 'generator' : 'usb')
      await connection.done
      if (id === session.current) {
        serial.current = null
        finishRecording()
      }
    } catch (error) {
      if (id === session.current) {
        setWarning(error instanceof DOMException && error.name === 'NotFoundError'
          ? 'Port selection canceled.' : 'USB connection failed. Close Serial Monitor and retry. ' + String(error))
      }
    } finally {
      if (id === session.current) {
        dispatch({ type: 'end' })
        setMode('offline')
      }
    }
  }

  function startReplay() {
    if (mode !== 'offline' || !saved.rows.length) return
    setWarning('')
    dispatch({ type: 'start', source: 'recorded', now: performance.now() })
    setMode('replay')
    replay.current = replayLog(saved.rows, (row: Reading) => {
      dispatch({ type: 'row', row, now: performance.now() })
    }, () => {
      replay.current = null
      dispatch({ type: 'end' })
      setMode('offline')
    })
  }

  function exportLog() {
    if (!saved.rows.length) return
    const blob = new Blob([JSON.stringify(saved.rows, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'terrapath-sensor-log.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function stop() {
    if (replay.current) {
      replay.current()
      replay.current = null
      dispatch({ type: 'end' })
      setMode('offline')
    } else if (serial.current) {
      setMode('closing')
      await serial.current.stop()
    }
  }

  return { lab, dispatch, mode, now, warning, saved, recording, connect, stop, startReplay, exportLog, toggleRecording }
}
