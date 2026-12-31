import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Atualizacao } from '../../../War/src/comum/Atualizacao'
import '../estilo.css'
import { salaDoEndereco } from '../placar/pecas'
import { Manual } from './Manual'
import { Nova, Partida } from './Partida'

type Onde = { tela: 'manual' } | { tela: 'nova' } | { tela: 'partida'; codigo: string }
const lerEndereco = (): Onde => {
  const codigo = salaDoEndereco()
  if (codigo) return { tela: 'partida', codigo }
  return location.hash === '#placar' ? { tela: 'nova' } : { tela: 'manual' }
}

function SayMyName() {
  const [onde, setOnde] = useState(lerEndereco)
  // Ir ao manual no meio da partida e voltar cai na mesma partida.
  const [aberta, setAberta] = useState(salaDoEndereco)
  useEffect(() => {
    const mudou = () => {
      const o = lerEndereco()
      setOnde(o)
      if (o.tela !== 'manual') setAberta(o.tela === 'partida' ? o.codigo : null)
    }
    addEventListener('hashchange', mudou)
    return () => removeEventListener('hashchange', mudou)
  }, [])
  const ir = (hash: string) => {
    location.hash = hash
    scrollTo(0, 0)
  }
  return (
    <div className="site">
      <nav className="menu">
        <a href={import.meta.env.BASE_URL}>← Jogos</a>
        <button aria-current={onde.tela === 'manual' ? 'page' : undefined} onClick={() => ir('manual')}>
          Manual
        </button>
        <button aria-current={onde.tela !== 'manual' ? 'page' : undefined} onClick={() => onde.tela === 'manual' && ir(aberta ? `sala=${aberta}` : 'placar')}>
          Placar
        </button>
      </nav>
      {onde.tela === 'manual' ? (
        <Manual jogar={() => ir(aberta ? `sala=${aberta}` : 'placar')} />
      ) : onde.tela === 'nova' ? (
        <Nova abrir={(c) => ir(`sala=${c}`)} />
      ) : (
        <Partida key={onde.codigo} codigo={onde.codigo} sair={() => ir('placar')} />
      )}
      <Atualizacao />
    </div>
  )
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <SayMyName />
  </StrictMode>,
)
