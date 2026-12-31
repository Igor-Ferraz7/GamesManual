import { describe, expect, it } from 'vitest'
import cartas from '../war2-base/dados/cartas.json'
import continentes from '../war2-base/dados/continentes.json'
import fronteiras from '../war2-base/dados/fronteiras.json'
import objetivos from '../war2-base/dados/objetivos.json'
import territorios from '../war2-base/dados/territorios.json'
import { carregarSlide, estiloDosSlides, slides } from '../src/guia/slides'

const par = (a: string, b: string) => [a, b].sort().join('-')

describe('dados do tabuleiro', () => {
  it('tem as quantidades certas', () => {
    expect(new Set(territorios.map((t) => t.id)).size).toBe(43)
    expect(territorios.filter((t) => t.centro)).toHaveLength(12)
    expect(new Set(fronteiras.map((f) => par(f.a, f.b))).size).toBe(82)
    expect(new Set(cartas.map((c) => c.id)).size).toBe(61)
    expect(new Set(objetivos.map((o) => o.id)).size).toBe(20)
  })

  it('cada continente tem o número de territórios que declara', () => {
    for (const c of continentes)
      expect(territorios.filter((t) => t.continente === c.id), c.nome).toHaveLength(c.territorios)
  })

  it('a vizinhança é simétrica e igual à lista de fronteiras', () => {
    const daLista = new Set(fronteiras.map((f) => par(f.a, f.b)))
    const dosTerritorios = territorios.flatMap((t) => t.vizinhos.map((v) => par(t.id, v)))
    expect(dosTerritorios).toHaveLength(82 * 2)
    expect(new Set(dosTerritorios)).toEqual(daLista)
  })
})

describe('slides', () => {
  it('os 55 abrem e têm o id do índice', async () => {
    expect(slides).toHaveLength(55)
    for (const s of slides) expect(await carregarSlide(s), s.id).toContain(`<section id="${s.id}"`)
  })

  it('o estilo não leva seletores do documento para o Shadow DOM', () => {
    expect(estiloDosSlides).toContain(':host{')
    expect(estiloDosSlides).not.toMatch(/@font-face|html,body/)
  })
})
