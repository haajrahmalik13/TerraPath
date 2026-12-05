import { memo } from 'react'
import { at, diamond, local } from './drawing'
import { plane } from './geometry'

// A continuous glazing skin follows an elliptical floor plate. Setbacks expose planted terraces.
export function Atrium({ width, height, stepped=false }: {width:number;height:number;stepped?:boolean}) {
  const ry=width*.4, floors=Math.round(height/7)
  const radius=(i:number)=>width*(stepped ? 1-.12*Math.floor(i/4) : .94+.06*Math.cos(i/floors*Math.PI))
  return <g>
    <path d={`M${-width} 2 Q0 ${ry*1.8} ${width} 0 l${height*.49} ${height*.17} q${-width} ${ry*1.6} ${-2*width} 0z`} fill="#283e33" opacity=".22"/>
    {Array.from({length:floors},(_,i)=>{const r=radius(i),y=-height*i/floors,top=y-height/floors,d=ry*r/width
      return <g key={i}>
        <ellipse cx="0" cy={y} rx={r+1} ry={d+1} fill="#d9d8c1"/>
        <path d={`M${-r} ${y}v${top-y}a${r} ${d} 0 0 1 ${2*r} 0v${y-top}a${r} ${d} 0 0 1 ${-2*r} 0`} fill="url(#urban-glass)"/>
        {Array.from({length:13},(_,j)=>{const a=(j+.5)*Math.PI/13,x=r*Math.cos(a),v=d*Math.sin(a)
          return <path key={j} d={`M${x} ${y+v}V${top+v}`} stroke={j%3===0?'#d9ded2':'#769195'} strokeWidth={j%3===0?.65:.35}/>})}
        <ellipse cy={top} rx={r+1.4} ry={d+.5} fill={i===floors-1||radius(i+1)<r?'#869c68':'#c1c6b9'} stroke="#e4e2ce" strokeWidth=".8"/>
        {stepped && i%4===3 && <path d={`M${-r*.77} ${top+d*.67}q${r*.52} ${d*.55} ${r} ${d*.27}`} stroke="#586f49" strokeWidth="2"/>}
      </g>})}
    <ellipse cy={-height} rx={radius(floors-1)*.7} ry={ry*.5} fill="#63745d"/>
    <path d={`M-6 ${-height}l8 -3 6 2 -8 3z`} fill="#2d5359" stroke="#aebdb3" strokeWidth=".5"/>
  </g>
}

export function Terraces({w=37,d=18,h=26}:{w?:number;d?:number;h?:number}){
  const floors=Math.round(h/6)
  return <g><polygon points={[local(0,d),local(w,d),local(w,0),local(w+h*.55,2),local(w+h*.55,d+3),local(h*.32,d+3)].join(' ')} fill="#283e33" opacity=".24"/>
    {Array.from({length:floors},(_,i)=>{const z=(i+1)*6,inset=Math.max(0,i-2)*2.5,v=inset
      return <g key={i}>
        <polygon points={[local(inset,d,z),local(w,d,z),local(w,d,z-6),local(inset,d,z-6)].join(' ')} fill="url(#urban-glass)"/>
        <polygon points={[local(w,v,z),local(w,d,z),local(w,d,z-6),local(w,v,z-6)].join(' ')} fill="#42646a"/>
        {Array.from({length:Math.floor((w-inset)/4)},(_,j)=><path key={j} d={`M${local(inset+j*4,d,z)}v5`} stroke="#d7cead" strokeWidth=".8"/>)}
        <polygon points={diamond(inset-1,v-1,w-inset+2,d-v+2,z)} fill="#9da98a" stroke="#e9e5d5" strokeWidth="1.3"/>
        <path d={`M${local(inset,d+1,z)}L${local(w,d+1,z)}`} stroke="#f0ead7" strokeWidth="1.6"/>
      </g>})}
    <polygon points={diamond(w*.38,6,w*.42,6,floors*6+.5)} fill="url(#solar-cells)"/>
  </g>
}

export const UrbanContext=memo(function UrbanContext(){
  return <g aria-hidden="true" pointerEvents="none">
    <defs>
      <linearGradient id="urban-glass"><stop stopColor="#abc1b9"/><stop offset=".18" stopColor="#d0ded2"/><stop offset=".37" stopColor="#6c9395"/><stop offset=".56" stopColor="#557979"/><stop offset=".76" stopColor="#9bb5ad"/><stop offset="1" stopColor="#456568"/></linearGradient>
      <pattern id="solar-cells" width="4" height="3" patternUnits="userSpaceOnUse" patternTransform="skewY(26.6)"><rect width="4" height="3" fill="#395964"/><path d="M0 0h4v3" fill="none" stroke="#aac2c0" strokeWidth=".45"/></pattern>
      <pattern id="permeable" width="5" height="4" patternTransform="matrix(1 .5 -1 .5 0 0)" patternUnits="userSpaceOnUse"><rect width="5" height="4" fill="#c9c6ae"/><path d="M0 0h5v2H0v2h2.5V2" fill="none" stroke="#a6aa90" strokeWidth=".45"/></pattern>
      <linearGradient id="urban-haze" x2="0" y2="1"><stop stopColor="#dae0ce"/><stop offset="1" stopColor="#9ba99a"/></linearGradient>
      <radialGradient id="leaf-light" cx=".28" cy=".2" r=".83"><stop stopColor="#a3b383"/><stop offset=".46" stopColor="#768f64"/><stop offset="1" stopColor="#3c614d"/></radialGradient>
    </defs>
    <rect x="-800" y="-650" width="2500" height="1600" fill="url(#urban-haze)"/>
    <path d="M-600 -175 Q-290 -295 0 -192 T610 -206 T1450 -164 V85 H-600z" fill="#839b88" opacity=".38"/>
    <g opacity=".76">
      <polygon points={plane(-450,-248,1400,16)} fill="#7d9284"/>
      {[
        [-182,-252,28,34], [16,-260,35,58], [224,-252,24,42], [420,-255,38,72], [675,-246,26,40],
      ].map(([u,v,w,h],i)=><g key={i} transform={`translate(${u} ${v})`}>
        {i===1 || i===3 ? <Atrium width={w as number} height={h as number} stepped/> : <Terraces w={w as number} d={22} h={h as number}/>} 
      </g>)}
      <path d="M-200 -205H870" stroke="#c8d0b7" strokeWidth="2" strokeDasharray="4 11" opacity=".45"/>
    </g>
    <polygon points={plane(-450,272,1500,220)} fill="#78a9a0"/>
    {Array.from({length:120},(_,i)=>at(-320+i*47%1250,294+(i*29)%170,<path d="M0 0q8 1 15 -1" opacity=".36" fill="none" stroke="#ccdfcc" strokeWidth=".8"/>,i))}
    <polygon points={plane(-400,473,1600,550)} fill="#9eae91"/>
    <polygon points={plane(-400,473,1600,9)} fill="#d0c9b0"/>
  </g>
})
