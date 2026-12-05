import { describe, expect, it } from 'vitest'
import { edges, trips, projects, type Edge } from '../data/scenario'
import { accessibilityStatus, applyProjects, evaluateProjects, optimizeProjects } from './optimizer'

describe('investment optimizer', () => {
  it('uses the same accessibility target for route labels and trip scoring', () => {
    expect(accessibilityStatus(null, { costM: 200 })).toBe('No route')
    expect(accessibilityStatus({ costM: 301 }, { costM: 200 })).toBe('Over accessibility target')
    expect(accessibilityStatus({ costM: 300 }, { costM: 200 })).toBe('Meets accessibility target')
  })
  it.each([
    { budget: 0, ids: [], spend: 0, restored: 0 },
    { budget: 14_999, ids: [], spend: 0, restored: 0 },
    { budget: 15_000, ids: ['Shade'], spend: 15_000, restored: 120 },
    { budget: 20_000, ids: ['Shade'], spend: 15_000, restored: 120 },
    { budget: 34_999, ids: ['Shade'], spend: 15_000, restored: 120 },
    { budget: 35_000, ids: ['Shade', 'Drain'], spend: 35_000, restored: 360 },
  ])('matches the 38°C / 80 mm scenario at a budget of $budget', ({ budget, ids, spend, restored }) => {
    const result = optimizeProjects(edges, trips, projects, budget)
    expect(result.projects.map(project => project.id)).toEqual(ids)
    expect(result).toMatchObject({ baselineTrips: 0, spend, restoredTrips: restored })
  })

  it('prefers spending zero when drainage alone cannot restore access', () => {
    expect(optimizeProjects(edges, trips, [projects[1]], 20_000)).toMatchObject({
      projects: [], restoredTrips: 0, spend: 0,
    })
  })

  it('breaks a score tie in favor of a cheaper project evaluated later', () => {
    const cheap = { ...projects[0], id: 'Cheaper shade', cost: 12_000 }
    expect(optimizeProjects(edges, trips, [projects[0], cheap], 15_000).projects).toEqual([cheap])
  })

  it('counts existing demand exactly at the travel limit without counting it as restored', () => {
    const corridor = [
      { ...edges[0], tempC: 40 },
      { ...edges[1], lengthM: 200, depthMm: 0 },
    ]
    expect(optimizeProjects(corridor, trips, projects, 35_000)).toMatchObject({
      baselineTrips: 240, availableTrips: 240, restoredTrips: 0, spend: 0,
    })
  })

  it('marks hypothetical changes per channel and leaves the measured graph intact', () => {
    const measured: Edge[] = edges.map(edge => ({ ...edge, heatSource: 'live', floodSource: 'recorded' }))
    const snapshot = structuredClone(measured)
    const after = applyProjects(measured, projects)
    expect(after[0]).toMatchObject({ tempC: 32, heatSource: 'simulated', floodSource: 'recorded' })
    expect(after[1]).toMatchObject({ depthMm: 20, heatSource: 'live', floodSource: 'simulated' })
    expect(measured).toEqual(snapshot)
  })

  it('exposes every candidate and the feasible count for planner transparency', () => {
    const result = evaluateProjects(edges, trips, projects, 15_000)
    expect(result.candidateCount).toBe(4)
    expect(result.feasibleCount).toBe(2)
    expect(result.best.projects.map(project => project.id)).toEqual(['Shade'])
    expect(result.candidates.find(candidate => candidate.ids.join('+') === 'Shade+Drain')).toMatchObject({
      spend: 35_000, availableTrips: 360, feasible: false,
    })
  })
})
