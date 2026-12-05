import { diamond, local } from './drawing'

type Kind = 'house' | 'terrace' | 'tower' | 'school' | 'clock'
type BuildingProps = { w: number; d: number; h: number; kind: Kind; hue?: number }
const finishes = [
  ['#e4dfcc', '#b9b7a9', '#758981', '#506763'],
  ['#d5b69d', '#b99c89', '#8d7165', '#655958'],
  ['#e8d7ab', '#bfa881', '#5d8188', '#385e65'],
  ['#f1d5b8', '#c2a593', '#ad7160', '#814f47'],
]
function Facade({ width, h, kind, shadow }: { width: number; h: number; kind: Kind; shadow?: boolean }) {
  const cols = Math.max(2, Math.floor(width / 9))
  const floors = Math.max(1, Math.floor(h / 13))
  const bay = width / cols,
    level = h / floors
  return (
    <g>
      {Array.from({ length: floors }, (_, row) => (
        <g key={row}>
          {Array.from({ length: cols }, (_, col) => {
            const x = (col + 0.5) * bay - 2.4,
              y = -h + row * level + 3.5
            return (
              <g key={col}>
                <rect
                  x={x - 0.8}
                  y={y - 0.8}
                  width="6.3"
                  height="7.5"
                  fill={shadow ? '#a99d84' : '#f4e8c5'}
                />
                <rect
                  x={x}
                  y={y}
                  width="4.8"
                  height="5.8"
                  fill={(row + col) % 4 === 0 ? '#ffda93' : shadow ? '#45686c' : '#59818a'}
                />
                <path
                  d={`M${x + 0.7} ${y + 2}l3.5 -1.1 M${x + 2.5} ${y}v5.7`}
                  stroke="#d7e1ce"
                  strokeWidth=".55"
                />
                {kind === 'terrace' && row % 2 === 0 && (
                  <path d={`M${x - 1.3} ${y + 5.4}h7v2h-7z`} fill="#5a7869" />
                )}
              </g>
            )
          })}
          {floors > 1 && (
            <path d={`M0 ${-h + (row + 1) * level - 1}h${width}`} stroke="#4b4d37" opacity=".22" />
          )}
        </g>
      ))}
      {kind === 'tower' &&
        Array.from({ length: cols + 1 }, (_, i) => (
          <path
            key={i}
            d={`M${i * bay} 0v-${h}`}
            stroke={shadow ? '#bcbda0' : '#f3e5bf'}
            strokeWidth="1.15"
          />
        ))}
      {kind === 'terrace' && !shadow && (
        <g>
          <path d={`M1 -9h${width - 2}l-1.6 2H-1z`} fill="#527f70" />
          {Array.from({ length: Math.floor(width / 5) }, (_, i) => (
            <path key={i} d={`M${2 + i * 5} -9l-1.6 2`} stroke="#d7ce94" strokeWidth="2" />
          ))}
        </g>
      )}
      {!shadow && (
        <g>
          <rect x={width / 2 - 2.7} y="-8" width="5.4" height="8" rx=".7" fill="#476258" />
          <path d={`M${width / 2 - 4} -8.5h8`} stroke="#f6e5b9" strokeWidth="1.5" />
        </g>
      )}
    </g>
  )
}

export function Building({ w, d, h, kind, hue = 0 }: BuildingProps) {
  const [light, dark, roof, roofDark] = finishes[hue]
  const rise = kind === 'house' ? 10 : kind === 'school' ? 9 : 0
  return (
    <g>
      <polygon
        points={[
          local(0, d),
          local(w, d),
          local(w, 0),
          local(w + 12, 3),
          local(w + 12, d + 5),
          local(7, d + 6),
        ].join(' ')}
        fill="#324d3b"
        opacity=".26"
      />
      <g transform={`matrix(1 .5 0 1 ${-d} ${d / 2})`}>
        <rect y={-h} width={w} height={h} fill={light} />
        <Facade width={w} h={h} kind={kind} />
      </g>
      <g transform={`matrix(-1 .5 0 1 ${w} ${w / 2})`}>
        <rect y={-h} width={d} height={h} fill={dark} />
        <Facade width={d} h={h} kind={kind} shadow />
      </g>
      <polygon points={diamond(-1, -1, w + 2, d + 2, h)} fill={roof} stroke="#ede4c6" strokeWidth="1" />
      {rise ? (
        <g>
          <polygon
            points={[
              local(-2, -2, h),
              local(w + 2, -2, h),
              local(w + 2, d / 2, h + rise),
              local(-2, d / 2, h + rise),
            ].join(' ')}
            fill={roofDark}
          />
          <polygon
            points={[
              local(-2, d / 2, h + rise),
              local(w + 2, d / 2, h + rise),
              local(w + 2, d + 2, h),
              local(-2, d + 2, h),
            ].join(' ')}
            fill={roof}
          />
          <polygon
            points={[local(w, 0, h), local(w, d / 2, h + rise), local(w, d, h)].join(' ')}
            fill={dark}
          />
          {Array.from({ length: Math.floor(w / 5) }, (_, i) => (
            <path
              key={i}
              d={`M${local(i * 5 + 2, d / 2, h + rise)} L${local(i * 5 + 2, d + 1, h)}`}
              stroke={roofDark}
              opacity=".5"
              strokeWidth=".7"
            />
          ))}
          <path
            d={`M${local(-2, d / 2, h + rise)}L${local(w + 2, d / 2, h + rise)}`}
            stroke="#f1cfa2"
            strokeWidth="1.2"
          />
          <path d={`M${local(6, d / 2, h + rise)}v-5l3 1.5v5`} fill="#936c57" />
        </g>
      ) : (
        <g>
          <polygon points={diamond(2, 2, w - 4, d - 4, h + 0.3)} fill={roofDark} />
          <polygon points={diamond(3, 3, w - 6, d - 6, h + 0.3)} fill={roof} />
          {kind === 'tower' ? (
            <g transform={`translate(${local(w * 0.22, d * 0.22, h)})`}>
              <Building w={w * 0.57} d={d * 0.56} h={10} kind="terrace" hue={hue} />
            </g>
          ) : (
            <polygon
              points={diamond(3, 3, Math.max(3, w * 0.32), d * 0.5, h + 1)}
              fill="#385d65"
              stroke="#9abbad"
              strokeWidth=".8"
            />
          )}
        </g>
      )}
      {kind === 'clock' && (
        <g transform={`translate(${local(w / 2, d / 2, h)})`}>
          <ellipse rx="9" ry="4" cy="-.5" fill="#456f60" />
          <path d="M-8 -1q0 -10 5 -14l3 -5 3 6q6 5 5 13 -8 5 -16 0z" fill="#548c7e" />
          <path d="M-8 -1q0 -10 5 -14l3 -5q-4 10 -3 20z" fill="#88b4a0" />
          <path d="M0 -19v-5" stroke="#bfa35d" />
          <circle cy="-24" r="1.3" fill="#e1c276" />
        </g>
      )}
      {kind === 'clock' && (
        <g transform={`translate(${local(w / 2, d, h - 7)}) skewY(26.565)`}>
          <circle r="5" fill="#eee2b5" stroke="#467060" strokeWidth="1.3" />
          <path d="M0 -3v3l2 1" stroke="#2c5147" fill="none" />
        </g>
      )}
    </g>
  )
}

