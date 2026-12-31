import { useCallback, useEffect, useRef, useState } from 'react'
import { gravar, ler } from '../comum/guardar'
import { AvisoGirar, Tela, useGirar } from '../comum/Tela'
import {
  abertoComoApp,
  alternarTelaCheia,
  temTelaCheia,
  useTelaAcesa,
  useTelaCheia,
} from '../comum/telaCheia'
import { Indice } from './Indice'
import { Palco } from './Palco'
import { corDaFase, posicaoDoHash, slides } from './slides'
import { TelaDeInicio } from './TelaDeInicio'
import './guia.css'

const COLINHA = posicaoDoHash('#colinha')

function posicaoInicial() {
  const doLink = posicaoDoHash(location.hash)
  if (doLink >= 0) return doLink
  return Math.max(posicaoDoHash(`#${ler('slide') ?? ''}`), 0)
}

export function Guia() {
  const [posicao, setPosicao] = useState(posicaoInicial)
  const [indice, setIndice] = useState(false)
  const [passos, setPassos] = useState(false)
  const [barra, setBarra] = useState(true)
  const { girar, mudarGirar } = useGirar()
  const cheia = useTelaCheia()
  const relogio = useRef(0)
  useTelaAcesa()

  const slide = slides[posicao]

  /** Folhear troca o endereço; saltar por link ou índice permite voltar. */
  const ir = useCallback((para: number, salto = false) => {
    const i = Math.min(Math.max(para, 0), slides.length - 1)
    const endereco = `#/s/${slides[i].id}`
    if (location.hash !== endereco)
      history[salto ? 'pushState' : 'replaceState'](null, '', endereco)
    setPosicao(i)
  }, [])

  const mostrarBarra = useCallback((ms = 4000) => {
    clearTimeout(relogio.current)
    setBarra(true)
    relogio.current = window.setTimeout(() => setBarra(false), ms)
  }, [])

  const esconderBarra = () => {
    clearTimeout(relogio.current)
    setBarra(false)
  }

  useEffect(() => mostrarBarra(5000), [mostrarBarra])

  useEffect(() => {
    gravar('slide', slide.id)
    document.title = posicao ? `${slide.titulo} · WAR II` : slide.titulo
  }, [slide, posicao])

  useEffect(() => {
    if (posicaoDoHash(location.hash) < 0) ir(posicao)
    const mudou = () => {
      const i = posicaoDoHash(location.hash)
      if (i >= 0) setPosicao(i)
    }
    addEventListener('popstate', mudou)
    return () => removeEventListener('popstate', mudou)
    // Só na abertura: depois disso, quem manda é `ir`.
  }, [])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || passos) return
      if (e.key === 'Escape') return setIndice(false)
      if (indice) return
      if (e.key === 'Tab') return mostrarBarra(8000)
      // Espaço e Enter num botão ou link focado continuam sendo do botão.
      const focado = document.activeElement !== document.body
      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
          ir(posicao + 1)
          break
        case 'ArrowLeft':
        case 'PageUp':
          ir(posicao - 1)
          break
        case ' ':
          if (focado) return
          ir(posicao + (e.shiftKey ? -1 : 1))
          break
        case 'Home':
          ir(0)
          break
        case 'End':
          ir(slides.length - 1)
          break
        case 'f':
        case 'F':
          if (temTelaCheia) alternarTelaCheia()
          break
        default:
          return
      }
      e.preventDefault()
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [posicao, indice, passos, ir, mostrarBarra])

  return (
    <Tela
      girar={girar}
      emPe={(m) => (
        <>
          <AvisoGirar girada={m.girada} naoGirar={() => mudarGirar(false)} />
          {passos && <TelaDeInicio fechar={() => setPassos(false)} />}
        </>
      )}
    >
      {(m) => (
        <>
          <div
            className="leitura"
            inert={indice || passos}
            onPointerMove={(e) => e.pointerType === 'mouse' && !e.buttons && mostrarBarra(2500)}
          >
            <Palco
              medidas={m}
              posicao={posicao}
              aoGesto={(g) => {
                if (g === 'meio') barra ? esconderBarra() : mostrarBarra()
                else {
                  esconderBarra()
                  ir(posicao + (g === 'proximo' ? 1 : -1))
                }
              }}
              aoLink={(hash) => {
                const i = posicaoDoHash(hash)
                // Na própria Colinha, o ≡ não teria para onde ir: abre o índice.
                if (i === posicao && i === COLINHA) setIndice(true)
                else if (i >= 0) ir(i, true)
              }}
            />
            <div className="barra" data-visivel={barra} onFocus={() => mostrarBarra(8000)}>
              <button onClick={() => setIndice(true)}>
                <b aria-hidden="true">≡</b> Índice
              </button>
              <p>{posicao === 0 ? 'Deslize para passar' : slide.titulo}</p>
              {m.celularEmPe && (
                <button onClick={() => mudarGirar(!girar)}>{girar ? 'Não girar' : 'Girar'}</button>
              )}
              {temTelaCheia && !abertoComoApp && (
                <button onClick={alternarTelaCheia}>{cheia ? 'Sair da tela cheia' : 'Tela cheia'}</button>
              )}
              {!temTelaCheia && !abertoComoApp && (
                <button onClick={() => setPassos(true)}>Tela de Início</button>
              )}
              <div className="passar">
                <button aria-label="Página anterior" disabled={posicao === 0} onClick={() => ir(posicao - 1)}>
                  ‹
                </button>
                <span>
                  {posicao + 1}/{slides.length}
                </span>
                <button
                  aria-label="Próxima página"
                  disabled={posicao === slides.length - 1}
                  onClick={() => ir(posicao + 1)}
                >
                  ›
                </button>
              </div>
            </div>
            <div className="progresso" aria-hidden="true">
              <i
                style={{
                  transform: `scaleX(${(posicao + 1) / slides.length})`,
                  background: corDaFase(slide),
                }}
              />
            </div>
          </div>
          {indice && (
            <Indice
              posicao={posicao}
              fechar={() => setIndice(false)}
              escolher={(i) => {
                setIndice(false)
                esconderBarra()
                ir(i, true)
              }}
            />
          )}
        </>
      )}
    </Tela>
  )
}
