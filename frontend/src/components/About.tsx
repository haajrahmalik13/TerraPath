import { Building2, Globe2, HeartPulse, Landmark, Leaf, Network, ShieldCheck, Users } from 'lucide-react'

const regions = ['Toronto, Canada', 'Ahmedabad, India', 'Dhaka, Bangladesh', 'Jakarta, Indonesia', 'New York City, USA']
const users = ['Municipal governments', 'Urban planners', 'Transportation authorities', 'Infrastructure engineers', 'Climate resilience organizations']
const sdgs = [
  ['SDG 11', 'Sustainable Cities and Communities', Building2],
  ['SDG 13', 'Climate Action', Leaf],
  ['SDG 9', 'Industry, Innovation and Infrastructure', Network],
  ['SDG 3', 'Good Health and Well-being', HeartPulse],
] as const

export default function About({ visible }: { visible: boolean }) {
  if (!visible) return null
  return <main className="about-shell shell"><header className="about-hero"><p className="eyebrow"><ShieldCheck size={14}/> ABOUT TERRAPATH</p><h1>Helping climate-vulnerable cities stay connected.</h1><p>TerraPath is a climate adaptation decision-support platform for municipalities facing extreme heat, urban flooding and increasingly disruptive weather conditions.</p></header><section className="about-grid"><article><Landmark size={19}/><h2>Who it serves</h2><ul>{users.map(user => <li key={user}>{user}</li>)}</ul></article><article><Globe2 size={19}/><h2>Potential regions</h2><p>These are potential use cases, not existing deployments.</p><ul>{regions.map(region => <li key={region}>{region}</li>)}</ul></article></section><section className="about-sdgs"><div><p className="eyebrow">SUSTAINABILITY ALIGNMENT</p><h2>Planning for healthier, more resilient places.</h2></div><div className="sdg-grid">{sdgs.map(([code, title, Icon]) => <div key={code}><Icon size={18}/><strong>{code}</strong><span>{title}</span></div>)}</div></section><section className="about-boundary"><div><p className="eyebrow">PROTOTYPE BOUNDARY</p><h2>Fictional district today. Deployment vision tomorrow.</h2><p>The current Alderwick district is a fictional, local-first prototype used to demonstrate sensing, routing and investment logic. It is not an existing municipal deployment.</p></div><details><summary>Future deployment vision</summary><ul><li>Distributed environmental monitoring stations</li><li>Protected water-level measurement chambers</li><li>Real geographic street networks</li><li>Neighborhood-specific climate analysis</li><li>Scientifically validated environmental models</li><li>Municipal infrastructure decision support</li></ul></details></section><section className="about-expand"><details><summary><Users size={16}/> How TerraPath fits a city workflow</summary><p>Stations provide local evidence, regional forecasts provide context, and a transparent graph model shows which connections are affected. Planners can then compare illustrative interventions before committing public infrastructure budgets.</p></details></section></main>
}
