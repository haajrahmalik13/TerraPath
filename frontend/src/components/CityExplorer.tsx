import { useRef, useState, useSyncExternalStore } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Footprints,
  GitBranch,
  House,
  Radio,
  Route as RouteIcon,
  School,
  SlidersHorizontal,
  TrainFront,
} from 'lucide-react'
import {
  channelSignal,
  closed,
  districtRoutes,
  districtStreets,
  unknown,
  type Assignments,
  type Overrides,
} from '../algorithms/explorer'
import { applyProjects } from '../algorithms/optimizer'
import { accessibilityStatus } from '../algorithms/optimizer'
import { edges, projects } from '../data/scenario'
import type { useLiveLab } from '../hardware/useLiveLab'
import { Badge } from './SensorCard'
import { DistrictMap } from './city/DistrictMap'
import { DigitalTwin } from './city/DigitalTwin'
import { WeatherPanel } from './WeatherPanel'
import { streetNames } from './city/geometry'
import { getScenarioSnapshot, setScenario, subscribeScenario } from '../state/scenarioState'
import './city/explorer.css'

type Props = { station: ReturnType<typeof useLiveLab>; visible: boolean }
const format = (v: number) => Number(v.toFixed(1)).toLocaleString('en-CA')

export default function CityExplorer({ station, visible }: Props) {
  const [destination, setDestination] = useState('T')
  const [selected, setSelected] = useState('A-B')
  const [assignments, setAssignments] = useState<Assignments>({ tempC: '', mm: '' })
  const scenario = useSyncExternalStore(subscribeScenario, getScenarioSnapshot, getScenarioSnapshot)
  const overrides = scenario.overrides
  const [view, setView] = useState<'3d' | 'svg'>('svg')
  const [demoStep, setDemoStep] = useState(0)
  const investments = scenario.investments
  const inspector = useRef<HTMLSelectElement>(null)
  const setOverrides = (next: Overrides) => setScenario({ overrides: next, mode: 'simulated scenario' })
  if (!visible) return null
  const { lab, mode, now } = station
  const running = ['usb', 'generator', 'replay'].includes(mode)
  const heat = channelSignal(lab, 'tempC', running, now),
    flood = channelSignal(lab, 'mm', running, now)
  const streets = districtStreets(overrides, assignments, heat, flood)
  const routes = districtRoutes(streets, destination)
  const street = streets.find((s) => s.id === selected)!
  const inputs = overrides[selected] ?? edges.find((s) => s.id === selected)!
  const delta = routes.adjusted && routes.adjusted.costM - routes.reference.costM
  const scope = Array.from(new Set(streets.flatMap((s) => [s.heatSource, s.floodSource])))
  const streetOptions = edges.map((s) => (
    <option key={s.id} value={s.id}>
      {s.id} · {streetNames[s.id]}
    </option>
  ))
  const normalOverrides = Object.fromEntries(edges.map(edge => [edge.id, { tempC: 25, depthMm: 0 }]))
  const runDemo = (step: number) => {
    setDemoStep(step)
    setAssignments({ tempC: '', mm: '' })
    if (step === 0) { setOverrides({}); setScenario({ investments: [], mode: 'simulated scenario' }); return }
    if (step === 1) { setOverrides(normalOverrides); return }
    if (step === 2 || step === 3) { setOverrides({ ...normalOverrides, 'A-B': { tempC: 38, depthMm: 0 }, 'B-T': { tempC: 25, depthMm: 80 } }); return }
    const selectedProjects = step === 4 ? projects.slice(0, 1) : projects
    const changed = applyProjects(edges, selectedProjects)
    setScenario({ overrides: Object.fromEntries(changed.map(edge => [edge.id, { tempC: edge.tempC, depthMm: edge.depthMm }])), investments: selectedProjects.map(project => project.id), mode: 'infrastructure what-if' })
  }
  return (
    <main className="explorer-shell">
      <div className="explorer-intro">
        <div>
          <h1>City Explorer</h1>
          <p>Explore how heat and rising water change the walk from home.</p>
        </div>
        <a className="lab-link" href="#live-lab">
          <Radio size={15} />
          Sensor station <ArrowUpRight size={15} />
        </a>
      </div>
      <section className="demo-strip" aria-label="Guided demonstration"><div><strong>Guided demo</strong><span>{demoStep === 0 ? 'Manual mode' : ['','Normal city conditions','Extreme heat + flooding','Automatic reroute','Shade investment selected','Shade + drainage restored'][demoStep]}</span></div><div className="demo-steps">{['Normal','Extreme','Reroute','Invest','Restore'].map((label, index) => <button key={label} className={demoStep === index + 1 ? 'active' : ''} onClick={() => runDemo(index + 1)}>{index + 1}. {label}</button>)}<button onClick={() => runDemo(0)}>Reset demo</button></div></section>
      <div className="explorer-top">
        <section className="scene-panel" aria-label="District map">
          <div className="scene-view-toggle" role="group" aria-label="City renderer"><button aria-pressed={view==='3d'} onClick={() => setView('3d')}>3D twin</button><button aria-pressed={view==='svg'} onClick={() => setView('svg')}>SVG fallback</button></div>
          {view === '3d' ? <DigitalTwin streets={streets} routes={routes} destination={destination} selected={selected} select={setSelected} investments={investments}/> : <DistrictMap
            streets={streets}
            routes={routes}
            destination={destination}
            selected={selected}
            select={setSelected}
            travel={setDestination}
            edit={() => {
              inspector.current?.scrollIntoView({ block: 'center' })
              inspector.current?.focus({ preventScroll: true })
            }}
          />}
          <div className="map-legend">
            <span>
              <i className="key-adjusted" />
              Adjusted
            </span>
            <span>
              <i className="key-reference" />
              Unrestricted
            </span>
            <span>
              <i className="key-heat" />
              Heat
            </span>
            <span>
              <i className="key-flood" />
              Closed
            </span>
            <span>
              <i className="key-unknown" />
              Unknown
            </span>
          </div>
        </section>
        <section className="itinerary" aria-label="Route comparison">
          <div className="section-heading">
            <RouteIcon size={20} />
            <h2>Route comparison</h2>
          </div>
          <div className="trip-origin">
            <House size={16} /> Homes <ArrowRight size={15} />
            <span>Destination</span>
          </div>
          <div className="destination-switch">
            {(['T', 'S'] as const).map((id) => (
              <button key={id} aria-pressed={destination === id} onClick={() => setDestination(id)}>
                {id === 'T' ? <TrainFront /> : <School />}
                {id === 'T' ? 'Transit' : 'School'}
              </button>
            ))}
          </div>
          <div className="route-reading">
            <div className="metric-heading">
              Adjusted cost <Badge source="simulated" />
            </div>
            <strong>{routes.adjusted ? format(routes.adjusted.costM) : 'No route'}</strong>
            {routes.adjusted && <span>equiv. m</span>}
            <div className="node-chain">
              {routes.adjusted?.nodes.join(' → ') ?? 'Destination unreachable'}
            </div>
          </div>
          <dl className="route-facts">
            <div>
              <dt>Walking distance</dt>
              <dd>{routes.distanceM === null ? '—' : format(routes.distanceM) + ' m'}</dd>
            </div>
            <div>
              <dt>Unrestricted · {routes.reference.nodes.join('–')}</dt>
              <dd>{format(routes.reference.costM)} m</dd>
            </div>
            <div>
              <dt>Change in cost</dt>
              <dd>{delta === null ? '—' : (delta > 0 ? '+' : '') + format(delta) + ' equiv. m'}</dd>
            </div>
            <div>
              <dt>Closed streets</dt>
              <dd>
                {routes.blocked} / {streets.length}
              </dd>
            </div>
            <div>
              <dt>Accessibility target</dt>
              <dd>{accessibilityStatus(routes.adjusted, routes.reference)}</dd>
            </div>
            {routes.unknownCount > 0 && (
              <div>
                <dt>Unknown streets</dt>
                <dd>{routes.unknownCount}</dd>
              </div>
            )}
          </dl>
          <div className="route-reason">
            <GitBranch size={16} />
            <p>{routes.explanation}</p>
          </div>
          <div className="input-sources">
            Street inputs{' '}
            {scope.map((source) => (
              <Badge key={source} source={source} />
            ))}
          </div>
        </section>
      </div>
      <WeatherPanel />
      <div className="explorer-controls">
        <section className="explorer-card" aria-label="Street inspector">
          <div className="section-heading">
            <SlidersHorizontal size={18} />
            <h2>Street inspector</h2>
          </div>
          <div className="street-selector">
            <select
              ref={inspector}
              aria-label="Selected street"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              {streetOptions}
            </select>
            <span
              className={'street-status ' + (closed(street) ? 'wet' : unknown(street) ? 'missing' : 'open')}
            >
              {closed(street) ? 'Flood-closed' : unknown(street) ? 'Unknown' : 'Open'}
            </span>
          </div>
          {(['tempC', 'depthMm'] as const).map((key) => {
            const heatField = key === 'tempC',
              mapped = assignments[heatField ? 'tempC' : 'mm'] === selected
            const label = heatField ? 'Street temperature' : 'Modeled flood depth'
            const value = street[key],
              source = heatField ? street.heatSource : street.floodSource
            const status = heatField ? street.heatStatus : street.floodStatus
            return (
              <div className="condition-field" key={key}>
                <div>
                  <label htmlFor={'street-' + key}>{label}</label>
                  <output>
                    {value === null ? '—' : format(value)} {heatField ? '°C' : 'mm'}
                  </output>
                  <Badge source={heatField ? source : 'simulated'} />
                </div>
                {mapped ? (
                  <p>
                    {status === 'Ready' ? 'Assigned station channel' : status}
                    {!heatField && (
                      <>
                        {' '}
                        · Target rise <Badge source={source} /> represents simulated floodwater.
                      </>
                    )}
                  </p>
                ) : (
                  <input
                    id={'street-' + key}
                    aria-label={label}
                    type="range"
                    min={heatField ? -10 : 0}
                    max={heatField ? 60 : 150}
                    step={heatField ? 0.5 : 1}
                    value={inputs[key]}
                    onChange={(e) =>
                      setOverrides({
                        ...overrides,
                        [selected]: {
                          tempC: inputs.tempC,
                          depthMm: inputs.depthMm,
                          [key]: e.target.valueAsNumber,
                        },
                      })
                    }
                  />
                )}
              </div>
            )
          })}
        </section>
        <section className="explorer-card assignment-card" aria-label="Sensor assignments">
          <div className="section-heading">
            <Radio size={18} />
            <h2>Sensor assignments</h2>
          </div>
          <p>Assign each station channel to one street. Unassigned streets use scenario sliders.</p>
          {(['tempC', 'mm'] as const).map((name) => {
            const signal = name === 'tempC' ? heat : flood,
              label = name === 'tempC' ? 'Temperature channel' : 'Target rise channel'
            return (
              <div className="assignment" key={name}>
                <label htmlFor={'assign-' + name}>{label}</label>
                <select
                  id={'assign-' + name}
                  value={assignments[name]}
                  onChange={(e) => setAssignments({ ...assignments, [name]: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {streetOptions}
                </select>
                <small className={signal.status === 'STALE' ? 'stale-signal' : ''}>
                  <Badge source={signal.source} />{' '}
                  {signal.status === 'Ready'
                    ? format(signal.value!) + (name === 'tempC' ? ' °C' : ' mm')
                    : signal.status}
                </small>
              </div>
            )
          })}
        </section>
      </div>
      <footer className="model-note">
        <Footprints size={18} />
        <span>
          Street lengths, heat penalties and the 50 mm closure threshold are illustrative model assumptions.
          Dry-target rise represents simulated floodwater. Demo thresholds and cost weights are not validated
          safety guidance.
        </span>
      </footer>
    </main>
  )
}
