import { useState } from 'react'
import type { PublicDraw } from '@/lib/api/schemas/draw'
import { Finished } from './Finished'
import { Live } from './Live'
import { QrRegister } from './QrRegister'
import { Results } from './Results'
import { Welcome } from './Welcome'

type Step = { name: 'welcome' | 'qr' | 'live' | 'finished' } | { name: 'results'; draw: PublicDraw }

const useDisplayStep = () => {
  const [step, setStep] = useState<Step>({ name: 'welcome' })
  return {
    step,
    goTo: (name: 'welcome' | 'qr' | 'live' | 'finished') => () => setStep({ name }),
    showResults: (draw: PublicDraw) => setStep({ name: 'results', draw }),
  }
}

const CurrentScreen = () => {
  const { step, goTo, showResults } = useDisplayStep()

  switch (step.name) {
    case 'welcome':
      return <Welcome onStart={goTo('qr')} />
    case 'qr':
      return <QrRegister onBack={goTo('welcome')} onStart={goTo('live')} />
    case 'live':
      return <Live onBack={goTo('qr')} onFinish={goTo('finished')} />
    case 'finished':
      return <Finished onBack={goTo('live')} onResults={showResults} />
    case 'results':
      return <Results draw={step.draw} onRestart={goTo('welcome')} />
  }
}

/** Pantalla principal del evento (frames desktop 01–05). La avanza el anfitrión. */
export const DisplayScreen = () => (
  // `data-screen` activa el escalado para proyector (styles/index.css).
  <div data-screen='display' className='contents'>
    <CurrentScreen />
  </div>
)
