import { useSyncExternalStore } from 'react'
import { ArrowRight, BookOpen, Footprints, Map, Radio, WalletCards } from 'lucide-react'
import { districtRoutes, districtStreets, channelSignal } from '../algorithms/explorer'
import type { useLiveLab } from '../hardware/useLiveLab'
import { Badge } from './SensorCard'
import { DistrictMap } from './city/DistrictMap'
import './city/explorer.css'
import { getScenarioSnapshot, scenarioEdges, subscribeScenario } from '../state/scenarioState'
import { coordinateDecision } from '../decision/engine'

export default function Overview({ station, visible }: { station: ReturnType<typeof useLiveLab>; visible: boolean }) {
  const scenario = useSyncExternalStore(subscribeScenario, getScenarioSnapshot, getScenarioSnapshot)
  if (!visible) return null
  const running = ['usb', 'generator', 'replay'].includes(station.mode)
  const streets = districtStreets({}, { tempC: '', mm: '' }, channelSignal(station.lab, 'tempC', running, station.now), channelSignal(station.lab, 'mm', running, station.now), scenarioEdges(scenario))
  const routes = districtRoutes(streets, 'T')
  const decision = coordinateDecision({ streets, budget: 35_000, localTemperature: station.lab.tempC.history.at(-1)?.value ?? null, forecastSource: 'Open-Meteo / unavailable until loaded' })
  return <main className="overview-shell shell">
    <section className="overview-hero">
      <div>
        <p className="eyebrow"><Radio size={14}/> CLIMATE DECISION PLATFORM</p>
        <h1>Build cities that stay connected.</h1>
        <p className="overview-lede">TerraPath connects local climate sensing, transparent routing and infrastructure planning so communities can understand which streets remain useful during heat and flooding.</p>
        <div className="overview-actions"><a className="primary" href="#city-explorer">Start guided demonstration <ArrowRight size={16}/></a><a href="#live-lab">Open Live Lab</a></div>
      </div>
      <div className="overview-visual" aria-label="TerraPath city visualization"><div className="overview-water"/><div className="overview-tower tower-a"/><div className="overview-tower tower-b"/><div className="overview-tower tower-c"/><div className="overview-road road-a"/><div className="overview-road road-b"/><span>ALDERWICK DISTRICT</span></div>
    </section>
    <section className="mission-strip">
      <div><p className="eyebrow">OUR MISSION</p><h2>Helping climate-vulnerable cities stay connected.</h2></div>
      <p>TerraPath supports practical climate adaptation decisions as heat, flooding and disruptive weather put everyday connections under pressure.</p>
      <a href="#about">About TerraPath <ArrowRight size={15}/></a>
    </section>
    <section className="overview-state"><div><span>Regional context</span><strong>Oakville weather</strong><small><i className="source-pill">FORECAST</i> Separate from modeled streets</small></div><div><span>Modeled route</span><strong>{routes.adjusted ? `${routes.adjusted.costM.toFixed(0)} equiv. m` : 'No route'}</strong><small><Footprints size={13}/> Homes → Transit</small></div><div><span>Connection status</span><strong>{station.mode === 'offline' ? 'Ready for simulation' : station.mode}</strong><small><Badge source={station.mode === 'usb' ? 'live' : 'simulated'}/> Inputs remain source-labeled</small></div></section>
    <section className="decision-pipeline" aria-label="Climate decision pipeline"><div className="pipeline-heading"><div><p className="eyebrow">DECISION ENGINE</p><h2>From measurements to recommendations</h2></div><span>Deterministic coordinator</span></div><div className="pipeline-grid">{[['Heat', decision.heat.status, decision.heat.localTemperature === null ? 'Awaiting local sensor' : `${decision.heat.localTemperature.toFixed(1)} °C local`], ['Flood', decision.flood.status, decision.flood.closedStreets.length ? `${decision.flood.closedStreets.length} modeled closures` : 'No validated closures'], ['Mobility', decision.mobility.status, routes.adjusted ? `${routes.adjusted.costM.toFixed(0)} equiv. m route` : 'No route'], ['Infrastructure', decision.infrastructure.status, decision.infrastructure.bestProjectIds.length ? decision.infrastructure.bestProjectIds.join(' + ') : 'No project selected']].map(([name, status, detail]) => <details key={name} open><summary><strong>{name}</strong><span>{status}</span></summary><p>{detail}</p></details>)}</div></section>
    <section className="overview-map"><div className="overview-map-copy"><p className="eyebrow">SEE THE MODEL</p><h2>A living district, explained by evidence.</h2><p>Explore the same six-edge graph used by Dijkstra routing, then move to the planner to test which interventions restore modeled access within budget.</p><div className="overview-links"><a href="#city-explorer"><Map size={16}/> City Explorer</a><a href="#investment-planner"><WalletCards size={16}/> Investment Planner</a><a href="#evidence"><BookOpen size={16}/> Methodology</a></div></div><div className="overview-map-canvas"><DistrictMap streets={streets} routes={routes} destination="T" selected="A-B" select={() => {}} travel={() => {}} edit={() => {}}/></div></section>
  </main>
}
