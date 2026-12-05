import { describe, expect, it } from 'vitest'
import { channelSignal, closed, districtRoutes, districtStreets, type Signal } from './explorer'
import { newLab, updateLab } from './sensing'

const heat: Signal = { source: 'live', value: 25, status: 'Ready' }
const rise: Signal = { source: 'recorded', value: 0, status: 'Ready' }
const assigned = { tempC: 'A-B', mm: 'B-T' }

describe('City Explorer', () => {
  it('starts with the six-street scenario and the manual’s detour', () => {
    const streets = districtStreets({}, { tempC: '', mm: '' }, heat, rise)
    const routes = districtRoutes(streets, 'T')
    expect(streets).toHaveLength(6)
    expect(routes).toMatchObject({
      blocked: 1,
      unknownCount: 0,
      changed: true,
      distanceM: 320,
      reference: { nodes: ['A', 'B', 'T'], costM: 200 },
      adjusted: { nodes: ['A', 'C', 'T'], costM: 320 },
    })
    expect(routes.explanation).toContain('B-T closed at 80 mm')
  })
  it('reroutes independently for heat and for the exact closure threshold', () => {
    const route = (tempC: number, mm: number) =>
      districtRoutes(districtStreets({}, assigned, { ...heat, value: tempC }, { ...rise, value: mm }), 'T')
    expect(route(25, 49.9).adjusted?.nodes).toEqual(['A', 'B', 'T'])
    expect(route(25, 50).adjusted?.nodes).toEqual(['A', 'C', 'T'])
    expect(route(45, 0).adjusted?.nodes).toEqual(['A', 'C', 'T'])
  })
  it('retains per-channel sources and restores scenario controls when remapped', () => {
    const controls = { 'A-B': { tempC: 37, depthMm: 9 } }
    const first = districtStreets(controls, assigned, heat, rise)
    expect(first[0]).toMatchObject({ heatSource: 'live', tempC: 25, depthMm: 9, floodSource: 'simulated' })
    const second = districtStreets(controls, { tempC: 'C-S', mm: 'C-S' }, heat, rise)
    expect(second[0]).toMatchObject({ heatSource: 'simulated', tempC: 37, depthMm: 9 })
    expect(second[5]).toMatchObject({ heatSource: 'live', floodSource: 'recorded', tempC: 25, depthMm: 0 })
  })
  it('excludes an unknown connection and counts a measured closure even if heat is unknown', () => {
    const missing: Signal = { source: 'live', status: 'STALE', value: null }
    const streets = districtStreets({ 'A-C': { tempC: 25, depthMm: 50 } }, assigned, missing, rise)
    expect(districtRoutes(streets, 'S')).toMatchObject({
      adjusted: null,
      blocked: 1,
      unknownCount: 1,
      distanceM: null,
      reference: { costM: 160 },
    })
    const both = districtStreets({}, { tempC: 'B-T', mm: 'B-T' }, missing, { ...rise, value: 80 })
    expect(closed(both[1])).toBe(true)
    expect(districtRoutes(both, 'T')).toMatchObject({ blocked: 1, unknownCount: 0 })
  })
  it('requires a current filtered reading and calibrated reference for target rise', () => {
    let lab = updateLab(newLab('recorded', 0), { type: 'row', row: { t: 0, mm: 80, tempC: 20 }, now: 100 })
    expect(channelSignal(lab, 'mm', true, 100)).toEqual({
      value: null,
      source: 'recorded',
      status: 'Calibrate reference',
    })
    lab = { ...lab, mm: { ...lab.mm, reference: 155 } }
    expect(channelSignal(lab, 'mm', true, 3099).value).toBe(75)
    expect(channelSignal(lab, 'mm', true, 3100).status).toBe('STALE')
    expect(channelSignal(lab, 'mm', false, 101)).toMatchObject({ status: 'Disconnected', value: null })
    lab = updateLab(lab, { type: 'row', row: { t: 500, mm: null, tempC: 22 }, now: 600 })
    expect(channelSignal(lab, 'mm', true, 600)).toMatchObject({ value: null, status: 'Awaiting reading' })
    expect(channelSignal(lab, 'tempC', true, 600).value).toBe(21)
  })
})
