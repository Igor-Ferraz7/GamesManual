import { useRef, useState, type PointerEvent } from 'react'
import { abertoComoApp, alternarTelaCheia, temTelaCheia, useTelaCheia } from '../comum/telaCheia'
import { slides, trilha } from './slides'

type Ir = { posicao: number; ir: (i: number) => void }

/** Botão grande, sempre à vista, ao lado do slide. */
export function Passar({ lado, posicao, ir }: Ir & { lado: 'voltar' | 'avancar' }) {
  const para = posicao + (lado === 'avancar' ? 1 : -1)
  return (
    <button
      className={`passar ${lado}`}
      disabled={!slides[para]}
      onClick={(e) => {
        // Solta o foco do toque, para a barra de espaço continuar avançando.
        if (e.detail) e.currentTarget.blur()
        ir(para)
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={lado === 'avancar' ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'} />
      </svg>
      <span>{lado === 'avancar' ? 'Avançar' : 'Voltar'}</span>
    </button>
  )
}

const BOLINHA = 24

/** Arraste para pular para qualquer página. As cores são as fases do jogo. */
export function Pular({ posicao, ir, girada }: Ir & { girada: boolean }) {
  const [arrasto, setArrasto] = useState<number | null>(null)
  const faixa = useRef<HTMLInputElement>(null)
  const mostrada = arrasto ?? posicao

  // O arrasto do navegador não acompanha o dedo com a tela girada por CSS. Este acompanha.
  const naPosicao = (e: PointerEvent) => {
    const r = faixa.current!.getBoundingClientRect()
    const [ponto, tamanho] = girada ? [e.clientY - r.top, r.height] : [e.clientX - r.left, r.width]
    const t = (ponto - BOLINHA / 2) / (tamanho - BOLINHA)
    return Math.round(Math.min(Math.max(t, 0), 1) * (slides.length - 1))
  }

  return (
    <div className="pular">
      <div
        className="faixa"
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          setArrasto(naPosicao(e))
        }}
        onPointerMove={(e) => arrasto !== null && setArrasto(naPosicao(e))}
        onPointerUp={(e) => {
          if (arrasto === null) return
          ir(naPosicao(e))
          setArrasto(null)
        }}
        onPointerCancel={() => setArrasto(null)}
      >
        <input
          ref={faixa}
          type="range"
          min={0}
          max={slides.length - 1}
          value={mostrada}
          aria-label="Pular para a página"
          aria-valuetext={`${mostrada + 1}: ${slides[mostrada].titulo}`}
          style={{ backgroundImage: trilha }}
          onChange={(e) => ir(+e.currentTarget.value)}
        />
      </div>
      <output>
        {mostrada + 1}/{slides.length}
      </output>
      {arrasto !== null && (
        <p className="destino">
          <b>{arrasto + 1}</b> {slides[arrasto].titulo}
        </p>
      )}
    </div>
  )
}

/** Tela cheia onde existe; onde não existe (iPhone), como instalar. */
export function BotaoTelaCheia({ verPassos }: { verPassos: () => void }) {
  const cheia = useTelaCheia()
  if (abertoComoApp) return null
  return temTelaCheia ? (
    <button className="botao" onClick={alternarTelaCheia}>
      {cheia ? 'Sair da tela cheia' : 'Tela cheia'}
    </button>
  ) : (
    <button className="botao" onClick={verPassos}>
      Instalar
    </button>
  )
}
