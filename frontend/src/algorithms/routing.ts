import { model, type Edge } from '../data/scenario'

export type Route = { nodes: string[]; edgeIds: string[]; costM: number }

export function edgeCost(edge: Edge): number {
  if (edge.depthMm >= model.closureDepthMm) return Infinity
  const excessHeat = Math.max(0, edge.tempC - model.heatThresholdC)
  return edge.lengthM * (1 + model.heatPenaltyPerC * excessHeat)
}

// The reference graph uses physical lengths with every street cool and open.
export function shortestPath(
  edges: readonly Edge[],
  from: string,
  to: string,
  mode: 'scenario' | 'reference' = 'scenario',
): Route | null {
  const unvisited = new Set(edges.flatMap(edge => [edge.a, edge.b]))
  if (!unvisited.has(from) || !unvisited.has(to)) return null
  const distances = new Map([[from, 0]])
  const previous = new Map<string, { node: string; edgeId: string }>()

  while (unvisited.size) {
    let current: string | undefined
    let distance = Infinity
    for (const node of unvisited) {
      const candidate = distances.get(node) ?? Infinity
      if (candidate < distance) {
        current = node
        distance = candidate
      }
    }
    if (current === undefined) return null
    if (current === to) {
      const nodes = [to]
      const edgeIds: string[] = []
      let step = previous.get(to)
      while (step) {
        nodes.push(step.node)
        edgeIds.push(step.edgeId)
        step = previous.get(step.node)
      }
      return { nodes: nodes.reverse(), edgeIds: edgeIds.reverse(), costM: distance }
    }
    unvisited.delete(current)
    for (const edge of edges) {
      if (edge.a !== current && edge.b !== current) continue
      const neighbor = edge.a === current ? edge.b : edge.a
      if (!unvisited.has(neighbor)) continue
      const weight = mode === 'reference' ? edge.lengthM : edgeCost(edge)
      const candidate = distance + weight
      if (candidate < (distances.get(neighbor) ?? Infinity)) {
        distances.set(neighbor, candidate)
        previous.set(neighbor, { node: current, edgeId: edge.id })
      }
    }
  }
  return null
}