export function Station({ signed = true }: { signed?: boolean }) {
  const w = 74,
    d = 27,
    h = 16
  const arch = (u: number, i: number) =>
    local(u, (d * (1 - Math.cos((Math.PI * i) / 10))) / 2, h + 14 * Math.sin((Math.PI * i) / 10))
  return (
    <g>
      <polygon points={diamond(-4, -3, w + 8, d + 7, 1)} fill="#ddcba3" stroke="#8e947a" strokeWidth="1" />
      {[0, 14, 29, 44, 59, 74].map((u) => (
        <g key={u}>
          <path d={`M${local(u, d)}v-${h}M${local(u, 0)}v-${h}`} stroke="#375d58" strokeWidth="2.4" />
        </g>
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <polygon
          key={i}
          points={[arch(0, i), arch(w, i), arch(w, i + 1), arch(0, i + 1)].join(' ')}
          fill={
            [
              '#74a4a5',
              '#a9d5c9',
              '#d2e9d6',
              '#e6f0da',
              '#bbdaca',
              '#a4ccbe',
              '#92b9ac',
              '#80a99b',
              '#729b8e',
              '#659083',
            ][i]
          }
          stroke="#bcd9c6"
          strokeWidth=".5"
        />
      ))}
      {[0, 12, 24, 36, 48, 60, 74].map((u) => (
        <polyline
          key={u}
          points={Array.from({ length: 11 }, (_, i) => arch(u, i)).join(' ')}
          fill="none"
          stroke="#547f74"
          strokeWidth="1.2"
        />
      ))}
      <path d={`M${local(0, d, h)}L${local(w, d, h)}`} stroke="#e1c891" strokeWidth="2.5" />
      {signed && (
        <g transform={`translate(${local(18, d + 1, 12)}) skewY(26.565)`}>
          <rect width="36" height="7" rx=".8" fill="#295d55" />
          <text x="18" y="5.4" textAnchor="middle" fontSize="4.6" fill="#f8e7ba" letterSpacing=".6">
            TRANSIT
          </text>
        </g>
      )}
    </g>
  )
}

export function Tree({
  scale = 1,
  pine = false,
  tone = 0,
}: {
  scale?: number
  pine?: boolean
  tone?: number
}) {
  return <g transform={`scale(${scale})`}>
    <ellipse cx="7" cy="2" rx="12" ry="3.6" transform="rotate(14 7 2)" fill="#344535" opacity=".21"/>
    <path d="M0 1q.7 -8 -1 -17m1 8l-4 -8m4 5l4 -8" stroke="#736b57" fill="none" strokeWidth="1.3"/>
    <use href={`#canopy-${pine?3:tone%3}`}/>
  </g>
}

export function CanopyDefinitions() {
  return <defs>{Array.from({length:4},(_,variant)=>{
    // Offset overlapping foliage masses around the trunk, with highlights on the sunward side.
    const lobes=Array.from({length:27},(_,i)=>{
      const a=i*2.39996,r=Math.sqrt((i+.5)/27),n=Math.sin(i*47.2+variant)*.8
      const x=Math.cos(a)*r*(variant===3?5.6:8.3), y=-18+Math.sin(a)*r*(variant===3?13:8.4)
      return {x:x+(variant===1?2:0),y:y-variant*.8,r:2.7+(1+n)*1.5}
    }).sort((a,b)=>b.x+b.y-a.x-a.y)
    return <g key={variant} id={`canopy-${variant}`}>{lobes.map((l,i)=><g key={i}>
      <circle cx={l.x} cy={l.y} r={l.r} fill="url(#leaf-light)"/>
      <path d={`M${l.x-l.r*.6} ${l.y-l.r*.45}l1 -.65m.3 1.3l.9 -.4`} stroke="#c0c89a" opacity=".56" strokeWidth=".65"/>
    </g>)}</g>
  })}</defs>
}
