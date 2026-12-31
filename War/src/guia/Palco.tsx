import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import type { Medidas } from '../comum/Tela'
import {
  deslize,
  FOLGA,
  limitar,
  paraLocal,
  pinca,
  SEM_ZOOM,
  type Area,
  type Gesto,
  type Ponto,
  type Zoom,
} from '../comum/gestos'
import { SlideHtml } from './SlideHtml'
import { ALTURA, LARGURA } from './slides'

type Props = {
  medidas: Medidas
  posicao: number
  aoGesto: (g: Exclude<Gesto, null>) => void
  aoLink: (hash: string) => void
}

const linkEm = (e: Event) =>
  e.composedPath().find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement)

/** Margem em branco dos próprios slides, onde os botões podem ficar por cima. */
const MARGEM = { lado: 24, base: 16 }

/** Maior tamanho em que os botões cabem no espaço vazio, sem encostar em nenhum cartão. */
export function encaixar({ largura, altura }: Area) {
  if (largura <= 560) {
    // Celular em pé sem girar: o slide usa a largura toda e os botões ficam embaixo.
    const escala = Math.min(largura / LARGURA, Math.max(altura - 176, 0) / ALTURA)
    return { escala, x: (largura - LARGURA * escala) / 2, y: (altura - 176 - ALTURA * escala) / 2 }
  }
  const lado = largura >= 1000 ? 72 : 54
  const barra = 50
  const escala = Math.min(
    (largura - 2 * lado) / (LARGURA - 2 * MARGEM.lado),
    (altura - barra) / (ALTURA - MARGEM.base),
  )
  return {
    escala: Math.max(escala, 0),
    x: (largura - LARGURA * escala) / 2,
    y: Math.max((altura - barra - (ALTURA - MARGEM.base) * escala) / 2, 0),
  }
}

/** O slide de 1260 × 600, escalado inteiro, com deslizar, pinça e toque duplo. */
export function Palco({ medidas: m, posicao, aoGesto, aoLink }: Props) {
  const camada = useRef<HTMLDivElement>(null)
  const zoom = useRef<Zoom>(SEM_ZOOM)
  const dedos = useRef(new Map<number, Ponto>())
  const inicio = useRef({ p: { x: 0, y: 0 }, t: 0, zoom: SEM_ZOOM, dedos: [] as Ponto[] })
  const arrastou = useRef(false)
  const foiPinca = useRef(false)
  const ultimoToque = useRef(0)

  const area = useRef<HTMLDivElement>(null)
  const [a, setA] = useState<Area>({ largura: 0, altura: 0 })
  useLayoutEffect(() => {
    const el = area.current!
    // Medidas de layout: não mudam com o giro por CSS.
    const medir = () =>
      setA((antes) =>
        antes.largura === el.clientWidth && antes.altura === el.clientHeight
          ? antes
          : { largura: el.clientWidth, altura: el.clientHeight },
      )
    medir()
    const olheiro = new ResizeObserver(medir)
    olheiro.observe(el)
    return () => olheiro.disconnect()
  }, [])

  const { escala, x, y } = encaixar(a)

  /** Do toque na tela física para dentro da área do slide. */
  const local = (e: PointerEvent): Ponto => {
    const p = paraLocal({ x: e.clientX, y: e.clientY }, m)
    const el = area.current!
    return { x: p.x - el.offsetLeft, y: p.y - el.offsetTop }
  }

  const pintar = (z: Zoom, arrasto = 0) => {
    if (camada.current)
      camada.current.style.transform =
        z.s === 1 && !arrasto ? '' : `translate(${z.x + arrasto}px, ${z.y}px) scale(${z.s})`
  }

  // Slide novo ou tela virada: volta ao tamanho normal.
  useEffect(() => {
    zoom.current = SEM_ZOOM
    pintar(SEM_ZOOM)
  }, [posicao, a])

  const recomecar = () => {
    const pontos = [...dedos.current.values()]
    inicio.current = {
      p: pontos[0],
      t: performance.now(),
      zoom: zoom.current,
      dedos: pontos,
    }
  }

  const desceu = (e: PointerEvent) => {
    if (e.button !== 0 || dedos.current.size >= 2) return
    dedos.current.set(e.pointerId, local(e))
    if (dedos.current.size === 1) {
      arrastou.current = false
      foiPinca.current = false
    } else {
      foiPinca.current = true
      arrastou.current = true
    }
    recomecar()
  }

  const moveu = (e: PointerEvent) => {
    if (!dedos.current.has(e.pointerId)) return
    const p = local(e)
    dedos.current.set(e.pointerId, p)
    const pontos = [...dedos.current.values()]
    const { p: de, zoom: antes, dedos: antesDedos } = inicio.current

    if (pontos.length === 2) {
      zoom.current = pinca(antes, antesDedos as [Ponto, Ponto], pontos as [Ponto, Ponto], a)
      pintar(zoom.current)
      return
    }
    const dx = p.x - de.x
    const dy = p.y - de.y
    if (!arrastou.current) {
      if (Math.hypot(dx, dy) < FOLGA) return
      arrastou.current = true
      // Só agora: capturar no começo roubaria o toque dos links do slide.
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    if (zoom.current.s > 1) {
      zoom.current = limitar({ s: antes.s, x: antes.x + dx, y: antes.y + dy }, a)
      pintar(zoom.current)
    } else if (!foiPinca.current && Math.abs(dx) > Math.abs(dy)) {
      pintar(SEM_ZOOM, dx * 0.6)
    }
  }

  const subiu = (e: PointerEvent) => {
    const p = dedos.current.get(e.pointerId)
    if (!p) return
    dedos.current.delete(e.pointerId)
    if (dedos.current.size) {
      recomecar() // sobrou um dedo da pinça: continua como arrasto do zoom
      return
    }
    pintar(zoom.current)
    if (e.type === 'pointercancel' || foiPinca.current) return

    if (arrastou.current) {
      if (zoom.current.s > 1) return
      const g = deslize(inicio.current.p, p, performance.now() - inicio.current.t)
      if (g) aoGesto(g)
      return
    }
    if (zoom.current.s > 1 && !linkEm(e.nativeEvent)) {
      // Toque duplo volta ao tamanho normal.
      const agora = performance.now()
      if (agora - ultimoToque.current < 320) {
        zoom.current = SEM_ZOOM
        pintar(SEM_ZOOM)
        ultimoToque.current = 0
      } else ultimoToque.current = agora
    }
  }

  return (
    <div
      ref={area}
      className="area"
      onPointerDown={desceu}
      onPointerMove={moveu}
      onPointerUp={subiu}
      onPointerCancel={subiu}
      onDragStart={(e) => e.preventDefault()}
      onClick={(e) => {
        const link = linkEm(e.nativeEvent)
        if (!link) return
        e.preventDefault()
        if (!arrastou.current || e.detail === 0) aoLink(link.hash)
      }}
    >
      <div ref={camada} className="camada">
        <div
          className="palco"
          style={{
            width: LARGURA,
            height: ALTURA,
            left: x,
            top: y,
            transform: `scale(${escala})`,
          }}
        >
          <SlideHtml posicao={posicao} />
        </div>
      </div>
    </div>
  )
}
