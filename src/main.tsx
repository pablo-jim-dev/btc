import '@/config/zodConfig' // primero: antes de que se construya ningún esquema de zod
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import '@/config/env' // valida las variables VITE_* al arrancar (fail fast)
import '@/styles/fonts'
import '@/styles/index.css'

const container = document.getElementById('root')
if (!container) throw new Error('Falta el elemento #root en index.html')

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
