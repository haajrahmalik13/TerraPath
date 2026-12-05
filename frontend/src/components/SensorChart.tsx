import { CartesianGrid, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import type { Channel } from '../algorithms/sensing'

export default function SensorChart({ history, color }: { history: Channel['history']; color: string }) {
  const tick = { fill: '#b7cfc2', fontSize: 11 }
  return <ResponsiveContainer width="100%" height="100%">
    <LineChart data={history} margin={{ top: 10, bottom: 0, left: 3, right: 16 }}>
      <CartesianGrid stroke="#34504b" strokeDasharray="3 5" vertical={false}/>
      <XAxis type="number" dataKey="seconds" domain={['dataMin', 'dataMax']} unit="s"
        tickFormatter={t => Number(t.toFixed(1)).toString()} tickCount={4} tick={tick} tickLine={false} axisLine={false}/>
      <YAxis domain={['auto', 'auto']} width={46} tickCount={4}
        tickFormatter={v => Number(v.toFixed(1)).toString()} tick={tick} tickLine={false} axisLine={false}/>
      <Line type="linear" dataKey="value" stroke={color} strokeWidth={2}
        dot={history.length === 1} isAnimationActive={false} connectNulls={false}/>
    </LineChart>
  </ResponsiveContainer>
}
