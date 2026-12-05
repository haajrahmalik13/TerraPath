export type Hour = { time: string; temperature: number | null; dewPoint: number | null; relativeHumidity: number | null; apparentTemperature?: number | null; precipitation?: number | null; precipitationProbability?: number | null }
export type Day = { date: string; maxTemperature: number | null; minTemperature: number | null; maxHumidex: number | null; precipitation?: number | null; precipitationProbability?: number | null }
export type HeatwaveAssessment = {
  status: 'Normal forecast' | 'Elevated heat exposure' | 'Potential heatwave' | 'Extended potential heatwave' | 'Insufficient forecast data'
  hotDayCount: number
  overnightMinimums: number[]
  maximumHumidex: number | null
  startDate: string | null
  durationDays: number
  explanation: string
}

export function humidex(temperatureC: number | null, dewPointC: number | null): number | null {
  if (temperatureC === null || dewPointC === null || !Number.isFinite(temperatureC) || !Number.isFinite(dewPointC)) return null
  const vapourPressure = 6.11 * Math.exp(5417.753 * (1 / 273.16 - 1 / (dewPointC + 273.15)))
  return temperatureC + (5 / 9) * (vapourPressure - 10)
}

function dateKey(value: string) { return value.slice(0, 10) }

function consecutiveRun(days: readonly Day[], predicate: (day: Day) => boolean) {
  let current = 0, longest = 0, start: string | null = null, currentStart: string | null = null
  for (let index = 0; index < days.length; index += 1) {
    const previous = index ? Date.parse(`${days[index - 1].date}T12:00:00Z`) : null
    const today = Date.parse(`${days[index].date}T12:00:00Z`)
    const adjacent = previous === null || Number.isNaN(today) || Number.isNaN(previous) || today - previous === 86_400_000
    if (adjacent && predicate(days[index])) {
      current += 1
      currentStart ??= days[index].date
      if (current > longest) { longest = current; start = currentStart }
    } else { current = 0; currentStart = null }
  }
  return { length: longest, start }
}

export function deriveDays(hours: readonly Hour[]): Day[] {
  const byDate = new Map<string, Hour[]>()
  for (const hour of hours) {
    const date = dateKey(hour.time)
    byDate.set(date, [...(byDate.get(date) ?? []), hour])
  }
  return [...byDate.entries()].map(([date, values]) => {
    const temperatures = values.map(value => value.temperature).filter((value): value is number => value !== null)
    const humidexValues = values.map(value => humidex(value.temperature, value.dewPoint)).filter((value): value is number => value !== null)
    const overnight = values.filter(value => Number(value.time.slice(11, 13)) >= 20 || Number(value.time.slice(11, 13)) < 8)
      .map(value => value.temperature).filter((value): value is number => value !== null)
    return { date, maxTemperature: temperatures.length ? Math.max(...temperatures) : null,
      minTemperature: overnight.length ? Math.min(...overnight) : null,
      maxHumidex: humidexValues.length ? Math.max(...humidexValues) : null }
  })
}

export function assessHeatwave(days: readonly Day[]): HeatwaveAssessment {
  if (days.length < 2 || days.some(day => day.maxTemperature === null || day.minTemperature === null)) {
    return { status: 'Insufficient forecast data', hotDayCount: 0, overnightMinimums: days.flatMap(day => day.minTemperature === null ? [] : [day.minTemperature]), maximumHumidex: days.length ? Math.max(...days.map(day => day.maxHumidex ?? -Infinity)) : null, startDate: null, durationDays: 0, explanation: 'More complete hourly forecast data is needed to screen the local heat criteria.' }
  }
  const hotDays = days.filter(day => day.maxTemperature! >= 31)
  const hotRun = consecutiveRun(days, day => day.maxTemperature! >= 31 && day.minTemperature! >= 20)
  const humidexComplete = days.every(day => day.maxHumidex !== null)
  const humidexRun = humidexComplete ? consecutiveRun(days, day => day.maxHumidex! >= 40) : { length: 0, start: null }
  const start = hotRun.start ?? humidexRun.start
  const duration = Math.max(hotRun.length, humidexRun.length)
  const thresholdMet = hotRun.length >= 2 || humidexRun.length >= 2
  const status = !thresholdMet ? (hotDays.length ? 'Elevated heat exposure' : 'Normal forecast') : duration >= 4 ? 'Extended potential heatwave' : 'Potential heatwave'
  const explanation = thresholdMet ? 'This is a TerraPath screening result based on consecutive hot nights or humidex. It is not an official warning.' : hotDays.length ? 'The forecast includes hot days, but the two-day overnight or humidex criteria are not met.' : 'The forecast does not meet the configured heat screening criteria.'
  return { status, hotDayCount: hotDays.length, overnightMinimums: days.map(day => day.minTemperature!), maximumHumidex: Math.max(...days.map(day => day.maxHumidex!)), startDate: start, durationDays: duration, explanation }
}
