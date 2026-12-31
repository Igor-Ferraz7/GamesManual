import { afterAll, describe, expect, it } from 'vitest'
import { decidir, LIMITE_POR_VEZ } from '../src/jogo/bots/decidir'
import { montar } from '../src/jogo/cenarios/montar'
import { aplicar } from '../src/jogo/motor/aplicar'
import { criarPartida } from '../src/jogo/motor/estado'
import type { Acao, Estado, Opcoes } from '../src/jogo/motor/tipos'
import { COR, conferir } from './conferir'

const RODADAS = 60

/** Uma partida só de bots, conferida depois de cada ação. */
function soBots(n: number, semente: number, opcoes: Partial<Opcoes> = {}, aoJogar?: (e: Estado, a: Acao) => void) {
  let { estado: e } = criarPartida({ jogadores: COR.slice(0, n).map((cor) => ({ cor, humano: false })), semente, opcoes })
  let naVez = 0
  let acoes = 0
  while (e.fase !== 'fim' && e.rodada <= RODADAS) {
    conferir(e)
    const a = decidir(e, naVez)
    aoJogar?.(e, a)
    const novo = aplicar(e, a).estado
    const mesma = novo.vez === e.vez && novo.rodada === e.rodada && novo.etapa === e.etapa
    naVez = mesma ? naVez + 1 : 0
    if (naVez > LIMITE_POR_VEZ + 100) throw new Error(`a vez não avança: ${a.tipo}`)
    e = novo
    acoes++
  }
  conferir(e)
  return { e, acoes }
}

describe('300 partidas só de bots', () => {
  const linhas: string[] = []
  it.each([3, 4, 5, 6])('75 partidas com %i jogadores', { timeout: 120000 }, (n) => {
    const rodadas: number[] = []
    for (let i = 0; i < 75; i++) {
      const { e } = soBots(n, i * 1009 + n)
      if (e.vencedor) rodadas.push(e.rodada)
    }
    rodadas.sort((a, b) => a - b)
    const media = rodadas.reduce((s, r) => s + r, 0) / rodadas.length
    linhas.push(`${n} jogadores: ${rodadas.length} de 75 com vencedor, ${media.toFixed(1)} rodadas na média, de ${rodadas[0]} a ${rodadas.at(-1)}`)
    expect(rodadas.length).toBeGreaterThanOrEqual(72)
  })
  afterAll(() => console.log(linhas.join('\n')))
})

describe('bots', () => {
  it('jogam com as opções trocadas', { timeout: 60000 }, () => {
    for (let i = 0; i < 16; i++)
      soBots(3 + (i % 4), i + 50, {
        ocupacao: i & 1 ? 'escolha' : 'sorteio',
        podePararBombardeio: !(i & 2),
        avioesVoltamPara: i & 4 ? 'caixa' : 'base',
        conquistadorPodeDeslocar: !(i & 8),
        transportePorCartaContaComoMovimento: !!(i & 2),
        umTerritorioMudaObjetivo: !!(i & 4),
        excessoNaEliminacao: 'escolha',
        vitoria: i & 8 ? 'a-qualquer-momento' : 'na-propria-vez',
        partidaCurta: !!(i & 1),
      })
  })

  it('não trapaceiam: trocar mãos, objetivos e monte dos outros não muda a jogada', () => {
    let conferidas = 0
    soBots(4, 77, {}, (e, a) => {
      if (conferidas++ % 5) return
      const outro = structuredClone(e)
      outro.jogadores.forEach((j, i) => {
        if (i === e.vez) return
        j.objetivo = 'o13'
        j.cartas = j.cartas.map(() => 'c61')
      })
      outro.monte.reverse()
      expect(decidir(outro)).toEqual(decidir(e))
      void a
    })
    expect(conferidas).toBeGreaterThan(50)
  })

  const mesa = (casas: Record<string, [string, number]>, mais = {}) => montar({ cores: ['azul', 'verde', 'preto'], casas, ...mais })
  it('ataca com boa chance e deixa passar a ruim', () => {
    const vizinhos: Record<string, [string, number]> = { argentina: ['azul', 1], peru: ['preto', 9], brasil: ['preto', 9] }
    expect(decidir(mesa({ ...vizinhos, argentina: ['azul', 3] })).tipo).toBe('encerrarFase')
    expect(decidir(mesa({ argentina: ['azul', 9], peru: ['preto', 2], brasil: ['preto', 9] }))).toMatchObject({ tipo: 'atacar', de: 'argentina', para: 'peru', dados: 3 })
  })
  it('usa os aviões quando abrem caminho para a terra', () => {
    const e = mesa({ argentina: ['azul', 8], peru: ['preto', 9], brasil: ['preto', 9] }, { bases: { azul: 8 } })
    expect(decidir(e)).toMatchObject({ tipo: 'bombardear' })
  })
  it('tira os exércitos do interior', () => {
    const e = mesa({ argentina: ['azul', 7], peru: ['azul', 1], brasil: ['azul', 1], venezuela: ['azul', 1] }, { mudar: { fase: 'deslocar' } })
    expect(decidir(e)).toMatchObject({ tipo: 'deslocar', de: 'argentina', quantidade: 6 })
  })
  it('junta a pilha que o objetivo pede', () => {
    const e = mesa({ orientemedio: ['azul', 5], argentina: ['azul', 1] }, { objetivos: { azul: 'o13' }, mudar: { fase: 'receber', aColocar: { livre: 5, continentes: {}, centros: {} } } })
    expect(decidir(e)).toMatchObject({ tipo: 'colocar', territorio: 'orientemedio' })
  })
})
