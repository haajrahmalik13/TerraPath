import { describe, expect, it } from 'vitest'
import { edges } from '../data/scenario'
import { edgeCost, shortestPath } from './routing'

describe('model district routing', () => {
  it('uses cool, open reference distances in either direction', () => {
    expect(shortestPath(edges, 'T', 'A', 'reference')).toEqual({
      nodes: ['T', 'B', 'A'], edgeIds: ['B-T', 'A-B'], costM: 200,
    })
    expect(shortestPath(edges, 'A', 'S', 'reference')?.costM).toBe(160)
  })

  it('takes the open detour to transit and pays the heat penalty to reach school', () => {
    expect(shortestPath(edges, 'A', 'T')).toEqual({
      nodes: ['A', 'C', 'T'], edgeIds: ['A-C', 'C-T'], costM: 320,
    })
    expect(shortestPath(edges, 'A', 'S')?.costM).toBeCloseTo(280)
  })

  it('closes at exactly 50 mm and starts charging for heat above 30°C', () => {
    const edge = { ...edges[0], tempC: 30, depthMm: 49.9 }
    expect(edgeCost(edge)).toBe(100)
    expect(edgeCost({ ...edge, tempC: 31 })).toBeCloseTo(115)
    expect(edgeCost({ ...edge, depthMm: 50 })).toBe(Infinity)
  })

  it('reports no route when both streets leaving homes are closed', () => {
    const isolated = edges.map(edge => edge.a === 'A' ? { ...edge, depthMm: 50 } : edge)
    expect(shortestPath(isolated, 'A', 'T')).toBeNull()
  })
})
