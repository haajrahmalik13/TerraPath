import { assessHeatwave, type HeatwaveAssessment } from '../climate/heatwave'
import { districtRoutes, type Street } from '../algorithms/explorer'
import { evaluateProjects, type Candidate } from '../algorithms/optimizer'
import { edges, model, projects, trips, type Edge } from '../data/scenario'

export type DomainStatus = 'ready' | 'partial' | 'unavailable'
export type DecisionReport = {
  heat: { status: DomainStatus; localTemperature: number | null; forecast: HeatwaveAssessment; source: string }
  flood: { status: DomainStatus; validatedDepthMm: number | null; closedStreets: string[]; source: string }
  mobility: { status: DomainStatus; route: ReturnType<typeof districtRoutes>; disruptedTrips: number; source: string }
  infrastructure: { status: DomainStatus; bestProjectIds: string[]; spend: number; restoredTrips: number; candidates: Candidate[]; source: string }
}

export function coordinateDecision(input: { streets: Street[]; localTemperature?: number | null; heatwave?: HeatwaveAssessment; budget: number; forecastSource?: string }): DecisionReport {
  const route = districtRoutes(input.streets, 'T')
  const knownEdges: Edge[] = input.streets.filter((street): street is Street & Edge => street.tempC !== null && street.depthMm !== null).map(street => ({ id: street.id, a: street.a, b: street.b, lengthM: street.lengthM, tempC: street.tempC, depthMm: street.depthMm, heatSource: street.heatSource, floodSource: street.floodSource }))
  const optimizer = evaluateProjects(knownEdges.length ? knownEdges : edges, trips, projects, input.budget)
  const closedStreets = input.streets.filter(street => street.depthMm !== null && street.depthMm >= model.closureDepthMm).map(street => street.id)
  return {
    heat: { status: input.localTemperature === null || input.localTemperature === undefined ? 'partial' : 'ready', localTemperature: input.localTemperature ?? null, forecast: input.heatwave ?? assessHeatwave([]), source: input.forecastSource ?? 'unavailable' },
    flood: { status: closedStreets.length ? 'ready' : 'partial', validatedDepthMm: input.streets.reduce<number | null>((max, street) => street.depthMm === null ? max : Math.max(max ?? 0, street.depthMm), null), closedStreets, source: 'modeled street conditions' },
    mobility: { status: route.adjusted ? 'ready' : 'partial', route, disruptedTrips: route.adjusted ? 0 : trips.reduce((sum, trip) => sum + trip.tripsPerDay, 0), source: 'Dijkstra + climate-adjusted edge costs' },
    infrastructure: { status: 'ready', bestProjectIds: optimizer.best.projects.map(project => project.id), spend: optimizer.best.spend, restoredTrips: optimizer.best.restoredTrips, candidates: optimizer.candidates, source: 'deterministic subset optimization' },
  }
}
