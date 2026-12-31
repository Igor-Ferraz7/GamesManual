import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../comum/base.css'
import './embreve.css'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <main className="embreve">
      <h1>Jogar contra bots</h1>
      <p>Em breve.</p>
      <a href={import.meta.env.BASE_URL}>Voltar ao início</a>
    </main>
  </StrictMode>,
)
