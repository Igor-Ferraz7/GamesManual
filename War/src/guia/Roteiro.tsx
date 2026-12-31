import { useEffect, useState } from 'react'
import { gravar, ler } from '../comum/guardar'
import { corDaFase, FASES, slides } from './slides'
import './roteiro.css'

const falas = slides.filter((s) => s.roteiro)

/** Para quem apresenta: o que falar e o que fazer na mesa, um slide por vez. Não aparece no índice. */
export function Roteiro({ sair }: { sair: () => void }) {
  const [i, setI] = useState(() => Math.min(Math.max(+(ler('roteiro') ?? 0) || 0, 0), falas.length - 1))
  const ir = (para: number) => {
    const novo = Math.min(Math.max(para, 0), falas.length - 1)
    setI(novo)
    gravar('roteiro', `${novo}`)
  }

  useEffect(() => {
    document.title = 'Roteiro do apresentador · WAR II'
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') ir(i + 1)
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') ir(i - 1)
      else return
      e.preventDefault()
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [i])

  const s = falas[i]
  const depois = falas[i + 1]
  return (
    <main className="roteiro">
      <header style={{ borderColor: corDaFase(s) }}>
        <button onClick={sair}>Início</button>
        <p>
          <b>Página {s.pagina}</b>
          {s.fase && ` · ${FASES[s.fase].nome}`}
        </p>
        <span>
          {i + 1}/{falas.length}
        </span>
      </header>
      <article>
        <h1>{s.titulo}</h1>
        <h2>Fale</h2>
        <p className="fale">{s.roteiro!.fale}</p>
        <h2>Na mesa</h2>
        <p className="mesa-texto">{s.roteiro!.mesa}</p>
      </article>
      <footer>
        <button disabled={!i} onClick={() => ir(i - 1)}>
          ‹ Voltar
        </button>
        <button className="proximo" disabled={!depois} onClick={() => ir(i + 1)}>
          <span>{depois ? depois.titulo : 'Fim do roteiro'}</span> {depois && '›'}
        </button>
      </footer>
    </main>
  )
}
