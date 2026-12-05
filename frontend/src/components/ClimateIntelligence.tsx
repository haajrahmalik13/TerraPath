import { CloudSun } from 'lucide-react'
import { WeatherPanel } from './WeatherPanel'

export default function ClimateIntelligence({ visible }: { visible: boolean }) {
  if (!visible) return null
  return <main className="climate-page shell"><header><p className="eyebrow"><CloudSun size={14}/> REGIONAL CLIMATE INTELLIGENCE</p><h1>Oakville weather, clearly separated from Alderwick’s model.</h1><p>Forecasts provide regional context. Street temperatures, closures and route costs remain sensor-driven or explicitly simulated.</p></header><WeatherPanel detailed/><details className="climate-details"><summary>How to interpret this page</summary><p>Temperature, humidity, dew point, apparent temperature and precipitation come from Open-Meteo for Oakville, Ontario. Humidex and heatwave screening are derived calculations. This page does not issue official warnings or predict street-level flooding.</p></details></main>
}
