import { describe, expect, it } from 'vitest'
import { acoesPossiveis } from '../src/jogo/motor/acoes'
import { aplicar } from '../src/jogo/motor/aplicar'
import { criarPartida } from '../src/jogo/motor/estado'
import type { Acao, Opcoes } from '../src/jogo/motor/tipos'
import { COR, conferir } from './conferir'

function gerador(semente: number) {
  let s = semente
  return () => ((s = (s * 48271) % 2147483647) / 2147483647)
}

/** Joga ao acaso, mas com vontade de atacar, para passar por todas as situações. */
function aoAcaso(semente: number, n: number, opcoes: Partial<Opcoes>, rodadas: number) {
  const r = gerador(semente + 1)
  let { estado: e } = criarPartida({ jogadores: COR.slice(0, n).map((cor) => ({ cor, humano: false })), semente, opcoes })
  const usadas = new Set<string>()
  let acoes = 0
  while (e.fase !== 'fim' && e.rodada <= rodadas) {
    conferir(e)
    const todas = acoesPossiveis(e)
    if (!todas.length) throw new Error(`sem saída em ${e.fase}`)
    const tipos = [...new Set(todas.map((a) => a.tipo))]
    const pressa = tipos.filter((t) => t !== 'descartar' && t !== 'encerrarFase' && t !== 'encerrarVez')
    const tipo = r() < 0.8 && pressa.length ? pressa[Math.floor(r() * pressa.length)] : tipos[Math.floor(r() * tipos.length)]
    const dele = todas.filter((a) => a.tipo === tipo)
    const a: Acao = dele[Math.floor(r() * dele.length)]
    const antes = acoes % 50 ? '' : JSON.stringify(e)
    const novo = aplicar(e, a).estado
    if (antes && JSON.stringify(e) !== antes) throw new Error(`${a.tipo} mexeu no estado recebido`)
    e = novo
    usadas.add(a.tipo)
    if (++acoes > 60000) throw new Error('não termina')
  }
  conferir(e)
  return { e, usadas, acoes }
}

describe('simulação ao acaso', () => {
  const usadas = new Set<string>()
  it.each([3, 4, 5, 6])('%i jogadores, com as duas versões de cada opção', { timeout: 60000 }, (n) => {
    const ao = (i: number, bit: number) => !!((i >> bit) & 1)
    for (let i = 0; i < 16; i++) {
      const jogo = aoAcaso(
        i * 7 + n,
        n,
        {
          ocupacao: ao(i, 0) ? 'escolha' : 'sorteio',
          podePararBombardeio: ao(i, 1),
          avioesVoltamPara: ao(i, 2) ? 'caixa' : 'base',
          conquistadorPodeDeslocar: ao(i, 3),
          transportePorCartaContaComoMovimento: ao(i, 1),
          esqueceuPerdeu: ao(i, 2),
          vitoria: ao(i, 3) ? 'a-qualquer-momento' : 'na-propria-vez',
          umTerritorioMudaObjetivo: ao(i, 0),
          excessoNaEliminacao: ao(i, 1) ? 'escolha' : 'sorteio',
          partidaCurta: ao(i, 0) && ao(i, 1),
        },
        10,
      )
      jogo.usadas.forEach((t) => usadas.add(t))
      if (jogo.e.fase !== 'fim') expect(jogo.e.rodada).toBe(11)
    }
  })
  it('passou por todas as ações do jogo', () => {
    const existem: Acao['tipo'][] = ['escolherCentro', 'escolherPar', 'ocupar', 'colocar', 'atacar', 'moverConquista', 'bombardear', 'continuarBombardeio', 'pararBombardeio', 'deslocar', 'voar', 'cartaExercito', 'cartaAviao', 'transportar', 'descartar', 'encerrarFase', 'pegarCartas', 'encerrarVez']
    expect(existem.filter((t) => !usadas.has(t))).toEqual([])
  })
  it('a mesma semente repete a partida', () => {
    expect(aoAcaso(5, 4, {}, 4).e).toEqual(aoAcaso(5, 4, {}, 4).e)
  })
})
