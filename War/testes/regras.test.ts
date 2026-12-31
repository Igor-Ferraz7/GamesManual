import { describe, expect, it } from 'vitest'
import parece from '../war2-base/slides/paginas/42-c-parece.html?raw'
import referencia from '../war2-base/dados/referencia-de-chances.json'
import { condicoes, objetivos, resumo } from '../src/comum/objetivos'
import { chanceDeConquistar, comparar, estragoMedio, receber, rolarAr, rolarTerra, umaJogada } from '../src/comum/regras'
import { caminho, doContinente, entre, fronteira, territorios } from '../src/comum/tabuleiro'

const ids = (c: string) => doContinente(c).map((t) => t.id)

describe('fronteiras', () => {
  it('acha o menor caminho entre quaisquer dois dos 43 territórios', () => {
    for (const a of territorios)
      for (const b of territorios) {
        const c = caminho(a.id, b.id)
        expect(c[0]).toBe(a.id)
        expect(c.at(-1)).toBe(b.id)
        c.slice(1).forEach((x, i) => expect(fronteira(c[i], x), c.join('>')).toBeTruthy())
        if (a.vizinhos.includes(b.id)) expect(c).toHaveLength(2)
        if (c.length === 3) expect(entre(a.id, b.id)).toContain(c[1])
      }
  })

  it('responde o mesmo que o slide "Parece vizinho, mas não é"', () => {
    const texto = parece.replace(/<[^>]+>/g, '|').replace(/\s+/g, ' ')
    const pares = [...texto.matchAll(/([^|]+) e ([^|]+)\|[| ]*Não encostam\. Passe (?:pel[ao]|por) ([^.]+)\./g)]
    const id = (n: string) => territorios.find((t) => t.nome === n.trim())!.id
    expect(pares).toHaveLength(10)
    for (const [, a, b, por] of pares) {
      expect(fronteira(id(a), id(b)), `${a} e ${b}`).toBeUndefined()
      expect(entre(id(a), id(b)), `${a} e ${b}`).toContain(id(por))
    }
  })

  it('casos que confundem', () => {
    expect(entre('vietna', 'sumatra')).toContain('india')
    expect(entre('congo', 'madagascar')).toContain('sudao')
    expect(fronteira('orientemedio', 'china')).toBeUndefined()
    expect(fronteira('dudinka', 'china')).toBeUndefined()
    expect(fronteira('alasca', 'vladivostok')?.tipo).toBe('volta')
  })
})

describe('EX: receber exércitos', () => {
  it('exemplo do manual: 19 territórios dão 17 exércitos', () => {
    // América do Sul inteira, 3 da Oceania, 3 Centros e nenhum outro continente com maioria.
    const seus = [...ids('AS'), 'sumatra', 'borneu', 'novaguine']
    const centros = ['china', 'egito']
    const resto = ['alasca', 'mackenzie', 'groenlandia', 'vancouver', 'islandia', 'suecia', 'franca', 'argelia', 'aral', 'omsk']
    const r = receber([...seus, ...centros, ...resto])
    expect(r.territorios).toBe(19)
    expect(r.centros).toHaveLength(3)
    expect([r.porTerritorios, r.porContinentes, r.centros.length, r.total]).toEqual([9, 5, 3, 17])
  })

  it('EX-1: no mínimo 3', () => expect(receber(['cuba']).porTerritorios).toBe(3))

  it('EX-2: vale só o maior, maioria e inteiro não se somam', () => {
    const sul = receber(ids('AS')).bonus.find((b) => b.id === 'AS')!
    expect(sul.exercitos).toBe(3)
    expect(receber(ids('AS').slice(0, 3)).bonus.find((b) => b.id === 'AS')!.exercitos).toBe(2)
  })
})

describe('TE e AR: dados', () => {
  it('exemplo do manual: 5, 4, 1 contra 6, 3, 1', () => {
    expect(comparar([1, 5, 4], [3, 6, 1])).toMatchObject({ ataquePerde: 2, defesaPerde: 1 })
  })

  it('usa no máximo 3 dados, e 1 exército não ataca', () => {
    expect(rolarTerra(10, 10).pares).toHaveLength(3)
    expect(rolarTerra(2, 5)).toMatchObject({ ataque: { length: 1 }, defesa: { length: 3 } })
  })

  it('AR-5: o bombardeio nunca zera o alvo', () => {
    const r = rolarAr(3, 2, sequencia([0, 0.99]))
    expect(r).toMatchObject({ abatidos: 0, bombas: 3, destruidos: 1, defesa: 1 })
  })

  it('AR-3: sem avião não há dado de bombas', () => {
    expect(rolarAr(1, 5, sequencia([0.99, 0.99]))).toMatchObject({ antiaereo: 2, abatidos: 1, avioes: 0, bombas: null, defesa: 5 })
  })
})

function sequencia(v: number[]) {
  let i = 0
  return () => v[i++]
}

describe('chances contra a referência', () => {
  it('uma jogada', () => {
    for (const r of referencia.umaJogada)
      for (const e of r.resultados)
        expect(umaJogada(r.ataque, r.defesa).find((x) => x.defesaPerde === e.defesaPerde)?.prob).toBeCloseTo(e.prob, 4)
  })
  it('conquistar atacando até o fim', () => {
    for (const r of referencia.conquistarAtacandoAteOFim)
      expect(chanceDeConquistar(r.noTerritorioDeAtaque, r.defesa)).toBeCloseTo(r.prob, 4)
  })
  it('estrago dos aviões', () => {
    for (const r of referencia.bombardeioAteOFim.exercitosDestruidosEmMedia)
      expect(estragoMedio(r.avioes, r.defesa), `${r.avioes} × ${r.defesa}`).toBeCloseTo(r.media, 3)
  })
})

describe('OB: objetivos', () => {
  const o = (id: string) => objetivos.find((x) => x.id === id)!
  const falta = (id: string, seus: string[]) => condicoes(o(id), seus).reduce((s, c) => s + c.falta, 0)
  const tudo = territorios.map((t) => t.id)

  it('todo objetivo de conquista falta algo sem territórios e nada com todos', () => {
    for (const x of objetivos.filter((x) => x.tipo === 'conquistar')) {
      expect(falta(x.id, []), x.texto).toBeGreaterThan(0)
      expect(falta(x.id, tudo), x.texto).toBe(0)
    }
  })

  it('conta certo cada tipo', () => {
    expect(falta('o07', ids('AN'))).toBe(6)
    expect(falta('o10', [])).toBe(12 + 4 + 4)
    expect(falta('o12', [...ids('EU'), ...ids('OC'), 'brasil'])).toBe(3)
    expect(falta('o18', [])).toBe(3 + 3 + 4 + 4)
    expect(falta('o14', tudo.slice(0, 20))).toBe(4)
    expect(resumo(condicoes(o('o07'), [...ids('AN'), ...ids('AF')]))).toBe('Objetivo cumprido!')
    expect(resumo(condicoes(o('o13'), ['orientemedio']))).toMatch(/Confira os exércitos/)
  })
})
