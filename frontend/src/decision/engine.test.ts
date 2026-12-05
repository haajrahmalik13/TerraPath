import { describe, expect, it } from 'vitest'
import { districtStreets } from '../algorithms/explorer'
import { coordinateDecision } from './engine'

describe('climate decision coordinator', () => {
  it('passes shared street conditions through heat, flood, mobility and infrastructure domains', () => {
    const streets = districtStreets({}, { tempC: '', mm: '' }, { value: 38, source: 'simulated', status: 'Ready' }, { value: 80, source: 'simulated', status: 'Ready' })
    const report = coordinateDecision({ streets, budget: 35_000, localTemperature: 38 })
    expect(report.heat.localTemperature).toBe(38)
    expect(report.flood.closedStreets).toContain('B-T')
    expect(report.mobility.route.changed).toBe(true)
    expect(report.infrastructure.bestProjectIds).toEqual(['Shade', 'Drain'])
  })
})
