import { useEffect, useRef, useState } from 'react'
import { useMedidas } from '../../comum/Tela'
import { SlideHtml } from '../../guia/SlideHtml'
import { ALTURA, LARGURA, posicaoDoHash } from '../../guia/slides'
import { licao, MECANICAS, type Licao } from '../professor/licoes'
import { mecanicasVistas } from './usePartida'

/** Uma página do guia por cima da partida. */
export function SlidePorCima({ id, fechar }: { id: string; fechar: () => void }) {
  const [posicao, setPosicao] = useState(() => posicaoDoHash(`#${id}`))
  const { largura, altura } = useMedidas()
  const barra = 58
  const escala = Math.min(largura / LARGURA, (altura - barra) / ALTURA)
  return (
    <div className="por-cima" role="dialog" aria-modal="true" aria-label="Página do guia">
      <div
        className="pagina-do-guia"
        style={{ width: LARGURA, height: ALTURA, left: (largura - LARGURA * escala) / 2, top: (altura - barra - ALTURA * escala) / 2, transform: `scale(${escala})` }}
        // Os links de dentro do slide levam a outro slide, sem mexer no endereço do jogo.
        onClickCapture={(ev) => {
          const link = ev.nativeEvent.composedPath().find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement)
          if (!link) return
          ev.preventDefault()
          const outra = posicaoDoHash(link.hash)
          if (outra >= 0) setPosicao(outra)
        }}
      >
        <SlideHtml posicao={posicao} />
      </div>
      <button className="laranja" onClick={fechar}>
        Voltar ao jogo
      </button>
    </div>
  )
}

/** O cartão da primeira vez: uma mecânica por página. */
export function PrimeiraVez({ ids, verGuia, fechar }: { ids: string[]; verGuia: (slide: string) => void; fechar: () => void }) {
  const [i, setI] = useState(0)
  const abriu = useRef(0)
  useEffect(() => {
    abriu.current = Date.now()
  }, [])
  // Aparece embaixo do dedo de quem acabou de jogar: espera um instante antes de aceitar toque.
  const pronto = (f: () => void) => () => Date.now() - abriu.current > 350 && f()
  const l = licao(ids[Math.min(i, ids.length - 1)])
  const ultima = i >= ids.length - 1
  return (
    <div className="aula" role="dialog" aria-modal="true" aria-label="Primeira vez">
      <div>
        <p className="dica">
          Primeira vez{ids.length > 1 && ` · ${i + 1} de ${ids.length}`}
        </p>
        <h2>{l.titulo}</h2>
        <p>{l.texto}</p>
        <div className="lado-a-lado">
          <button className="laranja" onClick={pronto(ultima ? fechar : () => setI(i + 1))}>
            {ultima ? 'Entendi' : 'Próxima'}
          </button>
          <button className="aco" onClick={pronto(() => verGuia(l.slide))}>
            Ver no guia
          </button>
        </div>
      </div>
    </div>
  )
}

export function Explicacao({ l, verGuia }: { l: Licao; verGuia: (slide: string) => void }) {
  return (
    <div className="explicacao">
      <p>{l.texto}</p>
      <button className="discreto" onClick={() => verGuia(l.slide)}>
        Ver no guia
      </button>
    </div>
  )
}

export function Vistas({ verGuia }: { verGuia: (slide: string) => void }) {
  const vistas = mecanicasVistas()
  const [aberta, setAberta] = useState<string | null>(null)
  return (
    <>
      <p className="dica">O que já aconteceu com você, nas partidas e no laboratório. Toque para ver a regra.</p>
      <ul className="vistas">
        {MECANICAS.map((l) => (
          <li key={l.id}>
            <button aria-expanded={aberta === l.id} data-ok={vistas.includes(l.id)} onClick={() => setAberta(aberta === l.id ? null : l.id)}>
              <b>{vistas.includes(l.id) ? '✓' : ''}</b>
              {l.titulo}
            </button>
            {aberta === l.id && <Explicacao l={l} verGuia={verGuia} />}
          </li>
        ))}
      </ul>
    </>
  )
}
