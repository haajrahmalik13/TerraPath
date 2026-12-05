import { memo, type ReactNode } from 'react'
import { Atrium, Terraces } from './UrbanFabric'
import { Building, Station, Tree } from './Architecture'
import { at, diamond, paving, trail } from './drawing'
import { plane, xy } from './geometry'

export const Ground = memo(function Ground() {
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id="grass" x2=".8" y2="1">
          <stop stopColor="#c8ce91" />
          <stop offset="1" stopColor="#9fb57f" />
        </linearGradient>
        <linearGradient id="river" x1="0" x2="1" y2="1">
          <stop stopColor="#659f92" />
          <stop offset=".45" stopColor="#66b1a6" />
          <stop offset="1" stopColor="#86c5b1" />
        </linearGradient>
        <pattern id="lawn" width="17" height="11" patternUnits="userSpaceOnUse">
          <path d="M2 6l2 -1m8 4l1 -1" stroke="#71986c" opacity=".26" />
        </pattern>
      </defs>
      <polygon points={plane(0, 0, 405, 312)} fill="url(#grass)" stroke="#c8c49b" strokeWidth="2" />
      <polygon points={plane(0, 0, 405, 312)} fill="url(#lawn)" />
      {paving(0, 263, 405, 3, '#d4bf92')}
      {paving(0, 266, 405, 4, '#7e8b72')}
      {paving(0, 270, 405, 42, 'url(#river)')}
      {Array.from({ length: 58 }, (_, i) =>
        at(
          (i * 43) % 397,
          274 + ((i * 11) % 34),
          <path d="M-3 0q3 1.5 8 -1" stroke="#c7e4ce" opacity=".65" fill="none" />,
          i,
        ),
      )}
      {paving(0, 258, 405, 5, '#ddd8bc')}
      {paving(0,251,405,5,'#78988b')}
      <path d={`M${xy(0,253.5)}L${xy(405,253.5)}`} stroke="#e8ecce" strokeWidth=".65" strokeDasharray="3 6"/>
      {[82,145,214,276].map(u=><g key={u}><polygon points={plane(u,237,27,4)} fill="#748664"/>
        <polygon points={plane(u+2,238,22,1.3)} fill="#90afa0"/></g>)}
      {trail(
        [
          [18, 244],
          [84, 244],
          [112, 233],
          [232, 233],
          [270, 241],
          [397, 241],
        ],
        4.5,
        '#ded2ac',
      )}
      {trail(
        [
          [290, 92],
          [305, 106],
          [305, 191],
          [322, 206],
          [383, 206],
        ],
        5,
        '#e4d8ad',
      )}
      {trail(
        [
          [263, 208],
          [283, 220],
          [329, 220],
          [348, 200],
          [367, 184],
          [383, 184],
        ],
        4,
        '#e9dab3',
      )}
      {trail(
        [
          [18, 110],
          [31, 123],
          [31, 185],
          [58, 210],
        ],
        3.5,
        '#e6d8ac',
      )}
      {trail(
        [
          [154, 146],
          [163, 138],
          [177, 138],
          [185, 130],
        ],
        4.6,
        '#eadeb7',
      )}
      {trail(
        [
          [92, 150],
          [95, 161],
          [106, 170],
          [120, 175],
          [147, 174],
          [167, 168],
          [180, 159],
        ],
        3.2,
        '#d9cda3',
      )}
      {trail(
        [
          [117, 173],
          [124, 158],
          [130, 152],
        ],
        2.2,
        '#ded4b1',
      )}
      {at(
        131,
        154,
        <g transform="scale(1 .52)">
          <circle r="13" fill="#8c9d75" />
          <circle r="11" fill="#ded2aa" />
          <circle r="8" fill="#7eac98" stroke="#ebe0bb" strokeWidth="1.8" />
          <circle r="3.5" fill="#d7dec0" />
        </g>,
      )}
      {paving(179, 102, 65, 42, 'url(#permeable)')}
      {paving(204, 149, 31, 15, '#8fae90')}
      <polygon points={plane(205, 150, 29, 13)} fill="none" stroke="#e9e4bd" strokeWidth=".8" />
      {trail(
        [
          [219, 150],
          [219, 163],
        ],
        0.8,
        '#e9e4bd',
      )}
      {paving(0, 10, 405, 13, '#9a9d88')}
      {Array.from({ length: 81 }, (_, i) => (
        <path key={i} d={`M${xy(i * 5, 11)}L${xy(i * 5, 22)}`} stroke="#6f776d" strokeWidth="1.7" />
      ))}
      {[13, 20].map((v) => (
        <path key={v} d={`M${xy(0, v)}L${xy(405, v)}`} stroke="#d6dbcd" strokeWidth="1.7" />
      ))}
      {paving(251, 28, 109, 50, '#d5d4ae')}
      {at(
        340,
        151,
        <g transform="scale(1 .54) rotate(30)">
          <path
            d="M-31 -3q-11 -18 8 -26 12 -6 26 2 9 5 19 3 19 -3 19 12 2 13 -15 20 -15 8 -34 2z"
            fill="#7a9e78"
            stroke="#d5cb98"
            strokeWidth="5"
          />
          <path
            d="M-30 -4q-7 -18 10 -22 11 -5 25 2 8 4 18 3 16 -2 15 10 1 12 -15 18 -14 6 -29 2z"
            fill="#70aea0"
          />
          <path d="M-22 -12q7 3 15 0m11 14q8 2 14 -2" fill="none" stroke="#d4e1c3" strokeWidth="1.6" />
        </g>,
      )}
      {[37, 122, 216, 291, 365].map((u) =>
        at(
          u,
          268,
          <g>
            <polygon points={diamond(0, 0, 12, 13, 1)} fill="#ab9576" />
            {[1, 4, 7, 10].map((i) => (
              <path key={i} d={`M${i} ${i / 2 - 1}l-12 6`} stroke="#c6b294" strokeWidth="1" />
            ))}
          </g>,
          u,
        ),
      )}
      {at(
        152,
        293,
        <g transform="rotate(24)">
          <path d="M-14 -1q9 -7 26 -2l5 2q-14 7 -29 3z" fill="#4b7a71" />
          <path d="M-15 -3q11 -7 28 -2l4 2q-15 6 -32 2z" fill="#e4d5a8" />
          <path d="M-6 -5h13l-2 -4h-10z" fill="#be8060" />
        </g>,
      )}
    </g>
  )
})

