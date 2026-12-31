import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../comum/base.css'
import { Palco } from './Palco'
import { SlideHtml } from './SlideHtml'
import { slides } from './slides'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Palco>
      <SlideHtml slide={slides[0]} />
    </Palco>
  </StrictMode>,
)
