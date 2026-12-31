import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { gravar, ler } from './guardar'
import './tela.css'

export type Medidas = {
  /** Tamanho útil, já do ponto de vista de quem lê (largura > altura quando girada). */
  largura: number
  altura: number
  /** Canto da área útil na tela física. */
  esquerda: number
  topo: number
  /** Conteúdo girado 90° por CSS: celular em pé mostrando a página deitada. */
  girada: boolean
  /** É um celular em pé, então faz sentido oferecer girar ou não. */
  celularEmPe: boolean
}

const VAZIA: Medidas = {
  largura: 0,
  altura: 0,
  esquerda: 0,
  topo: 0,
  girada: false,
  celularEmPe: false,
}

const Contexto = createContext(VAZIA)
/** Medidas da tela, para converter toques em qualquer componente (ver paraLocal). */
export const useMedidas = () => useContext(Contexto)

export function useGirar() {
  const [girar, setGirar] = useState(() => ler('girar') !== 'nao')
  return {
    girar,
    mudarGirar(valor: boolean) {
      setGirar(valor)
      gravar('girar', valor ? 'sim' : 'nao')
    },
  }
}

type Props = {
  girar: boolean
  children: (m: Medidas) => ReactNode
  /** Camada que nunca gira: avisos para quem ainda está com o celular em pé. */
  emPe?: (m: Medidas) => ReactNode
}

/** Área útil da tela, sem recortes nem barras, girada quando o celular está em pé. */
export function Tela({ girar, children, emPe }: Props) {
  const moldura = useRef<HTMLDivElement>(null)
  const [m, setM] = useState(VAZIA)

  useLayoutEffect(() => {
    const toque = window.matchMedia('(pointer: coarse)')
    const medir = () => {
      const el = moldura.current
      if (!el) return
      const vv = window.visualViewport
      // Multiplicar pelo zoom devolve o tamanho da tela sem a pinça do navegador.
      const w = vv ? vv.width * vv.scale : window.innerWidth
      const h = vv ? vv.height * vv.scale : window.innerHeight
      el.style.width = `${w}px`
      el.style.height = `${h}px`
      // O padding da moldura é a área segura (recorte da câmera, barra de gestos).
      const s = getComputedStyle(el)
      const esquerda = parseFloat(s.paddingLeft)
      const topo = parseFloat(s.paddingTop)
      const livreX = w - esquerda - parseFloat(s.paddingRight)
      const livreY = h - topo - parseFloat(s.paddingBottom)
      const celularEmPe = toque.matches && w < h && w < 600
      const girada = celularEmPe && girar
      setM({
        largura: girada ? livreY : livreX,
        altura: girada ? livreX : livreY,
        esquerda,
        topo,
        girada,
        celularEmPe,
      })
    }
    medir()
    const vv = window.visualViewport
    vv?.addEventListener('resize', medir)
    window.addEventListener('resize', medir)
    return () => {
      vv?.removeEventListener('resize', medir)
      window.removeEventListener('resize', medir)
    }
  }, [girar])

  return (
    <div ref={moldura} className="moldura">
      <div
        className="tela"
        data-girada={m.girada}
        style={{
          width: m.largura,
          height: m.altura,
          transform: m.girada ? `translateX(${m.altura}px) rotate(90deg)` : undefined,
        }}
      >
        <Contexto.Provider value={m}>{m.largura > 0 && children(m)}</Contexto.Provider>
      </div>
      {emPe?.(m)}
    </div>
  )
}

/** "Vire o celular", por 3 segundos, sempre que a tela passa a ficar girada. */
export function AvisoGirar({ girada, naoGirar }: { girada: boolean; naoGirar: () => void }) {
  const [visivel, setVisivel] = useState(false)
  useEffect(() => {
    setVisivel(girada)
    if (!girada) return
    const t = setTimeout(() => setVisivel(false), 3000)
    return () => clearTimeout(t)
  }, [girada])

  if (!visivel) return null
  return (
    <div className="aviso-girar" role="status">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <rect x="11" y="5" width="12" height="24" rx="2.5" />
        <path d="M4 12a14 14 0 0 1 5-7M4 12l-1-5M4 12l5-1" />
      </svg>
      <b>Vire o celular</b>
      <button onClick={naoGirar}>Não girar</button>
    </div>
  )
}
