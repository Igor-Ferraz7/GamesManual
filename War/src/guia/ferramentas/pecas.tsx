import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Mapa, type ControleDoMapa } from '../../comum/Mapa'
import { continentes } from '../../comum/tabuleiro'

type ComMapa = Omit<Parameters<typeof Mapa>[0], 'controle'> & { children: ReactNode }

/** Mapa de um lado, resposta do outro, com atalhos de zoom por continente. */
export function ComMapa({ children, ...mapa }: ComMapa) {
  const controle = useRef<ControleDoMapa>(null)
  return (
    <div className="com-mapa">
      <div className="lado-mapa">
        <Mapa {...mapa} controle={controle} />
        <div className="zooms" role="group" aria-label="Aproximar">
          <button onClick={() => controle.current?.focar(null)}>Mundo</button>
          {continentes.map((c) => (
            <button key={c.id} onClick={() => controle.current?.focar(c.id)}>
              {c.nome.replace('América', 'Am.')}
            </button>
          ))}
        </div>
      </div>
      <div className="painel" aria-live="polite">
        {children}
      </div>
    </div>
  )
}

export function Contador({
  nome,
  valor,
  min,
  max,
  mudar,
  cor,
}: {
  nome: string
  valor: number
  min: number
  max: number
  mudar: (v: number) => void
  cor?: string
}) {
  return (
    <div className="contador" role="group" aria-label={nome}>
      <span>{nome}</span>
      <div>
        <button aria-label={`Menos: ${nome}`} disabled={valor <= min} onClick={() => mudar(valor - 1)}>
          −
        </button>
        <output style={{ background: cor }} data-claro={cor === AMARELO}>
          {valor}
        </output>
        <button aria-label={`Mais: ${nome}`} disabled={valor >= max} onClick={() => mudar(valor + 1)}>
          +
        </button>
      </div>
    </div>
  )
}

export function Abas<T extends string>({
  opcoes,
  atual,
  mudar,
}: {
  opcoes: { id: T; nome: string }[]
  atual: T
  mudar: (id: T) => void
}) {
  return (
    <div className="abas" role="tablist">
      {opcoes.map((o) => (
        <button key={o.id} role="tab" aria-selected={o.id === atual} onClick={() => mudar(o.id)}>
          {o.nome}
        </button>
      ))}
    </div>
  )
}

export const VERMELHO = '#D7352B'
export const AMARELO = '#F5B81C'
export const AZUL = '#1D63B0'

const PINTAS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
}

/** Dado comum: vermelho ataca, amarelo defende. */
export function Dado({ valor, cor }: { valor: number; cor: string }) {
  return (
    <svg className="dado" viewBox="0 0 48 48" role="img" aria-label={`${valor}`}>
      <rect x="2" y="2" width="44" height="44" rx="10" fill={cor} />
      {PINTAS[valor]?.map(([x, y]) => (
        <circle key={`${x}${y}`} cx={24 + x * 11.5} cy={24 + y * 11.5} r="4.6" fill={cor === AMARELO ? '#0F2430' : '#fff'} />
      ))}
    </svg>
  )
}

const AVIAO = 'M0-10L2-3 9 4V6L2 4.5 1.7 8 4 10H-4L-1.7 8-2 4.5-9 6V4L-2-3z'

/** Dados azuis: o antiaéreo derruba aviões, o de bombas tira exércitos. Face lisa: nada. */
export function DadoAzul({ tipo, valor }: { tipo: 'antiaereo' | 'bomba'; valor: number }) {
  const lugares: [number, number][] = valor === 1 ? [[24, 24]] : valor === 2 ? [[15, 16], [33, 32]] : [[24, 14], [14, 32], [34, 32]]
  return (
    <svg className="dado" viewBox="0 0 48 48" role="img" aria-label={valor ? `${valor}` : 'face lisa'}>
      <rect x="2" y="2" width="44" height="44" rx="10" fill={AZUL} />
      {valor > 0 &&
        lugares.slice(0, valor).map(([x, y]) =>
          tipo === 'bomba' ? (
            <g key={x + y} fill="none" stroke="#fff" strokeWidth="2.6">
              <circle cx={x} cy={y} r="6.5" />
              <circle cx={x} cy={y} r="1.3" fill="#fff" />
            </g>
          ) : (
            <path key={x + y} d={AVIAO} transform={`translate(${x} ${y})`} fill="#fff" />
          ),
        )}
    </svg>
  )
}

/** Embaralha por meio segundo e mostra o resultado. Sem movimento, mostra direto. */
export function useRolagem() {
  const [rolando, setRolando] = useState(false)
  const [, setTremor] = useState(0)
  const relogio = useRef(0)
  useEffect(() => () => clearInterval(relogio.current), [])
  return {
    rolando,
    face: () => 1 + Math.floor(Math.random() * 6),
    rolar(fim: () => void) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return fim()
      let vezes = 0
      setRolando(true)
      clearInterval(relogio.current)
      relogio.current = window.setInterval(() => {
        setTremor((t) => t + 1)
        if (++vezes < 7) return
        clearInterval(relogio.current)
        setRolando(false)
        fim()
      }, 70)
    },
  }
}

export const por = (p: number) => {
  if (p > 0 && p < 0.01) return '<1%'
  if (p < 1 && p > 0.99) return '>99%'
  return `${Math.round(p * 100)}%`
}

export const plural = (n: number, um: string, muitos: string) => `${n} ${n === 1 ? um : muitos}`
