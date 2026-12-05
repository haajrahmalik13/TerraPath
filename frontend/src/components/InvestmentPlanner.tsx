import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { BarChart3, Check, ChevronDown, CircleDollarSign, Droplets, Leaf, Route, Sparkles, Trees } from 'lucide-react'
import { accessibilityStatus, applyProjects, evaluateProjects } from '../algorithms/optimizer'
import { districtRoutes, districtStreets, type Overrides, type Signal } from '../algorithms/explorer'
import { edges, model, projects, trips, type Edge, type Project } from '../data/scenario'
import type { useLiveLab } from '../hardware/useLiveLab'
import { DistrictMap } from './city/DistrictMap'
import { Badge } from './SensorCard'
import './planner.css'
import { getScenarioSnapshot, scenarioEdges, setScenario, subscribeScenario } from '../state/scenarioState'

type Props = { station: ReturnType<typeof useLiveLab>; visible: boolean }
const dollars = (n: number) => n.toLocaleString('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 })
const ready: Signal = { value: 25, source: 'simulated', status: 'Ready' }
const emptyAssignments = { tempC: '', mm: '' as string }

function toOverrides(baseEdges: readonly Edge[], selected: readonly Project[]): Overrides {
  const changed = applyProjects(baseEdges, selected)
  return Object.fromEntries(changed.map(edge => [edge.id, { tempC: edge.tempC, depthMm: edge.depthMm }]))
}

function ProjectGlyph({ project }: { project: Project }) {
  return project.id === 'Shade' ? <Trees size={19} /> : <Droplets size={19} />
}

export default function InvestmentPlanner({ station, visible }: Props) {
  const [budget, setBudget] = useState(35_000)
  const [manual, setManual] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const [destination, setDestination] = useState('T')
  const scenario = useSyncExternalStore(subscribeScenario, getScenarioSnapshot, getScenarioSnapshot)
  const currentEdges = scenarioEdges(scenario)
  const result = useMemo(() => evaluateProjects(currentEdges, trips, projects, budget), [budget, currentEdges])
  const stationConnected = station.mode === 'usb' || station.mode === 'generator' || station.mode === 'replay'
  const best = result.best
  useEffect(() => {
    const ids = best.projects.map(project => project.id)
    if (typeof localStorage !== 'undefined') localStorage.setItem('terrapath.active-investments.v1', JSON.stringify(ids))
    if (ids.join('|') !== scenario.investments.join('|')) setScenario({ investments: ids, mode: 'infrastructure what-if' })
  }, [best.projects, scenario.investments])
  if (!visible) return null
  const manualProjects = projects.filter(project => manual.includes(project.id))
  const manualSpend = manualProjects.reduce((sum, project) => sum + project.cost, 0)
  const before = districtStreets({}, emptyAssignments, ready, { ...ready, value: 80 }, currentEdges)
  const after = districtStreets(toOverrides(currentEdges, best.projects), emptyAssignments, ready, { ...ready, value: 80 }, currentEdges)
  const beforeRoutes = districtRoutes(before, destination)
  const afterRoutes = districtRoutes(after, destination)
  const beforeClosed = before.filter(street => street.depthMm !== null && street.depthMm >= model.closureDepthMm).length
  const afterClosed = after.filter(street => street.depthMm !== null && street.depthMm >= model.closureDepthMm).length
  const explanation = best.projects.length === 0
    ? 'No affordable project improves modeled accessibility at this budget.'
    : best.projects.length === projects.length
      ? 'Shade and drainage together reopen the transit connection and restore both modeled trip groups.'
      : `Shade was prioritized because it restores access within ${dollars(budget)}. Drainage requires additional funding to reopen transit.`
  const toggleManual = (id: string) => setManual(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])
  return <main className="planner-shell">
    <header className="planner-intro"><div><p className="eyebrow"><Sparkles size={14}/> MUNICIPAL PLANNING SIMULATION</p><h1>Investment Planner</h1>
      <p>Choose adaptation investments that keep essential destinations reachable.</p></div><div className="planner-assumption"><Badge source="simulated"/> Alderwick district · illustrative model{stationConnected ? ' · station connected separately' : ''}</div></header>
    <section className="budget-bar"><div className="budget-title"><CircleDollarSign/><div><span>Municipal budget</span><strong>{dollars(budget)}</strong></div></div>
      <input aria-label="Municipal budget" type="range" min="0" max="50000" step="500" value={budget} onChange={e => setBudget(e.target.valueAsNumber)}/>
      <input className="budget-number" aria-label="Budget amount in CAD" type="number" min="0" max="50000" step="500" value={budget} onChange={e => setBudget(Math.max(0, e.target.valueAsNumber || 0))}/>
      <div className="presets">{[0,15000,20000,35000].map(value => <button key={value} aria-pressed={budget===value} onClick={() => setBudget(value)}>{dollars(value)}</button>)}</div>
    </section>
    <section className="planner-metrics"><Metric label="Trips restored / day" value={best.restoredTrips} accent/><Metric label="Available after" value={best.availableTrips}/><Metric label="Allocated" value={best.spend} money/><Metric label="Remaining" value={Math.max(0,budget-best.spend)} money/><Metric label="Closed streets" value={afterClosed} suffix={' / '+edges.length}/></section>
    <section className="projects-grid"><div><div className="planner-section-title"><BarChart3/><h2>Recommended plan</h2><Badge source="simulated"/></div>
      <p className="planner-copy">The optimizer evaluates every project combination, then selects the most modeled access for the available budget.</p>
      <div className="project-list">{projects.map(project => {const selected=best.projects.some(item=>item.id===project.id), manualSelected=manual.includes(project.id)
        return <article className={'project-card '+(selected?'optimized':'')} key={project.id}><div className="project-icon"><ProjectGlyph project={project}/></div><div className="project-main"><div className="project-name"><h3>{project.id==='Shade'?'Shade corridor':'Rain garden & drainage'}</h3>{selected&&<span className="selected-mark"><Check size={13}/> Optimized</span>}</div><p>{project.edgeId} · {project.id==='Shade'?'Tree canopy and shaded pedestrian path':'Stormwater retention and permeable edge'}</p><dl><div><dt>Cost</dt><dd>{dollars(project.cost)}</dd></div><div><dt>Illustrative effect</dt><dd>{project.coolingC?`−${project.coolingC}°C proxy`:`−${project.depthReductionMm} mm`}</dd></div></dl></div><label className="manual-check"><input type="checkbox" checked={manualSelected} onChange={() => toggleManual(project.id)}/><span>Manual</span></label></article>})}</div>
      <div className="manual-summary"><span>Manual comparison</span><strong className={manualSpend>budget?'over':''}>{dollars(manualSpend)}</strong>{manualSpend>budget&&<em>{dollars(manualSpend-budget)} over budget</em>}</div>
      <p className="planner-explanation"><Route size={16}/>{explanation}</p>
    </div><aside className="impact-panel"><div className="planner-section-title"><Leaf/><h2>Access impact</h2></div><div className="impact-number"><span>Model trips restored per day</span><strong>{best.restoredTrips}</strong><small>newly available demand</small></div><div className="compare-bars"><div><span>Before</span><i><b style={{width:`${(best.baselineTrips/360)*100}%`}}/></i><strong>{best.baselineTrips}</strong></div><div><span>After</span><i className="after"><b style={{width:`${(best.availableTrips/360)*100}%`}}/></i><strong>{best.availableTrips}</strong></div></div><dl className="impact-facts"><div><dt>Transit access</dt><dd>{accessibilityStatus(beforeRoutes.adjusted, beforeRoutes.reference)} → {accessibilityStatus(afterRoutes.adjusted, afterRoutes.reference)}</dd></div><div><dt>School access</dt><dd>{accessibilityStatus(districtRoutes(before,'S').adjusted, districtRoutes(before,'S').reference)} → {accessibilityStatus(districtRoutes(after,'S').adjusted, districtRoutes(after,'S').reference)}</dd></div><div><dt>Closed streets</dt><dd>{beforeClosed} → {afterClosed}</dd></div></dl></aside></section>
    <section className="planner-city"><div className="planner-section-title"><Route/><h2>District transformation</h2><span className="planner-note">Same graph · same camera controls · before / recommended after</span></div><div className="comparison"><div><h3>Current climate conditions <Badge source="simulated"/></h3><DistrictMap streets={before} routes={beforeRoutes} destination={destination} selected="A-B" select={()=>{}} travel={setDestination} edit={()=>{}}/></div><div><h3>Recommended infrastructure <Badge source="simulated"/></h3><DistrictMap streets={after} routes={afterRoutes} destination={destination} selected="A-B" select={()=>{}} travel={setDestination} edit={()=>{}} investments={best.projects.map(project => project.id)}/></div></div></section>
    <details className="optimizer-details" open={open} onToggle={e => setOpen((e.currentTarget as HTMLDetailsElement).open)}><summary>How TerraPath optimizes <ChevronDown/></summary><div className="optimizer-body"><p>TerraPath enumerates all <strong>{result.candidateCount}</strong> project combinations, filters to <strong>{result.feasibleCount}</strong> within the current budget, applies each effect to a copied graph, and reruns Dijkstra. A trip is available when its adjusted route is within <strong>1.5×</strong> the cool, open reference distance.</p><p>Objective <strong>maximize modeled trips restored per day</strong>. Ties choose the lower-cost plan. All costs, demand, effects and thresholds are illustrative model assumptions.</p><table><thead><tr><th>Candidate</th><th>Spend</th><th>Trips restored</th><th>Status</th></tr></thead><tbody>{result.candidates.map(candidate => <tr key={candidate.ids.join('+')||'none'} className={candidate.ids.join('+')===best.projects.map(p=>p.id).join('+')?'best':''}><td>{candidate.ids.length?candidate.ids.join(' + '):'No projects'}</td><td>{dollars(candidate.spend)}</td><td>{candidate.availableTrips-result.best.baselineTrips}</td><td>{candidate.feasible?'Feasible':'Over budget'}</td></tr>)}</tbody></table></div></details>
    <footer className="planner-limitations">TerraPath is a tabletop proof of concept for a fictional model district. Modeled trips are not observed travel behavior. This prototype does not provide certified safe routes, measured emissions savings, flood prediction, or validated intervention effects.</footer>
  </main>
}
function Metric({label,value,money=false,accent=false,suffix='' }: {label:string;value:number;money?:boolean;accent?:boolean;suffix?:string}) { return <div className={'planner-metric '+(accent?'accent':'')}><span>{label}</span><strong>{money?dollars(value):value.toLocaleString('en-CA')}{suffix}</strong></div> }
