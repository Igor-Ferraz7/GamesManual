import { expect, test } from 'vitest'
import { cabe, MUSICAS, PRIMEIRA } from '../src/hitster/regras'

test('a carta só cabe entre uma mais antiga e uma mais nova', () => {
  const anos = [1975, 1999, 2011]
  expect([0, 1, 2, 3].map((l) => cabe(anos, l, 1985))).toEqual([false, true, false, false])
  expect([0, 1, 2, 3].map((l) => cabe(anos, l, 1960))).toEqual([true, false, false, false])
  expect([0, 1, 2, 3].map((l) => cabe(anos, l, 2020))).toEqual([false, false, false, true])
})

test('mesmo ano vale dos dois lados', () => {
  expect([0, 1, 2, 3].map((l) => cabe([1975, 1999, 2011], l, 1999))).toEqual([false, true, true, false])
})

test('o treino tem uma música do mesmo ano da primeira carta', () => {
  expect(MUSICAS.some((m) => m.ano === PRIMEIRA.ano)).toBe(true)
})
