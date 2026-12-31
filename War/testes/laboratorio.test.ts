import { describe, expect, it } from 'vitest'
import { decidir } from '../src/jogo/bots/decidir'
import { cenarioPorId, CENARIOS } from '../src/jogo/cenarios/laboratorio'
import { aplicar } from '../src/jogo/motor/aplicar'
import { porQueNao } from '../src/jogo/motor/porQueNao'
import type { Acao, Estado, Evento, Nao } from '../src/jogo/motor/tipos'
import indice from '../war2-base/slides/indice.json'
import { conferir } from './conferir'

/** Faz a tarefa como o texto manda. Devolve quantos passos valeram, sem andar para trás. */
function aluno(id: string, sorte: number) {
  const c = cenarioPorId(id)
  const inicio = c.montar()
  let e: Estado = { ...inicio.estado, sorte }
  let eventos: Evento[] = inicio.eventos
  const negadas: Nao[] = []
  let feito = 0
  const olhar = () => {
    while (feito < c.passos.length && c.passos[feito].feito({ e, eventos, negadas })) feito++
  }
  const fazer = (a: Acao) => {
    const nao = porQueNao(e, a)
    if (nao) negadas.push(nao)
    else {
      const r = aplicar(e, a)
      e = r.estado
      eventos = [...eventos, ...r.eventos]
      conferir(e)
    }
    olhar()
  }
  const ate = (de: string, para: string) => {
    while (e.casas[para].dono !== 'azul' && e.casas[de].exercitos > 1) fazer({ tipo: 'atacar', de, para, dados: Math.min(3, e.casas[de].exercitos - 1) })
    if (e.conquista) fazer({ tipo: 'moverConquista', quantidade: 1 })
  }
  const bots = () => {
    for (let i = 0; e.vez !== 0 && e.fase !== 'fim' && i < 3000; i++) fazer(decidir(e, 0))
  }
  const desfazerTudo = () => {
    e = { ...inicio.estado, sorte: sorte + 1 }
    eventos = inicio.eventos
    olhar()
  }
  return { fazer, ate, bots, desfazerTudo, get e() { return e }, get feito() { return feito }, total: c.passos.length }
}

const encerrar = (a: ReturnType<typeof aluno>) => {
  if (a.e.fase === 'atacar') a.fazer({ tipo: 'encerrarFase' })
  a.fazer({ tipo: a.e.conquistou ? 'pegarCartas' : 'encerrarVez' })
}

const ROTEIRO: Record<string, (a: ReturnType<typeof aluno>) => void> = {
  'primeira-vez': (a) => {
    expect(a.e.aColocar).toMatchObject({ livre: 3, centros: { brasil: 1, africadosul: 1 } })
    a.fazer({ tipo: 'colocar', territorio: 'peru', quantidade: 3 })
    a.fazer({ tipo: 'colocar', territorio: 'brasil', quantidade: 1 })
    a.fazer({ tipo: 'colocar', territorio: 'africadosul', quantidade: 1 })
    a.fazer({ tipo: 'encerrarFase' })
  },
  'quase-maioria': (a) => {
    a.ate('brasil', 'venezuela')
    encerrar(a)
    a.bots()
  },
  'pilha-na-china': (a) => {
    a.ate('india', 'china')
    a.desfazerTudo()
    a.fazer({ tipo: 'bombardear', alvo: 'china', avioes: 4 })
    while (a.e.bombardeio) a.fazer({ tipo: 'continuarBombardeio' })
    a.ate('india', 'china')
  },
  'mao-cheia': (a) => {
    a.fazer({ tipo: 'cartaExercito', carta: 'c03', territorio: 'brasil', numericas: [] })
    a.fazer({ tipo: 'cartaAviao', carta: 'c10', territorio: 'china', numericas: ['c44'] })
    while (a.e.bombardeio) a.fazer({ tipo: 'continuarBombardeio' })
    a.fazer({ tipo: 'transportar', cartas: ['c08', 'c11'], de: 'africadosul', para: 'japao', quantidade: 5 })
  },
  'ponte-aerea': (a) => {
    a.fazer({ tipo: 'voar', de: 'brasil', para: 'africadosul', quantidade: 7 })
    a.fazer({ tipo: 'deslocar', de: 'africadosul', para: 'congo', quantidade: 2 })
  },
  mediterraneo: (a) => {
    a.fazer({ tipo: 'atacar', de: 'polonia', para: 'argelia', dados: 3 })
    a.fazer({ tipo: 'atacar', de: 'franca', para: 'egito', dados: 3 })
    a.fazer({ tipo: 'atacar', de: 'polonia', para: 'egito', dados: 3 })
  },
  'ultimo-exercito': (a) => {
    a.ate('africadosul', 'madagascar')
    a.fazer({ tipo: 'descartar', carta: a.e.jogadores[0].cartas[0] })
    encerrar(a)
  },
  'objetivo-caiu': (a) => {
    encerrar(a)
    a.bots()
  },
}

describe('laboratório', () => {
  it('são 8, cada um com página do guia', () => {
    expect(CENARIOS).toHaveLength(8)
    for (const c of CENARIOS) expect(indice.some((s) => s.id === c.slide), c.slide).toBe(true)
  })
  it.each(Object.keys(ROTEIRO))('%s: a tarefa começa por fazer e dá para completar', (id) => {
    conferir(aluno(id, 1).e)
    let completas = 0
    const VEZES = 40
    for (let i = 0; i < VEZES; i++) {
      const a = aluno(id, i * 7919)
      expect(a.feito).toBe(0)
      ROTEIRO[id](a)
      if (a.feito === a.total) completas++
    }
    // Os dados podem atrapalhar de vez em quando: para isso existe o Desfazer.
    expect(completas / VEZES, `${completas} de ${VEZES}`).toBeGreaterThanOrEqual(0.9)
  })
})
