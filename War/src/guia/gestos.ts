import type { Medidas } from '../comum/Tela'

export type Ponto = { x: number; y: number }
export type Zoom = { s: number; x: number; y: number }
export type Gesto = 'proximo' | 'anterior' | 'meio' | null

export const SEM_ZOOM: Zoom = { s: 1, x: 0, y: 0 }
/** Até aqui o dedo tremeu; daqui em diante, arrastou. */
export const FOLGA = 10

/** Da tela física para a tela de quem lê. Girada, o topo da página fica à direita do aparelho. */
export function paraLocal(p: Ponto, m: Medidas): Ponto {
  const x = p.x - m.esquerda
  const y = p.y - m.topo
  return m.girada ? { x: y, y: m.altura - x } : { x, y }
}

/** Só passa de página se foi claramente para o lado. */
export function deslize(de: Ponto, ate: Ponto, ms: number): Gesto {
  const dx = ate.x - de.x
  const dy = ate.y - de.y
  const minimo = ms < 250 ? 30 : 60
  if (Math.abs(dx) < minimo || Math.abs(dx) < Math.abs(dy) * 1.5) return null
  return dx < 0 ? 'proximo' : 'anterior'
}

export function toque(p: Ponto, largura: number): Gesto {
  const borda = Math.min(Math.max(largura * 0.14, 56), 160)
  if (p.x < borda) return 'anterior'
  if (p.x > largura - borda) return 'proximo'
  return 'meio'
}

const entre = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

export function limitar(z: Zoom, m: Medidas): Zoom {
  if (z.s <= 1) return SEM_ZOOM
  return {
    s: z.s,
    x: entre(z.x, m.largura * (1 - z.s), 0),
    y: entre(z.y, m.altura * (1 - z.s), 0),
  }
}

/** O ponto do slide que estava entre os dedos continua entre os dedos. */
export function pinca(antes: Zoom, de: [Ponto, Ponto], ate: [Ponto, Ponto], m: Medidas): Zoom {
  const meio = ([a, b]: [Ponto, Ponto]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
  const abertura = ([a, b]: [Ponto, Ponto]) => Math.hypot(a.x - b.x, a.y - b.y) || 1
  const s = entre((antes.s * abertura(ate)) / abertura(de), 1, 5)
  const m0 = meio(de)
  const m1 = meio(ate)
  return limitar(
    {
      s,
      x: m1.x - ((m0.x - antes.x) / antes.s) * s,
      y: m1.y - ((m0.y - antes.y) / antes.s) * s,
    },
    m,
  )
}
