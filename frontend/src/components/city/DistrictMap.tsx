import { useDistrictCamera } from './useDistrictCamera'
import { UrbanContext } from './UrbanFabric'
import { CanopyDefinitions } from './Architecture'
import { edgeCost } from '../../algorithms/routing'
import { useRef, useState, type CSSProperties } from 'react'
import { Compass, Maximize, Minus, Plus, SlidersHorizontal } from 'lucide-react'
import { closed, unknown, type Street, type districtRoutes } from '../../algorithms/explorer'
import { projects, model } from '../../data/scenario'
import { Ground, Neighbourhood } from './Scenery'
import { nodes, pathFor, project, streetNames } from './geometry'

type Props = {
  streets: Street[]
  routes: ReturnType<typeof districtRoutes>
  destination: string
  selected: string
  edit: () => void
  select: (id: string) => void
  travel: (id: string) => void
  investments?: string[]
}
function Traveller({ path, cycle, index }: { path: string; cycle: boolean; index: number }) {
  const style: CSSProperties = {
    offsetPath: `path('${path}')`,
    animationDuration: (cycle ? 13 : 26) + index + 's',
    animationDelay: -index * 3 - 2 + 's',
    offsetRotate: '0deg',
  }
  return (
    <g className="district-traveller" style={style} pointerEvents="none">
      <g transform="translate(0 4)">
        <ellipse cx="1.2" rx={cycle ? 4 : 2.4} ry="1.1" fill="#26463c" opacity=".45" />
        {cycle && (
          <g fill="none" strokeWidth=".85">
            <g stroke="#28483e">
              <circle cx="-2.8" cy="-1.3" r="1.8" />
              <circle cx="2.9" cy="-1.3" r="1.8" />
            </g>
            <path d="M-2.8 -1.3l2 -3 1.3 2.5 2.4 .5" stroke="#ddaf67" />
          </g>
        )}
        <path d="M-1 -4l-1 3m2 -3l1.1 3" stroke="#334c49" strokeWidth="1.1" />
        <path d="M-.5 -7l-.6 3.3 2 .5.1 -3.3z" fill={cycle ? '#f0b46c' : '#d4d6a6'} />
        <circle cy="-7.8" r="1.35" fill="#ba8466" />
      </g>
    </g>
  )
}
export function DistrictMap({ streets, routes, destination, selected, select, travel, edit, investments = [] }: Props) {
  const {svg, overview, moved, command}=useDistrictCamera()
  const viewport=useRef<HTMLDivElement>(null)
  const [inspect,setInspect]=useState(false)
  const [wheel,setWheel]=useState('auto')
  const street=streets.find(s=>s.id===selected)!
  function choose(id:string){ select(id);setInspect(true) }
  async function fullscreen(){if(document.fullscreenElement)await document.exitFullscreen();else await viewport.current?.requestFullscreen()}
  const routePath = routes.adjusted && pathFor(routes.adjusted.nodes)
  return (
    <div className="district-viewport" ref={viewport}>
      <div className="scene-heading">
        <span className="scene-mark" />
        <span>Alderwick district</span>
      </div>
      <div className="map-compass" title="Isometric district view">
        <Compass size={21} />
      </div>
      <svg
        className="district-svg"
        ref={svg}
        tabIndex={0} data-wheel={wheel} onKeyDown={e=>{if(e.key.toLowerCase()==="f"&&!e.metaKey&&!e.ctrlKey){e.preventDefault();void fullscreen()}}}
        role="group"
        aria-label="Interactive isometric district"
      >
        <defs>
          <pattern
            id="closed-hatch"
            width="9"
            height="9"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(30)"
          >
            <rect width="9" height="9" fill="#2989a4" />
            <rect width="2.5" height="9" fill="#91d3d6" />
          </pattern>
          <linearGradient id="heat-road">
            <stop stopColor="#da8256" />
            <stop offset=".5" stopColor="#eea45b" />
            <stop offset="1" stopColor="#d57950" />
          </linearGradient>
        </defs>
        <CanopyDefinitions/><UrbanContext/><Ground />
        <g strokeLinecap="round" strokeLinejoin="round">
          {[
            ['#819075', 20],
            ['#ded2ac', 18],
            ['#6d7d70', 11.5],
          ].map(([color, width]) => (
            <g key={color} fill="none" stroke={String(color)} strokeWidth={width}>
              {streets.map((s) => (
                <path key={s.id} d={pathFor([s.a, s.b])} />
              ))}
            </g>
          ))}
          {streets.map((s) => {
            const [a, b] = [project(...nodes[s.a]), project(...nodes[s.b])]
            const dx = b[0] - a[0],
              dy = b[1] - a[1],
              angle = (Math.atan2(dy, dx) * 180) / Math.PI
            return (
              <g
                key={s.id}
                transform={`translate(${a[0] + dx * 0.12} ${a[1] + dy * 0.12}) rotate(${angle})`}
                fill="#d7d8ba"
              >
                {[-3, 0, 3].map((x) => (
                  <rect key={x} x={x} y="-4" width="1.5" height="8" />
                ))}
              </g>
            )
          })}
          {streets.map((s) => {
            const p = pathFor([s.a, s.b]),
              hot = Math.max(0, (s.tempC ?? 0) - model.heatThresholdC)
            return (
              <g key={s.id} data-street={s.id} data-closed={closed(s)} data-unknown={unknown(s)} fill="none">
                <path
                  d={p}
                  className="street-condition"
                  stroke="url(#heat-road)"
                  strokeWidth="10"
                  opacity={Math.min(0.98, hot * 0.12)}
                />
                <path d={p} stroke="#c5ceaf" strokeWidth="1" strokeDasharray="4 7" />
                {hot > 0 && !closed(s) && (
                  <path
                    className="heat-shimmer"
                    d={p}
                    stroke="#ffe1a0"
                    strokeWidth="3"
                    strokeDasharray="2 13"
                    opacity=".7"
                  />
                )}
                {(s.depthMm ?? 0) > 0 && (
                  <g>
                    <path
                      d={p}
                      stroke={closed(s) ? 'url(#closed-hatch)' : '#67b4c5'}
                      strokeWidth={closed(s) ? 11 : 3 + (6 * s.depthMm!) / 50}
                    />
                    <path
                      className="flood-flow"
                      d={p}
                      stroke="#d2f7ec"
                      strokeWidth="1.6"
                      strokeDasharray="5 13"
                    />
                  </g>
                )}
                {unknown(s) && !closed(s) && (
                  <path d={p} stroke="#dfc6a1" strokeWidth="7" strokeDasharray="2 7" />
                )}
                {s.id === selected && <path d={p} stroke="#fff4c7" strokeWidth="16" opacity=".14" />}
              </g>
            )
          })}
          <path
            className="reference-line"
            d={pathFor(routes.reference.nodes)}
            transform="translate(0 -3.6)"
            fill="none"
            stroke="#f5f2d4"
            strokeWidth="2.5"
            strokeDasharray="5 5"
          />
          {routePath && (
            <g key={routePath} fill="none" className="route-layer">
              <path d={routePath} stroke="#acff7c" strokeWidth="11" opacity=".32" />
              <path d={routePath} stroke="#466a38" strokeWidth="5.5" />
              <path className="route-draw" d={routePath} pathLength="1" stroke="#e7ff82" strokeWidth="3.6" />
              <circle
                className="route-pulse"
                r="3.5"
                fill="white"
                stroke="#a4d745"
                strokeWidth="2"
                style={{ offsetPath: `path('${routePath}')` }}
              />
            </g>
          )}
        </g>
        {streets.map(
          (s, i) =>
            !closed(s) &&
            !unknown(s) && <Traveller key={s.id} index={i} cycle={i % 2 === 1} path={pathFor([s.a, s.b])} />,
        )}
        <g pointerEvents="none">
          {streets.map((s) => {
            const [a, b] = [project(...nodes[s.a]), project(...nodes[s.b])]
            const x = a[0] + 0.62 * (b[0] - a[0]),
              y = a[1] + 0.62 * (b[1] - a[1])
            if (closed(s))
              return (
                <g key={s.id} transform={`translate(${x} ${y})`}>
                  <ellipse
                    className="water-ring"
                    rx="6"
                    ry="2.1"
                    fill="none"
                    stroke="#daffff"
                    strokeWidth="1"
                  />
                </g>
              )
            if (s.tempC !== null && s.tempC > model.heatThresholdC)
              return (
                <g key={s.id} transform={`translate(${x} ${y})`}>
                  <g className="heat-air" fill="none" stroke="#ffd095" strokeWidth="1.5">
                    <path d="M-3 0q3 -4 0 -7t1 -7M3 2q3 -3 0 -6t1 -6" />
                  </g>
                </g>
              )
            return null
          })}
        </g>
        <Neighbourhood />
        {investments.includes('Shade') && <g className="investment-shade" pointerEvents="none">
          {[-18, -4, 10, 24, 38].map((x, i) => <g key={x} transform={`translate(${project(58 + x, 87 + x * .1).join(' ')})`}><ellipse cy="-7" rx="10" ry="3" fill="#789a5d" opacity=".28"/><circle cy="-13" r={5 + i % 2} fill="#527c59"/><circle cx="-3" cy="-16" r="3" fill="#94ad72"/></g>)}
          <path d={pathFor(['A','B'])} stroke="#9fca72" strokeWidth="18" opacity=".16" strokeLinecap="round" />
        </g>}
        {investments.includes('Drain') && <g className="investment-drain" pointerEvents="none">
          <path d={pathFor(['B','T'])} stroke="#78a996" strokeWidth="13" opacity=".35" strokeDasharray="2 5" />
          {[.25,.5,.75].map((ratio) => { const a=project(...nodes.B),b=project(...nodes.T);return <g key={ratio} transform={`translate(${a[0]+(b[0]-a[0])*ratio} ${a[1]+(b[1]-a[1])*ratio})`}><ellipse rx="5" ry="2" fill="#4b7d70"/><path d="M-3 0h6M0 -2v4" stroke="#d1e2c4" strokeWidth=".8"/></g>})}
        </g>}
        {routePath && <Traveller path={routePath} cycle index={2}/>}
        {streets.map(s=>{const a=project(...nodes[s.a]),b=project(...nodes[s.b]);const hot=s.tempC!==null&&s.tempC>model.heatThresholdC
          if(!hot&&!closed(s))return null
          const label=closed(s)?'⚠ '+s.depthMm?.toFixed(0)+' mm · MODEL':s.tempC?.toFixed(1)+'° · '+s.heatSource.toUpperCase()
          return <g key={s.id} pointerEvents="none" transform={`translate(${(a[0]+b[0])/2} ${(a[1]+b[1])/2})`}>
            {closed(s)&&<path d="M-7 4l14 -7" stroke="white" strokeWidth="4"/>}{closed(s)&&<path d="M-7 4l14 -7" stroke="#b14b40" strokeWidth="4" strokeDasharray="3 3"/>}
            <rect x="-30" y="-17" width="60" height="10" rx="2" fill={closed(s)?'#773f39':'#805329'}/><text y="-10" textAnchor="middle" fill="white" fontSize="6.4">{label}</text></g>})}
        {[['T',280,49,38],['S',204,119,23]].map(([id,u,v,r])=><ellipse key={id} cx={project(+u,+v)[0]} cy={project(+u,+v)[1]-15} rx={+r} ry="13" className="building-hit" onClick={()=>{if(!moved.current)travel(String(id))}}><title>{id==='T'?'Transit station':'School campus'}</title></ellipse>)}
        {streets.map((s) => (
          <path
            key={s.id}
            d={pathFor([s.a, s.b])}
            strokeWidth="18"
            stroke="transparent"
            fill="none"
            className="street-hit"
            role="button"
            tabIndex={0}
            aria-label={`Inspect ${streetNames[s.id]} (${s.id})`}
            onClick={() => {
              if (!moved.current) choose(s.id)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                choose(s.id)
              }
            }}
          >
            <title>
              {streetNames[s.id]} · {s.id}
            </title>
          </path>
        ))}
        {['B', 'C', 'A', 'S', 'T'].map((id) => {
          const [x, y] = project(...nodes[id]),
            name = ({ A: 'Homes', S: 'School', T: 'Transit' } as Record<string, string>)[id]
          const action = () => {
            if (id === 'S' || id === 'T') travel(id)
            else if (id === 'A') select('A-B')
          }
          return (
            <g
              key={id}
              transform={`translate(${x} ${y})`}
              className={name ? 'district-pin' : ''}
              role={name ? 'button' : undefined}
              tabIndex={name ? 0 : undefined}
              aria-label={id === 'A' ? 'Inspect homes street' : name ? 'Route to ' + name : undefined}
              onClick={() => {
                if (!moved.current) action()
              }}
              onKeyDown={(e) => {
                if (name && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  action()
                }
              }}
            >
              <circle
                r={name ? 4.2 : 3}
                fill={id === destination ? '#d7f289' : '#f2e7c5'}
                stroke="#31554a"
                strokeWidth="1.5"
              />
              {name && (
                <g
                  transform={
                    id === 'A' ? 'translate(-26 -22)' : id === 'S' ? 'translate(0 -23)' : 'translate(24 -23)'
                  }
                >
                  <path
                    d={id === 'A' ? 'M8 7l17 14' : id === 'T' ? 'M-8 7l-15 15' : 'M0 7v15'}
                    stroke="#244d43"
                    strokeWidth="1.6"
                  />
                  <rect
                    x="-24"
                    y="-8"
                    width="48"
                    height="16"
                    rx="6"
                    fill={id === destination ? '#d8ee94' : '#244d43'}
                    stroke="#eff3cd"
                    strokeOpacity=".75"
                  />
                  <text
                    y="3.3"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="650"
                    fill={id === destination ? '#264b39' : '#fff4d8'}
                  >
                    {name}
                  </text>
                </g>
              )}
            </g>
          )
        })}
      </svg>
      <button className="map-selection" onClick={()=>setInspect(!inspect)} aria-label={`Edit selected street ${selected}`}>
        <SlidersHorizontal size={13} />
        {selected} · {streetNames[selected]}
      </button>
      {inspect&&<aside className="map-inspection"><button aria-label="Close inspector" onClick={()=>setInspect(false)}>×</button><strong>{streetNames[selected]} · {selected}</strong>
        <p>{street.tempC?.toFixed(1)??'—'} °C · {street.heatSource.toUpperCase()} {street.heatStatus} <br/>{street.depthMm?.toFixed(0)??'—'} mm modeled · {street.floodSource.toUpperCase()} {street.floodStatus}</p>
        <p>{street.lengthM} m · {closed(street)?'Excluded: flood closure':unknown(street)?'Excluded: missing current reading':edgeCost({...street,tempC:street.tempC!,depthMm:street.depthMm!}).toFixed(1)+' equivalent m'}</p>
        <p>Intervention · {projects.find(p=>p.edgeId===selected)?.id??'None proposed'}</p><button onClick={async()=>{if(document.fullscreenElement)await document.exitFullscreen();edit()}}>Inspect controls</button></aside>}
      <details className="camera-guide"><summary>Camera controls</summary><p>Wheel or pinch to zoom. Drag or scroll with two fingers to pan. Double-click to focus. Use WASD or arrows, + / −, R to reset and F for fullscreen.</p><label>Wheel behavior <select value={wheel} onChange={e=>setWheel(e.target.value)}><option value="auto">Automatic</option><option value="zoom">Zoom</option><option value="pan">Pan</option></select></label></details>
      <svg className="overview" viewBox="0 -30 865 560" aria-label="District camera overview"><rect width="865" height="530" fill="#688679"/>{streets.map(s=><path key={s.id} d={pathFor([s.a,s.b])} fill="none" stroke="#efe9c9" strokeWidth="12"/>)}<rect ref={overview} fill="none" stroke="#d9ff87" strokeWidth="12"/></svg>
      <div className="map-tools">
        <button aria-label="Zoom out" onClick={()=>command('out')}><Minus/></button><button aria-label="Zoom in" onClick={()=>command('in')}><Plus/></button>
        <button aria-label="Fit district" onClick={()=>command('fit')}><Maximize/></button><button onClick={()=>void fullscreen()}>Fullscreen</button>
      </div></div>)
}
