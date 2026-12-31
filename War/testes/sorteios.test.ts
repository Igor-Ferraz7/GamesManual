import { expect, it } from 'vitest'
import referencia from '../war2-base/dados/referencia-de-chances.json'
import { montar } from '../src/jogo/cenarios/montar'
import { sortear } from '../src/jogo/motor/estado'
import { dadosDeAtaque, rolarAr, rolarTerra } from '../src/comum/regras'

// O sorteio da própria partida, com semente fixa: o teste dá sempre o mesmo resultado.
const e = montar({ cores: ['azul', 'verde', 'preto'], semente: 2024 })
const s = () => sortear(e)
const VEZES = 20000
const TOLERANCIA = 0.015

it('20 mil jogadas de terra contra a referência', () => {
  for (const r of referencia.umaJogada) {
    const conta: Record<number, number> = {}
    for (let i = 0; i < VEZES; i++) {
      const x = rolarTerra(r.ataque + 1, r.defesa, s)
      conta[x.defesaPerde] = (conta[x.defesaPerde] ?? 0) + 1
    }
    for (const x of r.resultados) expect(Math.abs((conta[x.defesaPerde] ?? 0) / VEZES - x.prob)).toBeLessThan(TOLERANCIA)
  }
})

it('20 mil batalhas até o fim contra a referência', () => {
  const casos = referencia.conquistarAtacandoAteOFim.filter((r) => [3, 6, 10].includes(r.noTerritorioDeAtaque) && [1, 3, 6].includes(r.defesa))
  expect(casos).toHaveLength(9)
  for (const r of casos) {
    let ganhou = 0
    for (let i = 0; i < VEZES; i++) {
      let [a, d] = [r.noTerritorioDeAtaque, r.defesa]
      while (dadosDeAtaque(a) > 0 && d > 0) {
        const x = rolarTerra(a, d, s)
        a -= x.ataquePerde
        d -= x.defesaPerde
      }
      if (!d) ganhou++
    }
    expect(Math.abs(ganhou / VEZES - r.prob), `${r.noTerritorioDeAtaque}x${r.defesa}`).toBeLessThan(TOLERANCIA)
  }
})

it('20 mil bombardeios contra a média da referência', () => {
  for (const r of referencia.bombardeioAteOFim.exercitosDestruidosEmMedia.filter((r) => [2, 5].includes(r.avioes))) {
    let soma = 0
    for (let i = 0; i < VEZES; i++) {
      let [a, d] = [r.avioes, r.defesa]
      while (a && d > 1) {
        const x = rolarAr(a, d, s)
        a = x.avioes
        d = x.defesa
      }
      soma += r.defesa - d
    }
    expect(Math.abs(soma / VEZES / r.media - 1), `${r.avioes}x${r.defesa}`).toBeLessThan(0.03)
  }
})
