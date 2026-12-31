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

const ICONES = {
  inicio: 'M4 11.5L12 4l8 7.5M6.5 10v9.5h11V10M10 19.5V14h4v5.5',
  indice: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  cheia: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  sair: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
  instalar: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M4 15v5h16v-5',
  girar: 'M8 3.5h8v17H8zM4 9a9 9 0 0 0 0 6M20 9a9 9 0 0 1 0 6',
  voltar: 'M20 12H5M11 5.5L4.5 12l6.5 6.5',
  mao: 'M9 12V5.5a1.7 1.7 0 0 1 3.4 0V11l5.2 1.200c1 .25 1.7 1.1 1.6 2.200l-.5 6.100h-7.500L6.5 15.500c-1.2-1.7.8-3.2 2.5-1.5',
  olho: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6',
}

type Botao = { icone: keyof typeof ICONES; nome: string; rotulo?: boolean; classe?: string; aoTocar: () => void }

/** Botão flutuante. O nome aparece quando `rotulo`, ou quando a tela é larga. */
export function Botao({ icone, nome, rotulo = false, classe = '', aoTocar }: Botao) {
  return (
    <button className={`botao ${classe}`} data-rotulo={rotulo} title={nome} onClick={aoTocar}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={ICONES[icone]} />
      </svg>
      <span>{nome}</span>
    </button>
  )
}

/** Tela cheia onde existe; onde não existe (iPhone), como instalar. */
export function BotaoTelaCheia({ verPassos, rotulo }: { verPassos: () => void; rotulo?: boolean }) {
  const cheia = useTelaCheia()
  if (abertoComoApp) return null
  return temTelaCheia ? (
    <Botao icone={cheia ? 'sair' : 'cheia'} nome={cheia ? 'Sair da tela cheia' : 'Tela cheia'} rotulo={rotulo} aoTocar={alternarTelaCheia} />
  ) : (
    <Botao icone="instalar" nome="Instalar" rotulo={rotulo} aoTocar={verPassos} />
  )
}
