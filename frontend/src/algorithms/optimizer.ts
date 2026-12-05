import { model, type Edge, type Project, type Trip } from '../data/scenario'
import { shortestPath } from './routing'

export function applyProjects(edges: readonly Edge[], projects: readonly Project[]): Edge[] {
  return edges.map(edge => {
    const result = { ...edge }
    for (const project of projects) {
      if (project.edgeId !== edge.id) continue
      if (project.coolingC > 0) {
        result.tempC -= project.coolingC
        result.heatSource = 'simulated'
      }
      if (project.depthReductionMm > 0) {
        result.depthMm = Math.max(0, result.depthMm - project.depthReductionMm)
        result.floodSource = 'simulated'
      }
    }
    return result
  })
}

export function optimizeProjects(
  edges: readonly Edge[],
  trips: readonly Trip[],
  projects: readonly Project[],
  budget: number,
) {
  return evaluateProjects(edges, trips, projects, budget).best
}

export type Candidate = {
  ids: string[]
  spend: number
  availableTrips: number
  feasible: boolean
}

export type AccessibilityStatus = 'No route' | 'Over accessibility target' | 'Meets accessibility target'

export function accessibilityStatus(route: { costM: number } | null, reference: { costM: number } | null): AccessibilityStatus {
  if (!route) return 'No route'
  if (!reference || route.costM > reference.costM * model.availabilityFactor) return 'Over accessibility target'
  return 'Meets accessibility target'
}

export function evaluateProjects(
  edges: readonly Edge[],
  trips: readonly Trip[],
  projects: readonly Project[],
  budget: number,
) {
  if (projects.length > 8) throw new RangeError('The model supports up to eight projects.')
  if (!Number.isFinite(budget) || budget < 0) throw new RangeError('Enter a finite, nonnegative budget.')

  const limits = trips.map(trip => {
    const reference = shortestPath(edges, trip.from, trip.to, 'reference')
    return reference && reference.costM * model.availabilityFactor
  })
  function availableDemand(scenario: readonly Edge[]) {
    return trips.reduce((total, trip, index) => {
      const route = shortestPath(scenario, trip.from, trip.to)
      const limit = limits[index]
      return route && limit !== null && route.costM <= limit ? total + trip.tripsPerDay : total
    }, 0)
  }

  const baselineTrips = availableDemand(edges)
  let best = { projects: [] as Project[], spend: 0, availableTrips: baselineTrips }
  const candidates: Candidate[] = [{ ids: [], spend: 0, availableTrips: baselineTrips, feasible: true }]
  for (let mask = 1; mask < 2 ** projects.length; mask++) {
    const subset = projects.filter((_, index) => (mask & (1 << index)) !== 0)
    const spend = subset.reduce((total, project) => total + project.cost, 0)
    const availableTrips = availableDemand(applyProjects(edges, subset))
    candidates.push({ ids: subset.map(project => project.id), spend, availableTrips, feasible: spend <= budget })
    if (spend > budget) continue
    if (availableTrips > best.availableTrips || (availableTrips === best.availableTrips && spend < best.spend)) {
      best = { projects: subset, spend, availableTrips }
    }
  }
  return {
    best: { ...best, baselineTrips, restoredTrips: best.availableTrips - baselineTrips },
    candidates,
    candidateCount: candidates.length,
    feasibleCount: candidates.filter(candidate => candidate.feasible).length,
  }
}
