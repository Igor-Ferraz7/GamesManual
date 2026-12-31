import { describe, expect, it } from 'vitest'
import type { Medidas } from '../src/comum/Tela'
import { deslize, paraLocal, pinca, SEM_ZOOM, toque } from '../src/guia/gestos'

const deitada: Medidas = { largura: 844, altura: 390, esquerda: 0, topo: 0, girada: false, celularEmPe: false }
const girada: Medidas = { ...deitada, girada: true, celularEmPe: true }

describe('gestos', () => {
  it('desgira o toque quando o palco está girado', () => {
    // Celular em pé (390 × 844): o alto à direita é o começo da página deitada.
    expect(paraLocal({ x: 390, y: 0 }, girada)).toEqual({ x: 0, y: 0 })
    expect(paraLocal({ x: 0, y: 844 }, girada)).toEqual({ x: 844, y: 390 })
    expect(paraLocal({ x: 50, y: 40 }, { ...deitada, esquerda: 20, topo: 10 })).toEqual({ x: 30, y: 30 })
  })

  it('só troca de slide no deslize para os lados', () => {
    expect(deslize({ x: 400, y: 200 }, { x: 250, y: 210 }, 300)).toBe('proximo')
    expect(deslize({ x: 250, y: 200 }, { x: 400, y: 190 }, 300)).toBe('anterior')
    expect(deslize({ x: 400, y: 100 }, { x: 390, y: 300 }, 300)).toBeNull()
    expect(deslize({ x: 400, y: 100 }, { x: 300, y: 200 }, 300)).toBeNull()
  })

  it('separa as bordas do meio', () => {
    expect(toque({ x: 20, y: 100 }, 844)).toBe('anterior')
    expect(toque({ x: 830, y: 100 }, 844)).toBe('proximo')
    expect(toque({ x: 420, y: 100 }, 844)).toBe('meio')
  })

  it('a pinça amplia em volta dos dedos e nunca mostra fora do slide', () => {
    const z = pinca(SEM_ZOOM, [{ x: 400, y: 200 }, { x: 440, y: 200 }], [{ x: 380, y: 200 }, { x: 460, y: 200 }], deitada)
    expect(z).toEqual({ s: 2, x: -420, y: -200 })
    const canto = pinca(SEM_ZOOM, [{ x: 0, y: 0 }, { x: 40, y: 0 }], [{ x: 100, y: 100 }, { x: 180, y: 100 }], deitada)
    expect(canto.x).toBe(0)
    expect(canto.y).toBe(0)
    expect(pinca(z, [{ x: 0, y: 0 }, { x: 400, y: 0 }], [{ x: 0, y: 0 }, { x: 40, y: 0 }], deitada)).toEqual(SEM_ZOOM)
  })
})
