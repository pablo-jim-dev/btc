import { useState } from 'react'
import { AllowlistPanel } from './AllowlistPanel'
import { DrawPanel } from './DrawPanel'
import { EventPanel } from './EventPanel'
import { NotInListPanel } from './NotInListPanel'
import { PrizesPanel } from './PrizesPanel'
import { RunsPanel } from './RunsPanel'
import { StatsSummary } from './StatsSummary'
import { Tabs } from './Tabs'

const TABS = [
  { id: 'allowlist', label: 'Lista permitida', Panel: AllowlistPanel },
  { id: 'outside', label: 'Jugaron pero no están en la lista', Panel: NotInListPanel },
  { id: 'prizes', label: 'Premios', Panel: PrizesPanel },
  { id: 'draw', label: 'Sorteo', Panel: DrawPanel },
  { id: 'runs', label: 'Ejecuciones', Panel: RunsPanel },
  { id: 'event', label: 'Evento', Panel: EventPanel },
] as const

export const AdminPanel = () => {
  const [active, setActive] = useState<string>(TABS[0].id)
  const { Panel } = TABS.find((tab) => tab.id === active) ?? TABS[0]

  return (
    <>
      <StatsSummary />
      <Tabs tabs={TABS} active={active} onChange={setActive}>
        <Panel />
      </Tabs>
    </>
  )
}
