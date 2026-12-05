import type { Reading, Source } from '../data/scenario'

export type ChannelName = 'tempC' | 'mm'
export const staleMs = 3000
export const baselineMs = 30_000
export type FloodProxyStatus = 'Ready' | 'Calibrate reference' | 'Possible obstruction' | 'Unstable reading' | 'Flood threshold reached'
export type Channel = ReturnType<typeof newChannel>

export function newChannel(source: Source, started: number) {
  return {
    source, started,
    validAt: null as number | null,
    samples: [] as number[],
    history: [] as { seconds: number; value: number | null }[],
    calibration: null as { start: number; samples: number[] } | null,
    captureInterrupted: false,
    reference: null as number | null,
    floodClosed: false,
  }
}

export function median(samples: readonly number[]) {
  const sorted = [...samples].sort((a, b) => a - b)
  if (!sorted.length) return null
  const middle = Math.floor(sorted.length / 2)
  return (sorted[middle] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2
}

function mean(samples: number[]) {
  return samples.length ? samples.reduce((sum, n) => sum + n, 0) / samples.length : null
}

export function stale(channel: Channel, now: number) {
  return now - (channel.validAt ?? channel.started) >= staleMs
}

function sample(channel: Channel, name: ChannelName, value: number | null, now: number): Channel {
  const samples = value === null ? channel.samples : [...channel.samples.slice(-4), value]
  const filtered = value === null ? null : name === 'tempC' ? mean(samples) : median(samples)
  const point = { seconds: (now - channel.started) / 1000, value: filtered }
  let { calibration, reference } = channel
  if (calibration && value !== null) {
    const collected = [...calibration.samples, value]
    if (name === 'mm' && collected.length === 20) {
      reference = median(collected)
      calibration = null
    } else {
      calibration = { ...calibration, samples: collected }
    }
  }
  return { ...channel, samples, history: [...channel.history.slice(-199), point],
    validAt: value === null ? channel.validAt : now, reference, calibration }
}

export function targetRise(reference: number | null, filteredMm: number | null) {
  return reference === null || filteredMm === null ? null : Math.max(0, reference - filteredMm)
}

export function validateFloodProxy(reference: number | null, distances: readonly number[], thresholdMm = 50, options: { minSamples?: number; rangeMm?: [number, number]; hysteresisMm?: number; previouslyClosed?: boolean } = {}) {
  const minSamples = options.minSamples ?? 3, [minimum, maximum] = options.rangeMm ?? [20, 2000], hysteresis = options.hysteresisMm ?? 5
  const valid = distances.filter(value => Number.isFinite(value) && value >= minimum && value <= maximum).slice(-5)
  if (reference === null) return { status: 'Calibrate reference' as const, riseMm: null, closed: false, stable: false }
  if (valid.length < minSamples) return { status: 'Unstable reading' as const, riseMm: null, closed: false, stable: false }
  const rises = valid.map(value => Math.max(0, reference - value)), riseMm = median(rises)!
  const spread = Math.max(...rises) - Math.min(...rises), stable = spread <= 8
  if (!stable) return { status: 'Possible obstruction' as const, riseMm, closed: false, stable }
  const closed = options.previouslyClosed ? riseMm >= thresholdMm - hysteresis : riseMm >= thresholdMm
  return { status: closed ? 'Flood threshold reached' as const : riseMm >= thresholdMm - hysteresis ? 'Ready' as const : 'Ready' as const, riseMm, closed, stable }
}

export function newLab(source: Source, now: number) {
  return {
    source, tempC: newChannel(source, now), mm: newChannel(source, now),
    sliders: { tempC: 25, mm: 160 }, overrides: { tempC: false, mm: false },
  }
}
export type Lab = ReturnType<typeof newLab>
type Action =
  | { type: 'start'; source: Source; now: number }
  | { type: 'row'; row: Reading; now: number }
  | { type: 'tick'; now: number }
  | { type: 'override'; name: ChannelName; enabled: boolean; now: number }
  | { type: 'slider'; name: ChannelName; value: number }
  | { type: 'calibrate'; name: ChannelName; now: number }
  | { type: 'end' }

export function updateLab(state: Lab, action: Action): Lab {
  switch (action.type) {
    case 'start': return newLab(action.source, action.now)
    case 'override': return { ...state,
      overrides: { ...state.overrides, [action.name]: action.enabled },
      [action.name]: newChannel(action.enabled ? 'simulated' : state.source, action.now),
    }
    case 'slider': return { ...state, sliders: { ...state.sliders, [action.name]: action.value } }
    case 'calibrate': return { ...state, [action.name]: {
      ...state[action.name], reference: null, floodClosed: false, captureInterrupted: false, calibration: { start: action.now, samples: [] },
    } }
    case 'end': return { ...state,
      tempC: { ...state.tempC, calibration: null }, mm: { ...state.mm, calibration: null },
    }
    case 'row':
    case 'tick': {
      const next = { ...state }
      for (const name of ['tempC', 'mm'] as const) {
        const calibration = next[name].calibration
        if (calibration && stale(next[name], action.now)) {
          next[name] = { ...next[name], calibration: null, captureInterrupted: true }
        } else if (name === 'tempC' && calibration && action.now - calibration.start >= baselineMs) {
          next[name] = { ...next[name], reference: mean(calibration.samples), calibration: null }
        }
        if (action.type === 'tick' && state.overrides[name]) {
          next[name] = sample(next[name], name, state.sliders[name], action.now)
        }
        if (action.type === 'row' && !state.overrides[name]) {
          next[name] = sample(next[name], name, action.row[name], action.now)
        }
        if (name === 'mm' && next[name].reference !== null) {
          const validation = validateFloodProxy(next[name].reference, next[name].samples, 50, { previouslyClosed: state[name].floodClosed })
          if (validation.stable) next[name] = { ...next[name], floodClosed: validation.closed }
        }
      }
      return next
    }
  }
}
