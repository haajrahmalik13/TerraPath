import { edges, model, type Edge, type Source } from '../data/scenario'
import { shortestPath } from './routing'
import { stale, targetRise, validateFloodProxy, type ChannelName, type Lab } from './sensing'

export type Signal = {
  value: number | null
  source: Source
  status: 'Ready' | 'Disconnected' | 'STALE' | 'Awaiting reading' | 'Calibrate reference' | 'Possible obstruction' | 'Unstable reading' | 'Flood threshold reached'
  closed?: boolean
}
export type Street = Omit<Edge, 'tempC' | 'depthMm'> & {
  tempC: number | null
  depthMm: number | null
  heatStatus: Signal['status']
  floodStatus: Signal['status']
  floodClosed?: boolean
}
export type Assignments = Record<ChannelName, string>
export type Overrides = Record<string, { tempC: number; depthMm: number }>

export function channelSignal(lab: Lab, name: ChannelName, running: boolean, now: number): Signal {
  const channel = lab[name]
  const source = channel.source
  if (!running && !lab.overrides[name]) return { value: null, source, status: 'Disconnected' }
  if (stale(channel, now)) return { value: null, source, status: 'STALE' }
  const sample = channel.history.at(-1)?.value ?? null
  if (name === 'mm') {
    if (sample === null) return { value: null, source, status: 'Awaiting reading' }
    const validation = validateFloodProxy(channel.reference, channel.samples, 50, { previouslyClosed: channel.floodClosed })
    const signal: Signal = { value: targetRise(channel.reference, sample), source, status: validation.status }
    return channel.floodClosed ? { ...signal, closed: true } : signal
  }
  if (sample === null) return { value: null, source, status: 'Awaiting reading' }
  return { value: sample, source, status: 'Ready' }
}

export function districtStreets(
  overrides: Overrides,
  assignments: Assignments,
  heat: Signal,
  flood: Signal,
  baseEdges: readonly Edge[] = edges,
): Street[] {
  return baseEdges.map((edge) => {
    const inputs = overrides[edge.id] ?? edge
    const h = assignments.tempC === edge.id ? heat : null
    const f = assignments.mm === edge.id ? flood : null
    return {
      ...edge,
      tempC: h ? h.value : inputs.tempC,
      depthMm: f ? f.value : inputs.depthMm,
      heatSource: h?.source ?? 'simulated',
      floodSource: f?.source ?? 'simulated',
      heatStatus: h?.status ?? 'Ready',
      floodStatus: f?.status ?? 'Ready',
      floodClosed: f?.closed ?? (f ? f.value !== null && f.value >= model.closureDepthMm : inputs.depthMm >= model.closureDepthMm),
    }
  })
}

export function closed(street: Street) {
  return street.floodClosed ?? (street.depthMm !== null && street.depthMm >= model.closureDepthMm)
}
export function unknown(street: Street) {
  return street.tempC === null || street.depthMm === null
}

export function districtRoutes(streets: Street[], destination: string) {
  const known = streets.filter((s): s is Street & Edge => s.tempC !== null && s.depthMm !== null)
  const reference = shortestPath(edges, 'A', destination, 'reference')!
  const adjusted = shortestPath(known, 'A', destination)
  const distanceM =
    adjusted && adjusted.edgeIds.reduce((sum, id) => sum + streets.find((s) => s.id === id)!.lengthM, 0)
  const referenceStreets = streets.filter((s) => reference.edgeIds.includes(s.id))
  const issues = referenceStreets.flatMap((s) => {
    if (closed(s)) return [`${s.id} closed at ${s.depthMm!.toFixed(0)} mm`]
    if (unknown(s)) return [`${s.id} has unavailable data`]
    if (s.tempC! > model.heatThresholdC) return [`${s.id} is heat-exposed at ${s.tempC!.toFixed(1)} °C`]
    return []
  })
  const changed = adjusted !== null && reference.edgeIds.join() !== adjusted.edgeIds.join()
  const reason = !adjusted
    ? 'No route through streets with known, open conditions.'
    : changed
      ? 'Rerouted'
      : 'Unrestricted path retained'
  const explanation =
    reason + (issues.length ? '. ' + issues.join(' · ') + '.' : changed || adjusted ? '.' : '')
  return {
    adjusted,
    reference,
    distanceM,
    changed,
    explanation,
    blocked: streets.filter(closed).length,
    unknownCount: streets.filter((s) => unknown(s) && !closed(s)).length,
  }
}
