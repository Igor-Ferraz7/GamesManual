import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../comum/base.css'
import { Guia } from './Guia'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Guia />
  </StrictMode>,
)
