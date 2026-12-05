export type Reading = { t: number; tempC: number | null; mm: number | null }
export type Source = 'live' | 'recorded' | 'simulated'

export type Edge = {
  id: string
  a: string
  b: string
  lengthM: number
  tempC: number
  depthMm: number
  heatSource: Source
  floodSource: Source
}

export type Trip = { from: string; to: string; tripsPerDay: number }
export type Project = {
  id: string
  edgeId: string
  cost: number
  coolingC: number
  depthReductionMm: number
}

// Illustrative model assumptions from the build manual, pages 7–8.
export const model = {
  closureDepthMm: 50,
  heatThresholdC: 30,
  heatPenaltyPerC: 0.15,
  availabilityFactor: 1.5,
} as const

export const destinations = { A: 'Homes', T: 'Transit', S: 'School' } as const

function street(a: string, b: string, lengthM: number, tempC = 25, depthMm = 0): Edge {
  return {
    id: `${a}-${b}`, a, b, lengthM, tempC, depthMm,
    heatSource: 'simulated', floodSource: 'simulated',
  }
}

export const edges: readonly Edge[] = [
  street('A', 'B', 100, 38),
  street('B', 'T', 100, 25, 80),
  street('A', 'C', 160),
  street('C', 'T', 160),
  street('B', 'S', 60),
  street('C', 'S', 200),
]

export const trips: readonly Trip[] = [
  { from: 'A', to: 'T', tripsPerDay: 240 },
  { from: 'A', to: 'S', tripsPerDay: 120 },
]

export const projects: readonly Project[] = [
  { id: 'Shade', edgeId: 'A-B', cost: 15_000, coolingC: 6, depthReductionMm: 0 },
  { id: 'Drain', edgeId: 'B-T', cost: 20_000, coolingC: 0, depthReductionMm: 60 },
]
