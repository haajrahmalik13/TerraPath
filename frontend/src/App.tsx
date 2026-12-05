import { useSyncExternalStore } from 'react'
import CityExplorer from './components/CityExplorer'
import InvestmentPlanner from './components/InvestmentPlanner'
import EvidencePanel from './components/EvidencePanel'
import Overview from './components/Overview'
import ClimateIntelligence from './components/ClimateIntelligence'
import About from './components/About'
import { BookOpen, Cable, FlaskConical, Layers, Map, Play, Radio, Square, Usb, WalletCards } from 'lucide-react'
import { Badge, SensorCard } from './components/SensorCard'
import { useLiveLab } from './hardware/useLiveLab'

const statusLabels = {
  offline: 'Disconnected',
  connecting: 'Connecting',
  usb: 'USB connected',
  generator: 'Generator running',
  replay: 'Replaying log',
  closing: 'Disconnecting',
}

function subscribeTab(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

export default function App() {
  const tab = useSyncExternalStore(subscribeTab, () => location.hash.replace('#', '') || 'overview')
  const explorer = tab === 'city-explorer'
  const station = useLiveLab()
  const { mode, connect, stop, recording, saved, warning, exportLog } = station
  const idle = mode === 'offline'
  return (
    <>
      <header className="mast">
        <div className={'shell brand' + (explorer ? ' explorer-brand' : '')}>
          <Layers aria-hidden="true" />
          <span className="brand-lockup">TerraPath<small>Smarter streets. Greener cities.</small></span>
          <nav className="app-tabs" aria-label="Workspace">
            <a href="#overview" aria-current={tab === 'overview' ? 'page' : undefined}>
              <Layers size={16} /> Overview
            </a>
            <a href="#live-lab" aria-current={!explorer && tab !== 'investment-planner' && tab !== 'evidence' && tab !== 'overview' && tab !== 'climate-intelligence' && tab !== 'about' ? 'page' : undefined}>
              <FlaskConical size={16} /> Live Lab
            </a>
            <a href="#city-explorer" aria-current={explorer ? 'page' : undefined}>
              <Map size={16} /> City Explorer
            </a>
            <a href="#investment-planner" aria-current={tab === 'investment-planner' ? 'page' : undefined}>
              <WalletCards size={16} /> Investment Planner
            </a>
            <a href="#evidence" aria-current={tab === 'evidence' ? 'page' : undefined}>
              <BookOpen size={16} /> Evidence
            </a>
            <a href="#climate-intelligence" aria-current={tab === 'climate-intelligence' ? 'page' : undefined}>
              Climate
            </a>
            <a href="#about" aria-current={tab === 'about' ? 'page' : undefined}>
              About
            </a>
          </nav>
        </div>
      </header>
      <Overview station={station} visible={tab === 'overview'} />
      <ClimateIntelligence visible={tab === 'climate-intelligence'} />
      <About visible={tab === 'about'} />
      <CityExplorer station={station} visible={explorer} />
      <InvestmentPlanner station={station} visible={tab === 'investment-planner'} />
      <EvidencePanel visible={tab === 'evidence'} />
      {!explorer && tab !== 'investment-planner' && tab !== 'evidence' && tab !== 'climate-intelligence' && tab !== 'about' && tab !== 'overview' && (
        <main className="shell">
          <div className="intro">
            <h1>Live Lab</h1>
            <p>Connect the tabletop station to measure local heat and target displacement.</p>
          </div>
          <section className="connection" aria-label="Station connection">
            <span className="port-icon">
              <Usb />
            </span>
            <div>
              <h2>Sensor station</h2>
              <p role="status">
                <i className={idle ? '' : 'active'} />
                {statusLabels[mode]}
              </p>
            </div>
            <div className="actions">
              {import.meta.env.DEV && idle && (
                <button onClick={() => void connect(true)}>Start test generator</button>
              )}
              <button
                className="primary"
                disabled={mode === 'connecting' || mode === 'closing'}
                onClick={() => (idle ? void connect() : void stop())}
              >
                {idle ? <Cable /> : <Square />}
                {idle ? 'Connect USB' : mode === 'replay' ? 'Stop replay' : 'Disconnect'}
              </button>
            </div>
          </section>
          {warning && (
            <p className="notice" role="status">
              {warning}
            </p>
          )}
          <div className="grid">
            <SensorCard name="tempC" station={station} />
            <SensorCard name="mm" station={station} />
          </div>
          <section className="logs">
            <div>
              <h2>Session log</h2>
              <p>
                {recording ? (
                  'Recording raw USB packets.'
                ) : saved.rows.length ? (
                  <>
                    <Badge source="recorded" /> {saved.rows.length} packets in the last capture.
                  </>
                ) : (
                  'Record a USB session to replay its readings and timing.'
                )}
              </p>
              {saved.message && <p role="status">{saved.message}</p>}
            </div>
            <div className="actions">
              <button disabled={mode !== 'usb'} onClick={station.toggleRecording}>
                {recording ? <Square /> : <Radio />}
                {recording ? 'Save recording' : 'Record log'}
              </button>
              <button disabled={!idle || !saved.rows.length} onClick={station.startReplay}>
                <Play />
                Replay log
              </button>
              <button disabled={!saved.rows.length} onClick={exportLog}>Export JSON</button>
            </div>
          </section>
          <footer>
            Local live measurements feed a model district. Unmeasured streets and interventions are simulated.
            Demo thresholds and cost weights are not validated safety guidance.
          </footer>
        </main>
      )}
    </>
  )
}
