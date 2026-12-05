import { describe, expect, it, vi } from 'vitest'
import { fetchWeather, weatherUrl } from './weather'

describe('Open-Meteo weather adapter', () => {
  it('requests Oakville with Toronto time and the required current, hourly and daily fields', () => {
    const url = new URL(weatherUrl())
    expect(url.searchParams.get('latitude')).toBe('43.4675')
    expect(url.searchParams.get('timezone')).toBe('America/Toronto')
    expect(url.searchParams.get('forecast_days')).toBe('7')
    expect(url.searchParams.get('hourly')).toContain('dew_point_2m')
    expect(url.searchParams.get('daily')).toContain('temperature_2m_max')
  })
  it('parses a forecast and exposes a weather-api source', async () => {
    const json = { current: { temperature_2m: 24, relative_humidity_2m: 55, apparent_temperature: 25, precipitation: 0, dew_point_2m: 14 }, hourly: { time: ['2026-07-01T13:00', '2026-07-01T22:00', '2026-07-02T13:00', '2026-07-02T22:00'], temperature_2m: [31, 21, 32, 20], dew_point_2m: [20, 18, 21, 18], relative_humidity_2m: [50, 60, 50, 60] } }
    const result = await fetchWeather(vi.fn(async () => new Response(JSON.stringify(json), { status: 200 })))
    expect(result).toMatchObject({ source: 'weather-api', location: 'Oakville, Ontario', current: { temperature: 24 } })
    expect(result.assessment.status).toBe('Potential heatwave')
  })
  it('returns an explicit unavailable state when the service fails and cache is empty', async () => {
    const result = await fetchWeather(vi.fn(async () => { throw new Error('offline') }))
    expect(result).toMatchObject({ source: 'unavailable', error: 'offline' })
  })
})
