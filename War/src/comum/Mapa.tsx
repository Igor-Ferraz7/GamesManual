import {
  memo,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react'
import mapa from '../../war2-base/dados/mapa.json'
import { FOLGA, limitar, paraLocal, pinca, SEM_ZOOM, type Area, type Ponto, type Zoom } from './gestos'
import { useMedidas } from './Tela'
import { caixa, doContinente, fronteiras, territorio, territorios, type Caixa } from './tabuleiro'
import './mapa.css'

const [VX, VY, VL, VA] = mapa.viewBox
// Do mais largo para o mais perto da costa.
const ANEIS = [...mapa.aneisDeCosta].reverse().map((d, i) => ({ d, cor: ['#c2dee2', '#cce3e7', '#d8eaec'][i] }))

export type ControleDoMapa = {
  focar: (continente: string | null) => void
  /** Garante a origem e os alvos à vista, fora do cartão. Diz se precisou mexer no mapa. */
  mostrar: (origem: string, alvos: string[], cartao: 'esquerda' | 'direita') => boolean
}

type Props = {
  /** Cor de cada território. Sem isto, a cor própria do mapa. */
  cor?: (id: string) => string | undefined
  /** Territórios com contorno forte. */
  fortes?: string[]
  /** Nomes sempre visíveis. Os outros aparecem quando há zoom. */
  nomes?: string[]
  /** Sequência de territórios ligada por uma linha. */
  trajeto?: string[]
  aoTocar?: (id: string) => void
  /** Dedo parado em cima: repete enquanto segurar. */
  aoSegurar?: (id: string) => void
  /** Peças por cima do mapa, no lugar das marcas de Centro. `px` é 1 pixel da tela. */
  pecas?: (px: number) => ReactNode
  /** No lugar do mar claro e da sombra. */
  fundo?: ReactNode
  /** Largura do cartão que fica por cima de um dos lados. */
  margem?: number
  /** Continente mostrado de perto ao abrir. */
  foco?: string
  controle?: Ref<ControleDoMapa>
  rotulo: string
}

/** Tudo que não muda com seleção nem zoom. */
const Fundo = memo(() => (
  <>
    {ANEIS.map((a) => (
      <path key={a.cor} d={a.d} fill={a.cor} />
    ))}
    <path d={mapa.sombraDaTerra} fillRule="evenodd" transform="translate(0,3)" fill="#0F2430" opacity=".38" />
  </>
))

const Pais = memo(({ id, d, cor, nome }: { id: string; d: string; cor: string; nome: string }) => (
  <path data-id={id} d={d} fill={cor}>
    <title>{nome}</title>
  </path>
))

const LINHAS = fronteiras.flatMap((f) => {
  if (!f.de || !f.ate) return []
  if (f.tipo !== 'volta') return [{ chave: `${f.a}-${f.b}`, de: f.de, ate: f.ate }]
  // Alasca e Vladivostok: a linha sai por uma borda e volta pela outra.
  return [
    { chave: `${f.a}-volta`, de: f.de, ate: [VX, f.de[1]] },
    { chave: `${f.b}-volta`, de: f.ate, ate: [VX + VL, f.ate[1]] },
  ]
})

const juntar = (cs: Caixa[]): Caixa => ({
  x0: Math.min(...cs.map((c) => c.x0)),
  y0: Math.min(...cs.map((c) => c.y0)),
  x1: Math.max(...cs.map((c) => c.x1)),
  y1: Math.max(...cs.map((c) => c.y1)),
})

/** Mapa com toque, pinça, arraste e roda do mouse. Serve ao guia e ao jogo. */
export function Mapa({ cor, fortes = [], nomes = [], trajeto, aoTocar, aoSegurar, pecas, fundo, margem = 0, foco, controle, rotulo }: Props) {
  const medidas = useMedidas()
  const caixaRef = useRef<HTMLDivElement>(null)
  const grupo = useRef<SVGGElement>(null)
  const [a, setA] = useState<Area>({ largura: 0, altura: 0 })
  const [zoom, setZoom] = useState<Zoom>(SEM_ZOOM)
  const vivo = useRef<Zoom>(SEM_ZOOM)
  const animacao = useRef(0)

  // Do mapa para a área, sem zoom: inteiro e centralizado.
  const base = Math.min(a.largura / VL, a.altura / VA)
  const ox = (a.largura - VL * base) / 2 - VX * base
  const oy = (a.altura - VA * base) / 2 - VY * base
  const matriz = (z: Zoom) =>
    `matrix(${z.s * base} 0 0 ${z.s * base} ${z.x + z.s * ox} ${z.y + z.s * oy})`
  const pintar = (z: Zoom) => {
    vivo.current = z
    grupo.current?.setAttribute('transform', matriz(z))
  }

  useLayoutEffect(() => {
    const el = caixaRef.current!
    const medir = () => setA({ largura: el.clientWidth, altura: el.clientHeight })
    medir()
    const olheiro = new ResizeObserver(medir)
    olheiro.observe(el)
    return () => olheiro.disconnect()
  }, [])

  // Com cartão por cima, o mapa inteiro encosta no outro lado: só o oceano fica embaixo dele.
  const inteiro: Zoom = margem ? { s: 0.94, x: a.largura * 0.09, y: a.altura * 0.03 } : SEM_ZOOM
  const zoomEm = (continente: string | null): Zoom =>
    continente && base ? enquadrar(juntar(doContinente(continente).map((t) => caixa(t.id)))) : inteiro

  const enquadrar = (c: Caixa): Zoom => {
    const s = Math.min(6, Math.max(1, Math.min(a.largura / ((c.x1 - c.x0) * base), a.altura / ((c.y1 - c.y0) * base)) * 0.8))
    return limitar(
      {
        s,
        x: a.largura / 2 - s * (((c.x0 + c.x1) / 2) * base + ox),
        y: a.altura / 2 - s * (((c.y0 + c.y1) / 2) * base + oy),
      },
      a,
    )
  }

  const irPara = (ate: Zoom) => {
    cancelAnimationFrame(animacao.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      pintar(ate)
      return setZoom(ate)
    }
    const de = vivo.current
    const comeco = performance.now()
    const quadro = (agora: number) => {
      const t = Math.min((agora - comeco) / 260, 1)
      const k = 1 - (1 - t) ** 3
      pintar({ s: de.s + (ate.s - de.s) * k, x: de.x + (ate.x - de.x) * k, y: de.y + (ate.y - de.y) * k })
      if (t < 1) animacao.current = requestAnimationFrame(quadro)
      else setZoom(ate)
    }
    animacao.current = requestAnimationFrame(quadro)
  }
  useEffect(() => () => cancelAnimationFrame(animacao.current), [])
  useImperativeHandle(controle, () => ({
    focar: (c) => irPara(zoomEm(c)),
    mostrar(origem, alvos, cartao) {
      const pontos = [origem, ...alvos].map((id) => territorio(id).ficha)
      const z = vivo.current
      const naTela = pontos.map(([x, y]) => [z.x + z.s * (x * base + ox), z.y + z.s * (y * base + oy)])
      const [x0, x1] = cartao === 'esquerda' ? [margem, a.largura] : [0, a.largura - margem]
      const visiveis = naTela.every(([x, y]) => x > x0 + 16 && x < x1 - 16 && y > 14 && y < a.altura - 14)
      const c = caixa(origem)
      if (visiveis && Math.min(c.x1 - c.x0, c.y1 - c.y0) * base * z.s >= 44) return false

      const xs = pontos.map((p) => p[0])
      const ys = pontos.map((p) => p[1])
      const [l, r, cima, baixo] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      const s = Math.min(3.2, (x1 - x0 - 90) / ((r - l) * base || 1), (a.altura - 90) / ((baixo - cima) * base || 1))
      // Alasca e Vladivostok ficam nas pontas: aí só o mapa inteiro mostra os dois.
      const ate =
        s < 1
          ? inteiro
          : limitar(
              { s, x: (x0 + x1) / 2 - s * (((l + r) / 2) * base + ox), y: a.altura / 2 - s * (((cima + baixo) / 2) * base + oy) },
              a,
              margem,
            )
      if (Math.abs(ate.s - z.s) < 0.05 && Math.hypot(ate.x - z.x, ate.y - z.y) < 8) return false
      irPara(ate)
      return true
    },
  }))

  // Ao abrir ou virar a tela, volta ao enquadramento inicial.
  useLayoutEffect(() => {
    const z = zoomEm(foco ?? null)
    pintar(z)
    setZoom(z)
  }, [a, foco])

  // Gestos
  const dedos = useRef(new Map<number, Ponto>())
  const inicio = useRef({ zoom: SEM_ZOOM, dedos: [] as Ponto[] })
  const arrastou = useRef(false)
  const segurando = useRef(0)
  const segurou = useRef(false)
  const soltar = () => clearTimeout(segurando.current)
  useEffect(() => soltar, [])

  const local = (e: { clientX: number; clientY: number }): Ponto => {
    const el = caixaRef.current!
    let p = paraLocal({ x: e.clientX, y: e.clientY }, medidas)
    for (let n: HTMLElement | null = el; n && !n.classList.contains('tela'); n = n.offsetParent as HTMLElement | null)
      p = { x: p.x - n.offsetLeft, y: p.y - n.offsetTop }
    return p
  }
  // A função muda a cada desenho. Quem está segurando usa sempre a atual.
  const segurar = useRef(aoSegurar)
  segurar.current = aoSegurar
  const recomecar = () => (inicio.current = { zoom: vivo.current, dedos: [...dedos.current.values()] })

  const desceu = (e: PointerEvent) => {
    if (e.button !== 0 || dedos.current.size >= 2) return
    cancelAnimationFrame(animacao.current)
    dedos.current.set(e.pointerId, local(e))
    arrastou.current = dedos.current.size > 1
    recomecar()
    soltar()
    segurou.current = false
    const id = (e.target as Element).closest('[data-id]')?.getAttribute('data-id')
    if (!id || arrastou.current || !segurar.current) return
    const repetir = () => {
      segurou.current = true
      segurar.current?.(id)
      segurando.current = window.setTimeout(repetir, 130)
    }
    segurando.current = window.setTimeout(repetir, 420)
  }
  const moveu = (e: PointerEvent) => {
    if (!dedos.current.has(e.pointerId)) return
    dedos.current.set(e.pointerId, local(e))
    const agora = [...dedos.current.values()]
    const { zoom: antes, dedos: de } = inicio.current
    if (agora.length === 2) return pintar(pinca(antes, de as [Ponto, Ponto], agora as [Ponto, Ponto], a, margem))
    const dx = agora[0].x - de[0].x
    const dy = agora[0].y - de[0].y
    if (!arrastou.current) {
      if (Math.hypot(dx, dy) < FOLGA) return
      soltar()
      arrastou.current = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    pintar(limitar({ s: antes.s, x: antes.x + dx, y: antes.y + dy }, a, margem))
  }
  const subiu = (e: PointerEvent) => {
    soltar()
    if (!dedos.current.delete(e.pointerId)) return
    if (dedos.current.size) return recomecar()
    setZoom(vivo.current)
    if (arrastou.current || segurou.current || e.type === 'pointercancel') return
    const id = (e.target as Element).closest('[data-id]')?.getAttribute('data-id')
    if (id) aoTocar?.(id)
  }

  useEffect(() => {
    const el = caixaRef.current!
    let fim = 0
    const roda = (e: WheelEvent) => {
      e.preventDefault()
      const p = local(e)
      const antes = vivo.current
      const s = Math.min(6, Math.max(1, antes.s * Math.exp(-e.deltaY * 0.0015)))
      pintar(limitar({ s, x: p.x - ((p.x - antes.x) / antes.s) * s, y: p.y - ((p.y - antes.y) / antes.s) * s }, a, margem))
      clearTimeout(fim)
      fim = window.setTimeout(() => setZoom(vivo.current), 120)
    }
    el.addEventListener('wheel', roda, { passive: false })
    return () => el.removeEventListener('wheel', roda)
  })

  const px = 1 / (zoom.s * base || 1) // 1 pixel da tela, em unidades do mapa
  const paises = useMemo(
    () => territorios.map((t) => <Pais key={t.id} id={t.id} d={t.path} nome={t.nome} cor={cor?.(t.id) ?? t.cor} />),
    [cor],
  )
  const comNome = new Set(nomes)
  const perto = zoom.s * base > 0.95
  const nomesNoMapa = territorios.map((t) =>
    perto || comNome.has(t.id) ? (
      // Com peça, o nome vai embaixo dela (em cima, no extremo sul): o número nunca fica tapado.
      <text key={t.id} x={pecas ? t.ficha[0] : t.rotulo[0]} y={pecas ? t.ficha[1] + (t.ficha[1] > 100 ? -17 : 26) * px : t.rotulo[1]} fontSize={(comNome.has(t.id) ? 15 : 13) * px} strokeWidth={3.5 * px}>
        {t.nome}
      </text>
    ) : null,
  )

  return (
    <div
      ref={caixaRef}
      className="mapa"
      onPointerDown={desceu}
      onPointerMove={moveu}
      onPointerUp={subiu}
      onPointerCancel={subiu}
    >
      <svg width={a.largura} height={a.altura} role="img" aria-label={rotulo}>
        <g ref={grupo} transform={matriz(zoom)}>
          {fundo ?? <Fundo />}
          {/* Área de toque de 44 px para quem é pequeno. Fica embaixo: tocar no vizinho vale o vizinho. */}
          {territorios.map((t) => {
            const c = caixa(t.id)
            if (Math.min(c.x1 - c.x0, c.y1 - c.y0) > 44 * px) return null
            return (
              <circle key={t.id} data-id={t.id} cx={(c.x0 + c.x1) / 2} cy={(c.y0 + c.y1) / 2} r={22 * px} fill="transparent" />
            )
          })}
          <g className="paises" strokeWidth={1.3 * Math.min(1, px * 1.2)}>
            {paises}
          </g>
          <g className="linhas" strokeWidth={1.6 * px} strokeDasharray={`${4 * px} ${3 * px}`}>
            {LINHAS.map((l) => (
              <line key={l.chave} x1={l.de[0]} y1={l.de[1]} x2={l.ate[0]} y2={l.ate[1]} />
            ))}
          </g>
          <g className="fortes" strokeWidth={2.6 * px}>
            {fortes.map((id) => (
              <path key={id} d={territorios.find((t) => t.id === id)!.path} />
            ))}
          </g>
          {trajeto && trajeto.length > 1 && <Trajeto ids={trajeto} px={px} />}
          {/* Os nomes ficam atrás das peças: número nenhum pode sumir. */}
          {pecas && nomesNoMapa}
          {pecas
            ? <g className="pecas">{pecas(px)}</g>
            : territorios.map((t) =>
            t.centro ? (
              <g key={t.id} className="centro" transform={`translate(${t.ficha[0]} ${t.ficha[1]}) scale(${px * (perto ? 1 : 0.7)})`}>
                <circle r="8" fill="#fff" stroke="#0F2430" strokeWidth="2.6" />
                <path d="M0-8v4M0 8V4M-8 0h4M8 0H4" stroke="#0F2430" strokeWidth="2" />
                <circle r="2.4" fill="#D7352B" />
              </g>
            ) : null,
          )}
          {!pecas && nomesNoMapa}
        </g>
      </svg>
      {pecas && (zoom.s > 1.05 || Math.abs(zoom.x - inteiro.x) > 20) && (
        <button className="ver-tudo" onPointerDown={(e) => e.stopPropagation()} onClick={() => irPara(inteiro)}>
          Ver tudo
        </button>
      )}
    </div>
  )
}

function Trajeto({ ids, px }: { ids: string[]; px: number }) {
  const ponto = (id: string) => territorios.find((t) => t.id === id)!.ficha
  return (
    <g className="trajeto" strokeWidth={4 * px}>
      {ids.slice(1).map((id, i) => {
        const [x1, y1] = ponto(ids[i])
        const [x2, y2] = ponto(id)
        // Pela borda do mapa (Alasca e Vladivostok), a linha não atravessa o mundo.
        if (Math.abs(x1 - x2) > VL / 2) {
          const lado = x1 < x2 ? [VX, VX + VL] : [VX + VL, VX]
          return (
            <g key={id}>
              <line x1={x1} y1={y1} x2={lado[0]} y2={y1} />
              <line x1={x2} y1={y2} x2={lado[1]} y2={y2} />
            </g>
          )
        }
        return <line key={id} x1={x1} y1={y1} x2={x2} y2={y2} />
      })}
      {ids.map((id) => (
        <circle key={id} cx={ponto(id)[0]} cy={ponto(id)[1]} r={5 * px} />
      ))}
    </g>
  )
}