function Lamp() {
  return (
    <g>
      <ellipse rx="2.3" ry="1" fill="#718671" />
      <path d="M0 0v-12q0 -3 3 -3" fill="none" stroke="#45645b" strokeWidth="1.25" />
      <ellipse cx="3" cy="-14.5" rx="1.7" ry="1.1" fill="#f5dc9f" />
    </g>
  )
}

export const Neighbourhood = memo(function Neighbourhood() {
  const objects: { depth: number; element: ReactNode }[] = []
  function put(u: number, v: number, element: ReactNode, extent = 0) {
    objects.push({ depth: u + v + extent, element: at(u, v, element, objects.length) })
  }
  function block(
    u: number,
    v: number,
    w: number,
    d: number,
    h: number,
    kind: Parameters<typeof Building>[0]['kind'],
    hue: number,
  ) {
    put(u, v, <Building {...{ w, d, h, kind, hue }} />, w + d)
  }
  function tree(u: number, v: number, s: number, i: number) {
    put(u, v, <Tree scale={s} tone={i} pine={i % 4 === 0} />)
  }
  // Mixed rooflines on the rear ridge: brick walk-ups and an art-deco corner tower.
  put(9,31,<Terraces w={42} d={22} h={37}/>,64)
  put(68,42,<Atrium width={21} height={67} stepped/>,27)
  put(88,30,<Terraces w={27} d={23} h={44}/>,50)
  put(144,42,<Atrium width={24} height={82}/>,32)
  put(174,38,<Terraces w={39} d={23} h={43}/>,62)
  block(220,40,22,17,19,'house',0)
  // Station hall, platform and a local train on the independent rail alignment.
  put(263, 37, <Station />, 99)
  for (let i = 0; i < 3; i++)
    put(
      248 + i * 29,
      14,
      <g className="district-train">
        <polygon points={diamond(0, 0, 27, 8, 7)} fill="#f4e5c8" />
        <path d="M-8 -3l27 13.5v5L-8 2z" fill="#528981" stroke="#3f6a61" strokeWidth=".7" />
        {[0, 1, 2, 3].map((j) => (
          <path key={j} d={`M${-6 + j * 6} ${-2 + j * 3}l4 2v2l-4 -2z`} fill="#c2d8c9" />
        ))}
      </g>,
      37,
    )
  // The school wraps a paved courtyard and has its own clock tower and entrance.
  block(183, 105, 51, 17, 21, 'school', 1)
  block(227, 122, 14, 17, 17, 'school', 1)
  block(180, 119, 15, 14, 32, 'clock', 0)
  put(
    187,
    126,
    <g>
      <path d="M0 -32v-14" stroke="#e9e1be" />
      <path className="district-flag" d="M0 -46l9 1 -2 2 2 2 -9 -1z" fill="#bd795c" />
    </g>,
    25,
  )
  // Arcaded school entrance facing the junction.
  put(
    165,
    139,
    <g>
      <polygon points={diamond(-2, -2, 22, 10, 1)} fill="#e7dbba" />
      {[0, 8, 16].map((n) => (
        <g key={n} transform={`translate(${n} ${n * 0.5})`}>
          <path d="M0 0v-10l2 .8v10z" fill="#ccc5a2" />
          <path d="M1 -8q4 -5 8 4v-3q-4 -8 -8 -4z" fill="#efdfbb" />
        </g>
      ))}
      <polygon points={diamond(-2, -5, 22, 8, 12)} fill="#b5785d" stroke="#dfc998" strokeWidth=".8" />
    </g>,
    27,
  )
  // Quayside homes, pocket gardens and neighbourhood shops.
  ;[
    [9, 112],
    [11, 143],
    [10, 174],
    [14, 215],
    [57, 224],
    [92, 224],
    [129, 224],
    [169, 224],
    [203, 224],
  ].forEach(([u, v], i) => {
    if(i===1 || i===5 || i===8) put(u,v,<Terraces w={26} d={17} h={i===5?26:20}/>,43)
    else block(u, v, i % 3 === 0 ? 24 : 20, 15, 16 + (i % 3) * 3, 'house', i % 4)
  })
  block(306, 34, 24, 20, 23, 'terrace', 2)
  block(359, 34, 20, 19, 21, 'house', 0)
  block(363, 66, 24, 22, 26, 'terrace', 1)
  block(112, 104, 21, 14, 19, 'house', 0)
  // Protected quay cycleway, bioswales and transit furniture.
  put(237,224,<Terraces w={27} d={17} h={20}/>,44)
  put(302,105,<g><polygon points={diamond(0,0,15,5,0)} fill="#c6c9b4"/>
    <path d="M-4 2v-11l14 7v10z" fill="#9dbbb4" fillOpacity=".68" stroke="#556a64" strokeWidth=".7"/>
    <polygon points={diamond(-1,-1,17,7,10)} fill="url(#solar-cells)" stroke="#bfc7bb" strokeWidth=".8"/></g>,18)
  for(const [u,v] of [[66,80],[253,201],[269,98]])put(u,v,<g><path d="M0 0v-11" stroke="#475b54" strokeWidth="1"/>
    <rect x="-1.3" y="-13" width="2.8" height="4.8" rx=".7" fill="#30453f"/><circle cy="-10" r=".75" fill="#d5a671"/></g>)
  // Planted verges, promenade benches and an open-sided bandstand.
  for (let i = 0; i < 14; i++) {
    const u = 25 + i * 26,
      v = 253
    put(
      u,
      v,
      <g>
        <polygon points={diamond(0, 0, 10, 3, 1)} fill="#769063" />
        {[1, 3, 5, 7, 9].map((n, j) => (
          <circle key={n} cx={n - 1} cy={n * 0.5 - 0.8} r="1.1" fill={j % 2 ? '#e7bd79' : '#c88d79'} />
        ))}
      </g>,
      10,
    )
  }
  for (const [u, v] of [
    [91, 153],
    [121, 176],
    [293, 216],
    [374, 185],
    [219, 255],
    [74, 255],
  ]) {
    put(
      u,
      v,
      <g>
        <path d="M-4 0v-3m8 7v-3" stroke="#58675b" strokeWidth="1.3" />
        <polygon points={diamond(-3, -1, 10, 3, 3)} fill="#ab815c" />
        <path d="M-2 -6l10 5v2l-10 -5z" fill="#be9369" />
      </g>,
      10,
    )
  }
  put(
    311,
    171,
    <g>
      <ellipse rx="14" ry="6.5" fill="#cfbb92" />
      <ellipse cy="-2" rx="13" ry="5.5" fill="#ebe0b8" />
      {[-9, -3, 4, 10].map((x, i) => (
        <path key={x} d={`M${x} ${i === 0 || i === 3 ? -2 : 1}v-14`} stroke="#ece1bc" strokeWidth="1.6" />
      ))}
      <path d="M-15 -15l8 -9 7 -4 8 5 7 8 -14 5z" fill="#668576" stroke="#c4c7a1" strokeWidth=".8" />
      <path d="M-15 -15l15 -13 -4 16z" fill="#8ca58a" />
      <circle cy="-29" r="1.7" fill="#d7b978" />
    </g>,
    7,
  )
  // A park conservatory and a timber viewing pavilion at the water.
  put(
    332,
    224,
    <g transform="scale(.47)">
      <Station signed={false} />
    </g>,
    45,
  )
  put(
    296,
    246,
    <g>
      <path d="M-6 -2v-12m12 12v-12" stroke="#8e7558" strokeWidth="2" />
      <path d="M-11 -13l10 -10 12 10 -10 5z" fill="#5a8477" stroke="#b0c19a" />
    </g>,
  )
  ;[
    [9, 68],
    [21, 72],
    [38, 76],
    [82, 68],
    [100, 71],
    [154, 67],
    [175, 68],
    [223, 70],
    [244, 71],
    [12, 97],
    [24, 101],
    [41, 108],
    [43, 135],
    [45, 163],
    [41, 191],
    [9, 202],
    [37, 218],
    [9, 246],
    [75, 191],
    [90, 186],
    [115, 182],
    [131, 186],
    [156, 189],
    [175, 193],
    [196, 193],
    [212, 192],
    [76, 245],
    [113, 246],
    [151, 247],
    [185, 245],
    [240, 241],
    [261, 245],
    [282, 242],
    [317, 242],
    [365, 242],
    [389, 248],
    [283, 108],
    [285, 125],
    [284, 146],
    [285, 170],
    [281, 190],
    [300, 196],
    [321, 188],
    [342, 193],
    [365, 192],
    [389, 193],
    [315, 120],
    [332, 119],
    [347, 111],
    [370, 126],
    [382, 139],
    [381, 162],
    [386, 176],
    [386, 102],
    [370, 94],
    [345, 69],
    [357, 74],
    [389, 53],
    [390, 36],
    [243, 37],
    [258, 181],
  ].forEach(([u, v], i) => tree(u, v, 0.67 + (i % 4) * 0.105, i))
  ;[
    [47, 121],
    [70, 166],
    [103, 200],
    [173, 199],
    [216, 219],
    [253, 149],
    [275, 110],
    [101, 77],
    [202, 77],
    [357, 257],
    [200, 257],
    [88, 257],
  ].forEach(([u, v]) => put(u, v, <Lamp />))
  return (
    <g aria-hidden="true" pointerEvents="none">
      {objects.sort((a, b) => a.depth - b.depth).map((x) => x.element)}
    </g>
  )
})
