export type Point = [number, number]
export const nodes: Record<string, Point> = {
  A: [58, 210],
  B: [58, 87],
  C: [263, 210],
  T: [263, 87],
  S: [154, 146],
}
export const streetNames: Record<string, string> = {
  'A-B': 'Sunrise Lane',
  'B-T': 'Station Avenue',
  'A-C': 'Garden Walk',
  'C-T': 'Canopy Street',
  'B-S': 'School Lane',
  'C-S': 'Academy Walk',
}
export const project = (u: number, v: number, h = 0): Point => [390 + u - v, 88 + (u + v) * 0.5 - h]
export const xy = (u: number, v: number, h = 0) => project(u, v, h).join(',')
export function pathFor(ids: string[]) {
  return ids.map((id, index) => (index ? 'L' : 'M') + xy(...nodes[id])).join(' ')
}
export function plane(u: number, v: number, w: number, d: number, h = 0) {
  return [xy(u, v, h), xy(u + w, v, h), xy(u + w, v + d, h), xy(u, v + d, h)].join(' ')
}
