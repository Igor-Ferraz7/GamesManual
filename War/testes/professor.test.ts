import { describe, expect, it } from 'vitest'
import { montar } from '../src/jogo/cenarios/montar'
import { aplicar } from '../src/jogo/motor/aplicar'
import { licaoDoCodigo, LICOES, mecanicasEm } from '../src/jogo/professor/licoes'
import porQueNao from '../src/jogo/motor/porQueNao.ts?raw'
import diario from '../src/jogo/professor/diario.ts?raw'
import regras from '../war2-base/regras/REGRAS.md?raw'
import indice from '../war2-base/slides/indice.json'

describe('professor', () => {
  it('toda lição abre uma página que existe e cita regras que existem', () => {
    for (const l of LICOES) {
      expect(indice.some((s) => s.id === l.slide), l.slide).toBe(true)
      for (const c of l.codigos) expect(regras, c).toContain(`\`${c}\``)
    }
  })
  it('toda linha do diário e todo "por que não" têm lição', () => {
    const usados = new Set([...(diario + porQueNao).matchAll(/'([A-Z][A-Z0-9]-\d+)'/g)].map((m) => m[1]))
    expect(usados.size).toBeGreaterThan(30)
    expect([...usados].filter((c) => !licaoDoCodigo(c))).toEqual([])
  })
  it('separa avião da base de avião por carta', () => {
    const e = montar({ cores: ['azul', 'preto', 'verde'], casas: { brasil: ['preto', 6] }, bases: { azul: 3 }, maos: { azul: ['c03', 'c58'] } })
    const base = aplicar(e, { tipo: 'bombardear', alvo: 'brasil', avioes: 3 })
    expect(mecanicasEm(base.eventos, 'azul', base.estado)).toEqual(['ar-base'])
    const carta = aplicar(e, { tipo: 'cartaAviao', carta: 'c03', territorio: 'brasil', numericas: ['c58'] })
    expect(mecanicasEm(carta.eventos, 'azul', carta.estado)).toEqual(['carta-aviao'])
    expect(mecanicasEm(carta.eventos, 'preto', carta.estado)).toEqual([])
  })
})
