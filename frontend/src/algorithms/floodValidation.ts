import { median } from './sensing'

export type FloodValidationPhase = 'Uncalibrated' | 'Monitoring' | 'Transient obstruction' | 'Sustained level candidate' | 'Validated demonstration input' | 'Stale or unavailable'
export type FloodValidationState = { phase: FloodValidationPhase; referenceMm: number | null; recentDistances: number[]; filteredDistanceMm: number | null; targetRiseMm: number | null; closed: boolean; candidateSince: number | null; lastValidAt: number | null }
export type FloodValidationConfig = { persistenceMs: number; staleMs: number; closureMm: number; reopenMm: number; minDistanceMm: number; maxDistanceMm: number; stabilityMm: number }
export const defaultFloodValidationConfig: FloodValidationConfig = { persistenceMs: 5000, staleMs: 3000, closureMm: 50, reopenMm: 40, minDistanceMm: 20, maxDistanceMm: 2000, stabilityMm: 8 }
export const newFloodValidationState = (referenceMm: number | null = null): FloodValidationState => ({ phase: referenceMm === null ? 'Uncalibrated' : 'Monitoring', referenceMm, recentDistances: [], filteredDistanceMm: null, targetRiseMm: null, closed: false, candidateSince: null, lastValidAt: null })

export function advanceFloodValidation(state: FloodValidationState, sample: { at: number; distanceMm: number | null }, config = defaultFloodValidationConfig): FloodValidationState {
  if (state.referenceMm === null) return { ...state, phase: 'Uncalibrated', candidateSince: null, closed: false }
  if (sample.distanceMm === null || !Number.isFinite(sample.distanceMm) || sample.distanceMm < config.minDistanceMm || sample.distanceMm > config.maxDistanceMm) {
    return ((state.lastValidAt !== null && sample.at - state.lastValidAt >= config.staleMs) || (state.lastValidAt === null && sample.at >= config.staleMs)) ? { ...state, phase: 'Stale or unavailable', candidateSince: null, closed: false } : { ...state, phase: 'Transient obstruction' }
  }
  const recentDistances = [...state.recentDistances, sample.distanceMm].slice(-5), filteredDistanceMm = median(recentDistances)!, targetRiseMm = Math.max(0, state.referenceMm - filteredDistanceMm), spread = Math.max(...recentDistances) - Math.min(...recentDistances), stable = recentDistances.length >= 3 && spread <= config.stabilityMm
  if (!stable) return { ...state, recentDistances, filteredDistanceMm, targetRiseMm, phase: 'Transient obstruction', candidateSince: null, lastValidAt: sample.at }
  const above = targetRiseMm >= config.closureMm, candidateSince = above ? state.candidateSince ?? sample.at : null
  const validated = above && candidateSince !== null && sample.at - candidateSince >= config.persistenceMs
  const closed = state.closed ? targetRiseMm >= config.reopenMm : validated
  return { ...state, recentDistances, filteredDistanceMm, targetRiseMm, closed, candidateSince: above && !validated ? candidateSince : null, phase: closed ? 'Validated demonstration input' : above ? 'Sustained level candidate' : 'Monitoring', lastValidAt: sample.at }
}
