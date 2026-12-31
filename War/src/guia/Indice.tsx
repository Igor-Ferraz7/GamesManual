import { useEffect, useRef } from 'react'
import { BLOCOS, corDaFase, FASES, slides } from './slides'

type Props = { posicao: number; escolher: (i: number) => void; fechar: () => void }

export function Indice({ posicao, escolher, fechar }: Props) {
  const atual = useRef<HTMLButtonElement>(null)
  const rolagem = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const lista = rolagem.current
    const item = atual.current
    if (!lista || !item) return
    // Rola só a lista. scrollIntoView empurraria a tela inteira junto.
    lista.scrollTop = item.offsetTop - (lista.clientHeight - item.offsetHeight) / 2
    item.focus({ preventScroll: true })
  }, [])

  return (
    <div className="indice" role="dialog" aria-modal="true" aria-label="Índice">
      <header>
        <h2>Índice</h2>
        <button className="fechar" onClick={fechar} aria-label="Fechar o índice">
          ×
        </button>
      </header>
      <div ref={rolagem} className="rolagem">
        {BLOCOS.map((bloco) => (
          <section key={bloco.id}>
            <h3>{bloco.nome}</h3>
            <ul>
              {slides.map((s, i) => {
                // A capa abre a explicação.
                const daqui = s.bloco === bloco.id || (s.bloco === 'capa' && bloco.id === 'explicacao')
                if (!daqui) return null
                return (
                  <li key={s.id}>
                    <button
                      ref={i === posicao ? atual : undefined}
                      aria-current={i === posicao ? 'page' : undefined}
                      onClick={() => escolher(i)}
                    >
                      <i style={{ background: corDaFase(s) }} title={s.fase ? FASES[s.fase].nome : ''} />
                      <span>{s.titulo}</span>
                      {s.novo && <em>NOVO</em>}
                      <small>{s.pagina}</small>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
        <footer>Guia feito por fã, sem vínculo com a Grow</footer>
      </div>
    </div>
  )
}
