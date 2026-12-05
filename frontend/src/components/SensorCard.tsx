import { Activity, Ruler, Thermometer } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { baselineMs, stale, targetRise, validateFloodProxy, type ChannelName } from '../algorithms/sensing'
import type { Source } from '../data/scenario'
import type { useLiveLab } from '../hardware/useLiveLab'

const SensorChart = lazy(() => import('./SensorChart'))

export function Badge({ source }: { source: Source }) {
  return <span className={'badge ' + source}>{source.toUpperCase()}</span>
}

export function SensorCard({ name, station }: { name: ChannelName; station: ReturnType<typeof useLiveLab> }) {
  const { lab, now, dispatch, mode } = station
  const channel = lab[name]
  const heat = name === 'tempC'
  const unit = heat ? '°C' : 'mm'
  const title = heat ? 'Temperature' : 'Distance to target'
  const running = lab.overrides[name] || ['usb', 'generator', 'replay'].includes(mode)
  const expired = (running || channel.history.length > 0) && stale(channel, now)
  const value = expired ? null : channel.history.at(-1)?.value ?? null
  const rise = targetRise(channel.reference, value)
  const status = expired ? 'STALE' : !running ? 'Idle' : value === null ? 'Awaiting data' : 'Receiving'
  const color = heat ? '#d3eb8a' : '#82d9d0'
  const format = (n: number | null) => n === null ? '—' : n.toFixed(heat ? 1 : 0)
  const calibration = channel.calibration
  const floodValidation = !heat ? validateFloodProxy(channel.reference, channel.samples, 50, { previouslyClosed: channel.floodClosed }) : null

  return <article className="sensor" aria-label={title}>
    <header className="sensor-head">
      <span className={'sensor-icon ' + (heat ? 'heat' : 'range')}>{heat ? <Thermometer/> : <Ruler/>}</span>
      <div><h2>{title}</h2><small>{heat ? 'BMP / BME280' : 'VL53L0X'}</small></div>
      <Badge source={channel.source}/>
    </header>
    <div className="reading"><strong>{format(value)}</strong><span>{unit}</span>
      <small className={expired ? 'stale' : ''}>{status}</small></div>
    {heat && channel.reference !== null && value !== null && <p className="baseline-delta">Change from baseline <b>{(value - channel.reference).toFixed(1)} °C</b></p>}
    <div className="chart" aria-label={title + ' recent history, ' + channel.source}>
      {channel.history.some(point => point.value !== null)
        ? <Suspense fallback={<span className="empty-chart">Loading chart…</span>}>
          <SensorChart history={channel.history} color={color}/>
        </Suspense>
        : <span className="empty-chart"><Activity size={18}/> Waiting for samples</span>}
    </div>
    <small className="chart-note">{heat ? 'Mean' : 'Median'} of the last five valid readings · 200-point history</small>
    <div className="calibration">
      <div><h3>{heat ? 'Ambient baseline' : 'Reference distance'}</h3>
        <span>{format(channel.reference)} {unit} <Badge source={channel.source}/></span></div>
      <button disabled={!running || expired || value === null || calibration !== null}
        onClick={() => dispatch({ type: 'calibrate', name, now: performance.now() })}>
        {calibration ? (heat ? `Capturing · ${Math.max(0, Math.ceil((baselineMs - now + calibration.start) / 1000))} s` :
          `Capturing · ${calibration.samples.length}/20`) : heat ? 'Capture 30 s' : 'Capture 20 samples'}
      </button>
    </div>
    <p className="hint">{channel.captureInterrupted ? 'Capture interrupted. Restart when readings resume.' :
      heat ? 'Capture at room temperature before warming the sensor.' : 'Hold the target at its starting height during capture.'}</p>
    {!heat && <p className="depth">Target rise <b>{format(rise)} mm</b> <Badge source={channel.source}/><br/>
      <small>Validation: <b>{expired ? 'STALE' : floodValidation?.status}</b></small><br/>
      <small>A dry target represents <Badge source="simulated"/> flood depth.</small></p>}
    <div className="override">
      <label><input type="checkbox" checked={lab.overrides[name]}
        onChange={event => dispatch({ type: 'override', name, enabled: event.target.checked, now: performance.now() })}/>
        Simulate {heat ? 'temperature' : 'distance'}</label>
      {lab.overrides[name] && <div className="slider">
        <input aria-label={'Simulated ' + title.toLowerCase()} type="range" min={heat ? -10 : 10} max={heat ? 60 : 500}
          step={heat ? 0.1 : 1} value={lab.sliders[name]}
          onChange={event => dispatch({ type: 'slider', name, value: event.target.valueAsNumber })}/>
        <output>{lab.sliders[name]} {unit}</output> <Badge source="simulated"/>
      </div>}
    </div>
  </article>
}
