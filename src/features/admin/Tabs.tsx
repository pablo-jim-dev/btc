import type { KeyboardEvent, ReactNode } from 'react'
import { cn } from '@/ui/cn'

interface TabsProps {
  tabs: ReadonlyArray<{ id: string; label: string }>
  active: string
  onChange: (id: string) => void
  children: ReactNode
}

const STEP: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 }

export const Tabs = ({ tabs, active, onChange, children }: TabsProps) => {
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = STEP[event.key]
    if (!step) return
    const index = tabs.findIndex((tab) => tab.id === active)
    const next = tabs[(index + step + tabs.length) % tabs.length]
    if (!next) return
    onChange(next.id)
    document.getElementById(`tab-${next.id}`)?.focus()
  }

  return (
    <div>
      <div role='tablist' onKeyDown={move} className='flex flex-wrap gap-2'>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type='button'
            role='tab'
            aria-selected={tab.id === active}
            aria-controls='admin-tabpanel'
            tabIndex={tab.id === active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={cn(
              'min-h-11 cursor-pointer rounded-cta border border-line px-4 font-condensed text-eyebrow uppercase',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pale',
              tab.id === active ? 'bg-gold text-ink' : 'bg-rust text-pale',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        id='admin-tabpanel'
        role='tabpanel'
        aria-labelledby={`tab-${active}`}
        className='mt-4 flex flex-col gap-4'
      >
        {children}
      </div>
    </div>
  )
}
