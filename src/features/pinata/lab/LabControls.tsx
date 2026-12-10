import type { ReactNode } from 'react'
import { Button } from '@/ui/Button'
import { cn } from '@/ui/cn'
import { LAB_SIZES, type LabAction, type LabSize, type LabState } from './labState'

const CAPTION = 'font-condensed text-eyebrow text-gold uppercase'
const SIZES = Object.keys(LAB_SIZES) as LabSize[]

interface Option<T extends string> {
  value: T
  label: string
}

interface SegmentedProps<T extends string> {
  label: string
  value: T
  options: readonly Option<T>[]
  onChange: (value: T) => void
}

/** Grupo de botones excluyentes (`aria-pressed`). */
const Segmented = <T extends string>({ label, value, options, onChange }: SegmentedProps<T>) => (
  <fieldset className='flex flex-col gap-2'>
    <legend className={CAPTION}>{label}</legend>
    <div className='mt-2 flex overflow-hidden rounded-cta border border-line'>
      {options.map((option) => (
        <button
          key={option.value}
          type='button'
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            'min-h-11 flex-1 cursor-pointer px-3 font-condensed text-cta uppercase transition-colors',
            'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pale',
            option.value === value ? 'bg-gold text-ink' : 'bg-rust text-muted hover:text-pale',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  </fieldset>
)

const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <section className='flex flex-col gap-2'>
    <h2 className={CAPTION}>{label}</h2>
    <div className='grid grid-cols-2 gap-2'>{children}</div>
  </section>
)

interface LabControlsProps {
  state: LabState
  dispatch: (action: LabAction) => void
  isAutoHitting: boolean
  onToggleAutoHits: () => void
}

export const LabControls = ({
  state,
  dispatch,
  isAutoHitting,
  onToggleAutoHits,
}: LabControlsProps) => (
  <div className='flex flex-col gap-6'>
    <Group label='Juego'>
      <Button onClick={() => dispatch({ type: 'hit' })}>Golpe</Button>
      <Button variant='secondary' onClick={() => dispatch({ type: 'damage-up' })}>
        Daño +
      </Button>
      <Button
        variant='secondary'
        aria-pressed={isAutoHitting}
        onClick={onToggleAutoHits}
        className='col-span-2'
      >
        Golpes automáticos{isAutoHitting ? ' · on' : ''}
      </Button>
      <Button variant='secondary' onClick={() => dispatch({ type: 'break' })}>
        Romper
      </Button>
      <Button variant='secondary' onClick={() => dispatch({ type: 'reset' })}>
        Reset
      </Button>
      <Button variant='text' onClick={() => dispatch({ type: 'remount' })} className='col-span-2'>
        Montar de nuevo
      </Button>
    </Group>
    <Segmented
      label='Render'
      value={state.variant}
      options={[
        { value: '3d', label: '3D' },
        { value: '2d', label: '2D' },
      ]}
      onChange={(variant) => dispatch({ type: 'variant', variant })}
    />
    <Segmented
      label='Tamaño (px)'
      value={state.size}
      options={SIZES.map((size) => ({ value: size, label: LAB_SIZES[size].label }))}
      onChange={(size) => dispatch({ type: 'size', size })}
    />
  </div>
)
