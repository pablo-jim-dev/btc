import { useState } from 'react'
import { useAdminStats } from '@/lib/api/hooks/admin'
import { AllowlistPanel } from './AllowlistPanel'
import { DrawPanel } from './DrawPanel'
import { EventPanel } from './EventPanel'
import { NotInListPanel } from './NotInListPanel'
import { PrizesPanel } from './PrizesPanel'
import { RehearsalBanner } from './RehearsalBanner'
import { RehearsalPanel } from './RehearsalPanel'
import { RunsPanel } from './RunsPanel'
import { StatsSummary } from './StatsSummary'
import { Tabs } from './Tabs'

const TABS = [
  { id: 'allowlist', label: 'Lista permitida', Panel: AllowlistPanel },
  { id: 'outside', label: 'Jugaron pero no están en la lista', Panel: NotInListPanel },
  { id: 'prizes', label: 'Premios', Panel: PrizesPanel },
  { id: 'draw', label: 'Sorteo', Panel: DrawPanel },
  { id: 'rehearsal', label: 'Ensayo', Panel: RehearsalPanel },
  { id: 'runs', label: 'Ejecuciones', Panel: RunsPanel },
  { id: 'event', label: 'Evento', Panel: EventPanel },
] as const

export const AdminPanel = () => {
  const [active, setActive] = useState<string>(TABS[0].id)
  const { Panel } = TABS.find((tab) => tab.id === active) ?? TABS[0]
  const rehearsalPlays = useAdminStats().data?.rehearsal ?? 0

  return (
    <>
      <StatsSummary />
      {rehearsalPlays > 0 && (
        <RehearsalBanner
          plays={rehearsalPlays}
          isOnRehearsalTab={active === 'rehearsal'}
          onOpen={() => setActive('rehearsal')}
        />
      )}
      <Tabs tabs={TABS} active={active} onChange={setActive}>
        <Panel />
      </Tabs>
    </>
  )
}
