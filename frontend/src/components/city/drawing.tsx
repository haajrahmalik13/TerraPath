import type { ReactNode } from 'react'
import { plane, project, xy } from './geometry'

export const local = (u: number, v: number, z = 0) => [u - v, (u + v) / 2 - z].join(',')
export const diamond = (u: number, v: number, w: number, d: number, z: number) =>
  [local(u, v, z), local(u + w, v, z), local(u + w, v + d, z), local(u, v + d, z)].join(' ')

export function at(u: number, v: number, child: ReactNode, key?: string | number) {
  return (
    <g key={key} transform={`translate(${project(u, v).join(' ')})`}>
      {child}
    </g>
  )
}
export function paving(u: number, v: number, w: number, d: number, fill: string) {
  return <polygon points={plane(u, v, w, d)} fill={fill} />
}
export function trail(points: [number, number][], width: number, color: string) {
  return (
    <polyline
      points={points.map(([u, v]) => xy(u, v)).join(' ')}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}
