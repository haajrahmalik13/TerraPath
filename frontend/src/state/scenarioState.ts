import { edges, type Edge } from '../data/scenario'

export type ScenarioMode = 'live station' | 'simulated scenario' | 'recorded session' | 'infrastructure what-if'
export type ScenarioSnapshot = { mode: ScenarioMode; overrides: Record<string, { tempC: number; depthMm: number }>; investments: string[] }
let snapshot: ScenarioSnapshot = { mode: 'simulated scenario', overrides: {}, investments: [] }
const listeners = new Set<() => void>()
export const getScenarioSnapshot = () => snapshot
export function subscribeScenario(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener) }
export function setScenario(patch: Partial<ScenarioSnapshot>) { snapshot = { ...snapshot, ...patch }; listeners.forEach(listener => listener()) }
export function scenarioEdges(state = snapshot): Edge[] { return edges.map(edge => state.overrides[edge.id] ? { ...edge, ...state.overrides[edge.id] } : { ...edge }) }
