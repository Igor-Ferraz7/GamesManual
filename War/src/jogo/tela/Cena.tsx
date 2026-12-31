import { memo } from 'react'
import { continentes, doContinente, fronteira, territorio, territorios } from '../../comum/tabuleiro'
import { APAGADA, LADO, misturar } from './Peca'

const FUNDURA = 7

/** Tira os pontos colados uns nos outros. Contorno grosso não mostra a diferença, e o zoom fica leve. */
const simples = (path: string, folga: number) =>
  path
    .split('Z')
    .filter(Boolean)
    .map((anel) => {
      const pontos = anel.slice(1).split('L').map((p) => p.split(',').map(Number))
      let u = pontos[0]
      const ficam = pontos.filter((p, i) => {
        if (i && Math.hypot(p[0] - u[0], p[1] - u[1]) < folga) return false
        u = p
        return true
      })
      return ficam.length > 2 ? `M${ficam.map((p) => p.join()).join('L')}Z` : ''
    })
    .join('')

const NEON = continentes.map((c) => {
  const ts = doContinente(c.id)
  return {
    id: c.id,
    cor: misturar(c.cor, '#ffffff', 0.12),
    brilho: ts.map((t) => simples(t.path, 9)).join(''),
    d: ts.map((t) => simples(t.path, 1.6)).join(''),
  }
})

/** Embaixo dos territórios: brilho e contorno de cada continente, e a lateral em relevo na cor do dono. */
export const Relevo = memo(
  ({ donos }: { donos: string }) => {
    const lista = donos.split(',')
    return (
      <g strokeLinejoin="round" pointerEvents="none">
        {NEON.map((n) => (
          <path key={n.id} d={n.brilho} transform="translate(0 3)" fill="none" stroke={n.cor} strokeWidth="19" strokeOpacity=".16" />
        ))}
        {NEON.map((n) => (
          <g key={n.id} fill={n.cor} stroke={n.cor} strokeWidth="6.5">
            <path d={n.d} transform={`translate(0 ${FUNDURA})`} />
            <path d={n.d} />
          </g>
        ))}
        {[...new Set(lista)].map((dono) => {
          const d = territorios.flatMap((t, i) => (lista[i] === dono ? simples(t.path, 1.2) : [])).join('')
          const cor = LADO[dono] ?? APAGADA.branco
          return (
            <g key={dono} fill={cor}>
              <path d={d} transform={`translate(0 ${FUNDURA})`} />
              <path d={d} transform={`translate(0 ${FUNDURA / 2})`} />
            </g>
          )
        })}
      </g>
    )
  },
)

// Etiquetas no mar: onde fica o disco, para que lado vai o nome e onde o fio encosta na terra.
const ETIQUETAS: Record<string, { x: number; y: number; fio: [number, number] }> = {
  AN: { x: -598, y: -312, fio: [-540, -262] },
  AS: { x: -186, y: 156, fio: [-204, 98] },
  EU: { x: -88, y: -326, fio: [2, -286] },
  AF: { x: 132, y: 148, fio: [66, 118] },
  ASI: { x: 500, y: -92, fio: [452, -112] },
  OC: { x: 236, y: 92, fio: [372, 104] },
}

/** Bônus de cada continente: maioria em cima, inteiro embaixo. */
export const Etiquetas = ({ px }: { px: number }) => (
  <g className="etiquetas">
    {continentes.map((c) => {
      const { x, y, fio } = ETIQUETAS[c.id]
      return (
        <g key={c.id}>
          <path d={`M${x} ${y}L${fio[0]} ${fio[1]}`} stroke={c.cor} strokeWidth={1.3 * px} fill="none" />
          <g transform={`translate(${x} ${y}) scale(${px})`}>
            <circle r="10" fill={c.cor} stroke="#fff" strokeWidth="1.2" />
            <text className="bonus" y="4.2" fontSize="12">
              +{c.bonusMaioria}
            </text>
            <text className="continente" x="14" y="-1" fontSize="11.5">
              {c.nome}
            </text>
            <text className="inteiro" x="14" y="10" fontSize="10.5">
              inteira +{c.bonusInteiro}
            </text>
          </g>
        </g>
      )
    })}
  </g>
)

/** De onde para onde. Some quando a linha daria a volta no mundo (Alasca e Vladivostok). */
export function Seta({ de, para, cor, px }: { de: string; para: string; cor: string; px: number }) {
  const [x0, y0] = territorio(de).ficha
  const [x1, y1] = territorio(para).ficha
  const longe = Math.hypot(x1 - x0, y1 - y0)
  if (fronteira(de, para) && Math.abs(x1 - x0) > 500) return null
  const [ux, uy] = [(x1 - x0) / longe, (y1 - y0) / longe]
  const peca = Math.min(14 * px, longe * 0.3)
  const ponta = 11 * px
  const [ax, ay] = [x0 + ux * peca, y0 + uy * peca]
  const [bx, by] = [x1 - ux * peca, y1 - uy * peca]
  const [mx, my] = [bx - ux * ponta, by - uy * ponta]
  const l = 6.5 * px
  const d = `M${ax} ${ay}L${mx} ${my}M${bx} ${by}L${mx - uy * l} ${my + ux * l}L${mx + uy * l} ${my - ux * l}Z`
  return (
    <g className="seta" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} fill="#fff" stroke="#fff" strokeWidth={7 * px} />
      <path d={d} fill={cor} stroke={cor} strokeWidth={3.5 * px} />
    </g>
  )
}
