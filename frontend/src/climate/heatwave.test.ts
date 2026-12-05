import { describe, expect, it } from 'vitest'
import { assessHeatwave, deriveDays, humidex } from './heatwave'

describe('heatwave screening', () => {
  it('calculates humidex from dew point, not apparent temperature', () => expect(humidex(31, 20)).toBeCloseTo(38.6, 0))
  it('requires two hot days and overnight minima of at least 20C', () => {
    const result = assessHeatwave([
      { date: '2026-07-01', maxTemperature: 31, minTemperature: 20, maxHumidex: 36 },
      { date: '2026-07-02', maxTemperature: 32, minTemperature: 21, maxHumidex: 38 },
    ])
    expect(result).toMatchObject({ status: 'Potential heatwave', hotDayCount: 2, startDate: '2026-07-01', durationDays: 2 })
  })
  it('accepts two humidex days and rejects incomplete forecasts', () => {
    expect(assessHeatwave([
      { date: 'a', maxTemperature: 27, minTemperature: 18, maxHumidex: 40 },
      { date: 'b', maxTemperature: 28, minTemperature: 19, maxHumidex: 41 },
    ]).status).toBe('Potential heatwave')
    expect(assessHeatwave([{ date: 'a', maxTemperature: null, minTemperature: null, maxHumidex: null }]).status).toBe('Insufficient forecast data')
  })
  it('requires humidex criteria to be consecutive calendar days', () => {
    expect(assessHeatwave([
      { date: '2026-07-01', maxTemperature: 27, minTemperature: 18, maxHumidex: 40 },
      { date: '2026-07-03', maxTemperature: 28, minTemperature: 19, maxHumidex: 41 },
    ]).status).toBe('Normal forecast')
  })
  it('derives daily maxima and overnight minima from hourly timestamps', () => {
    const days = deriveDays([
      { time: '2026-07-01T13:00', temperature: 31, dewPoint: 20, relativeHumidity: 50 },
      { time: '2026-07-01T22:00', temperature: 21, dewPoint: 18, relativeHumidity: 60 },
      { time: '2026-07-02T13:00', temperature: 32, dewPoint: 21, relativeHumidity: 50 },
      { time: '2026-07-02T23:00', temperature: 20, dewPoint: 18, relativeHumidity: 60 },
    ])
    expect(days).toMatchObject([{ maxTemperature: 31, minTemperature: 21 }, { maxTemperature: 32, minTemperature: 20 }])
  })
})
