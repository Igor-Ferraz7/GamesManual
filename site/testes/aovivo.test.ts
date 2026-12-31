import { describe, expect, it } from 'vitest'
import { conferir, escrever, juntar, pontos, somar, temNovidade, type Doc } from '../src/aovivo/documento'
import { assinar, conteudo, leitor, publicar } from '../src/aovivo/mqtt'

const gerador = (s: number) => () => ((s = (s * 48271) % 2147483647) / 2147483647)

describe('documento', () => {
  it('duas equipes marcando ao mesmo tempo não perdem ponto', () => {
    const base: Doc = {}
    const a = somar(somar(base, 1, 0, 'x', 1, 'A'), 1, 0, 'x', 1, 'A')
    const b = somar(base, 1, 0, 'x', 1, 'B')
    expect(pontos(juntar(a, b), 1, 0, 'x')).toBe(3)
    expect(juntar(a, b)).toEqual(juntar(b, a))
  })
  it('aparelhos que se falam em ordem qualquer terminam iguais', () => {
    for (let semente = 1; semente < 40; semente++) {
      const r = gerador(semente)
      const aparelhos: Doc[] = [{}, {}, {}, {}]
      let certo = 0
      for (let i = 0; i < 120; i++) {
        const k = Math.floor(r() * 4)
        if (r() < 0.5) {
          const q = r() < 0.8 ? 1 : -1
          certo += q
          aparelhos[k] = somar(aparelhos[k], 1, 0, 'x', q, `ap${k}`)
        } else if (r() < 0.4) aparelhos[k] = escrever(aparelhos[k], { nome: `n${i}` }, `ap${k}`)
        else aparelhos[k] = juntar(aparelhos[k], aparelhos[Math.floor(r() * 4)])
      }
      const fim = aparelhos.map((_, i) => [0, 1, 2, 3].map((j) => (i + j) % 4).reduce<Doc>((d, j) => juntar(d, aparelhos[j]), {}))
      for (const d of fim) expect(d).toEqual(fim[0])
      expect(pontos(fim[0], 1, 0, 'x')).toBe(certo)
    }
  })
  it('sabe quando falta contar algo, e recusa dado torto', () => {
    const a = escrever({}, { nome: 'x' }, 'A')
    expect(temNovidade(a, {})).toBe(true)
    expect(temNovidade(a, a)).toBe(false)
    expect(conferir({ nome: ['x', 1, 'A'] })).toBeTruthy()
    for (const ruim of [null, [], 'x', { nome: 'x' }, { nome: ['x', -1, 'A'] }, { nome: ['x', 1.5, 'A'] }]) expect(conferir(ruim)).toBeNull()
  })
})

describe('mqtt', () => {
  it('lê pacotes partidos e grudados, de qualquer tamanho', () => {
    const cartas = [1, 100, 200, 17000].map((n) => Uint8Array.from({ length: n }, (_, i) => i % 251))
    const tudo = cartas.map((c) => publicar('a/b', c, 60)).flatMap((p) => [...p])
    for (const pedaco of [1, 7, 1000, tudo.length]) {
      const ler = leitor()
      const vieram = []
      for (let i = 0; i < tudo.length; i += pedaco) vieram.push(...ler(Uint8Array.from(tudo.slice(i, i + pedaco))))
      expect(vieram.map(conteudo)).toEqual(cartas)
    }
    expect([...assinar('ab')]).toEqual([0x82, 8, 0, 1, 0, 0, 2, 97, 98, 4])
  })
})
