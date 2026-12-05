import { assessHeatwave, deriveDays, type Day, type HeatwaveAssessment, type Hour } from './heatwave'

export type WeatherSource = 'weather-api' | 'forecast' | 'cached' | 'unavailable'
export type WeatherData = {
  location: 'Oakville, Ontario'
  current: { temperature: number | null; humidity: number | null; apparent: number | null; precipitation: number | null; dewPoint: number | null }
  hours: Hour[]
  days: Day[]
  assessment: HeatwaveAssessment
  source: WeatherSource
  fetchedAt: string | null
  error: string | null
}

const coordinates = { latitude: 43.4675, longitude: -79.6877 }
const cacheKey = 'terrapath.oakville-weather.v1'
const storage = typeof localStorage === 'undefined' ? null : localStorage
const empty: WeatherData = { location: 'Oakville, Ontario', current: { temperature: null, humidity: null, apparent: null, precipitation: null, dewPoint: null }, hours: [], days: [], assessment: assessHeatwave([]), source: 'unavailable', fetchedAt: null, error: null }

export function weatherUrl() {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.search = new URLSearchParams({ latitude: String(coordinates.latitude), longitude: String(coordinates.longitude), timezone: 'America/Toronto', forecast_days: '7',
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,dew_point_2m',
    hourly: 'temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,precipitation,precipitation_probability', daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max' }).toString()
  return url.toString()
}

// The upstream response is validated field-by-field below because Open-Meteo can omit fields.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parse(raw: any, source: WeatherSource): WeatherData {
  const hourly = raw.hourly ?? {}, times: string[] = Array.isArray(hourly.time) ? hourly.time : []
  const hours = times.map((time, index) => ({ time, temperature: Number.isFinite(hourly.temperature_2m?.[index]) ? hourly.temperature_2m[index] : null,
    dewPoint: Number.isFinite(hourly.dew_point_2m?.[index]) ? hourly.dew_point_2m[index] : null,
    relativeHumidity: Number.isFinite(hourly.relative_humidity_2m?.[index]) ? hourly.relative_humidity_2m[index] : null,
    apparentTemperature: Number.isFinite(hourly.apparent_temperature?.[index]) ? hourly.apparent_temperature[index] : null,
    precipitation: Number.isFinite(hourly.precipitation?.[index]) ? hourly.precipitation[index] : null,
    precipitationProbability: Number.isFinite(hourly.precipitation_probability?.[index]) ? hourly.precipitation_probability[index] : null }))
  const days = deriveDays(hours)
  const current = raw.current ?? {}
  const daily = raw.daily ?? {}
  return { location: 'Oakville, Ontario', current: { temperature: Number.isFinite(current.temperature_2m) ? current.temperature_2m : null,
    humidity: Number.isFinite(current.relative_humidity_2m) ? current.relative_humidity_2m : null,
    apparent: Number.isFinite(current.apparent_temperature) ? current.apparent_temperature : null,
    precipitation: Number.isFinite(current.precipitation) ? current.precipitation : null,
    dewPoint: Number.isFinite(current.dew_point_2m) ? current.dew_point_2m : null }, hours, days: days.map((day, index) => ({ ...day, precipitation: Number.isFinite(daily.precipitation_sum?.[index]) ? daily.precipitation_sum[index] : null, precipitationProbability: Number.isFinite(daily.precipitation_probability_max?.[index]) ? daily.precipitation_probability_max[index] : null })), assessment: assessHeatwave(days), source, fetchedAt: new Date().toISOString(), error: null }
}

export async function fetchWeather(fetcher: typeof fetch = fetch, timeoutMs = 8000): Promise<WeatherData> {
  const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetcher(weatherUrl(), { signal: controller.signal })
    if (!response.ok) throw new Error(`Weather service returned ${response.status}.`)
    const data = parse(await response.json(), 'weather-api')
    storage?.setItem(cacheKey, JSON.stringify(data))
    return data
  } catch (error) {
    try {
      const cached = storage?.getItem(cacheKey)
      if (cached) return { ...JSON.parse(cached) as WeatherData, source: 'cached', error: 'Live weather unavailable. Showing the last cached forecast.' }
    } catch { /* Continue to the explicit unavailable state. */ }
    return { ...empty, error: error instanceof Error ? error.message : 'Weather forecast unavailable.' }
  } finally { clearTimeout(timeout) }
}
