import { describe, expect, it } from 'vitest'
import { newLab, updateLab, stale, targetRise, validateFloodProxy, type Lab } from './sensing'

function feed(lab: Lab, now: number, tempC: number | null, mm: number | null) {
  return updateLab(lab, { type: 'row', row: { t: now, tempC, mm }, now })
}

describe('channel sensing', () => {
  it('requires a calibrated, sustained distance signal before flood closure', () => {
    expect(validateFloodProxy(null, [90, 90, 90]).status).toBe('Calibrate reference')
    expect(validateFloodProxy(160, [110, 140, 110]).status).toBe('Possible obstruction')
    expect(validateFloodProxy(160, [108, 109, 110]).closed).toBe(true)
    expect(validateFloodProxy(160, [114, 115, 116]).closed).toBe(false)
    expect(validateFloodProxy(160, [114, 115, 116], 50, { previouslyClosed: true }).closed).toBe(true)
    expect(validateFloodProxy(160, [120, 121, 122], 50, { previouslyClosed: true }).closed).toBe(false)
  })
  it('uses independent host arrival clocks and plots nulls as gaps', () => {
    let lab = feed(newLab('live', 100), 200, 0, null)
    lab = feed(lab, 3200, null, 100)
    expect(stale(lab.tempC, 3199)).toBe(false)
    expect(stale(lab.tempC, 3200)).toBe(true)
    expect(stale(lab.mm, 3200)).toBe(false)
    expect(lab.tempC.history.map(p => p.value)).toEqual([0, null])
    expect(stale(newLab('live', 100).mm, 3100)).toBe(true)
  })

  it('smooths the last five valid readings and caps both plots at 200', () => {
    let lab = newLab('recorded', 0)
    for (let i = 1; i <= 230; i++) lab = feed(lab, i, i, i)
    lab = feed(lab, 231, 1000, 1000)
    expect(lab.tempC.history).toHaveLength(200)
    expect(lab.mm.history).toHaveLength(200)
    expect(lab.tempC.history.at(-1)?.value).toBe((227 + 228 + 229 + 230 + 1000) / 5)
    expect(lab.mm.history.at(-1)?.value).toBe(229)
  })

  it('calibrates B with 20 valid samples and clamps target rise at zero', () => {
    let lab = updateLab(newLab('live', 0), { type: 'calibrate', name: 'mm', now: 0 })
    lab = feed(lab, 1, null, null)
    for (let i = 0; i < 19; i++) lab = feed(lab, i + 2, null, i)
    expect(lab.mm.reference).toBeNull()
    lab = feed(lab, 21, null, 19)
    expect(lab.mm.reference).toBe(9.5)
    expect(targetRise(9.5, 3)).toBe(6.5)
    expect(targetRise(9.5, 12)).toBe(0)
    expect(targetRise(null, 0)).toBeNull()
    expect(targetRise(0, null)).toBeNull()
  })

  it('averages baseline readings during the 30-second capture only', () => {
    let lab = updateLab(newLab('live', 0), { type: 'calibrate', name: 'tempC', now: 0 })
    for (let i = 0; i < 30; i++) lab = feed(lab, i * 1000, 20 + i, null)
    expect(lab.tempC.reference).toBeNull()
    lab = feed(lab, 30_000, 100, null)
    expect(lab.tempC.reference).toBe(34.5)
  })

  it('discards an interrupted ambient capture when the channel goes stale', () => {
    let lab = updateLab(newLab('live', 0), { type: 'calibrate', name: 'tempC', now: 0 })
    lab = feed(lab, 250, 20, null)
    lab = updateLab(lab, { type: 'tick', now: 3250 })
    expect(lab.tempC).toMatchObject({ reference: null, calibration: null, captureInterrupted: true })
  })

  it('changes one source explicitly and discards its previous history and calibration', () => {
    let lab = feed(newLab('live', 0), 0, 22, null)
    lab = updateLab(lab, { type: 'override', name: 'mm', enabled: true, now: 0 })
    lab = updateLab(lab, { type: 'tick', now: 250 })
    lab = feed(lab, 300, 24, 99)
    expect(lab.tempC.history.at(-1)?.value).toBe(23)
    expect(lab.tempC.source).toBe('live')
    expect(lab.mm.source).toBe('simulated')
    expect(lab.mm.samples).toEqual([160])
    lab = updateLab(lab, { type: 'override', name: 'mm', enabled: false, now: 500 })
    expect(lab.mm).toMatchObject({ source: 'live', history: [], reference: null })
  })
})
