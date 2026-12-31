import { memo } from 'react'
import { continentes, doContinente, territorios } from '../../comum/tabuleiro'
import { APAGADA, LADO, misturar } from './Peca'

const FUNDURA = 7
const NEON = continentes.map((c) => ({
  id: c.id,
  cor: misturar(c.cor, '#ffffff', 0.12),
  d: doContinente(c.id)
    .map((t) => t.path)
    .join(''),
}))

/** Embaixo dos territórios: brilho e contorno de cada continente, e a lateral em relevo na cor do dono. */
export const Relevo = memo(
  ({ donos }: { donos: string }) => {
    const lista = donos.split(',')
    return (
      <g strokeLinejoin="round" pointerEvents="none">
        {NEON.map((n) => (
          <path key={n.id} d={n.d} transform="translate(0 3)" fill="none" stroke={n.cor} strokeWidth="19" opacity=".16" />
        ))}
        {NEON.map((n) => (
          <g key={n.id} fill={n.cor} stroke={n.cor} strokeWidth="6.5">
            <path d={n.d} transform={`translate(0 ${FUNDURA})`} />
            <path d={n.d} />
          </g>
        ))}
        {[...new Set(lista)].map((dono) => {
          const d = territorios.flatMap((t, i) => (lista[i] === dono ? t.path : [])).join('')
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
