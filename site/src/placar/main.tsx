import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Atualizacao } from '../../../War/src/comum/Atualizacao'
import '../estilo.css'
import { Livre } from './Livre'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <div className="site">
      <nav className="menu">
        <a href={import.meta.env.BASE_URL}>← Jogos</a>
      </nav>
      <Livre />
      <Atualizacao />
    </div>
  </StrictMode>,
)
