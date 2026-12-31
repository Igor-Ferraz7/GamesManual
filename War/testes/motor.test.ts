import { describe, expect, it } from 'vitest'
import { cartas } from '../src/comum/cartas'
import { doContinente, territorio, territorios } from '../src/comum/tabuleiro'
import { montar, type Situacao } from '../src/jogo/cenarios/montar'
import { aplicar } from '../src/jogo/motor/aplicar'
import { caixa, criarPartida, cumpriu, dele, faltaColocar, objetivoAtual } from '../src/jogo/motor/estado'
import { porQueNao } from '../src/jogo/motor/porQueNao'
import type { Acao, Estado, Evento } from '../src/jogo/motor/tipos'

const COR = ['azul', 'vermelho', 'branco', 'preto', 'verde', 'amarelo']
/** Dados roteirizados: a sequência é a das faces, de 1 a 6. */
const faces = (...f: number[]) => () => {
  if (!f.length) throw new Error('faltou dado no roteiro')
  return (f.shift()! - 0.5) / 6
}
const jogar = (e: Estado, ...as: Acao[]) => as.reduce((x, a) => aplicar(x, a).estado, e)
const codigo = (e: Estado, a: Acao) => porQueNao(e, a)?.codigo ?? null
const texto = (e: Estado, a: Acao) => porQueNao(e, a)?.texto
const achar = <T extends Evento['tipo']>(ev: Evento[], tipo: T) => ev.find((x) => x.tipo === tipo) as Extract<Evento, { tipo: T }>
const da = (t: string) => cartas.find((c) => c.tipo === 'territorio' && c.territorios!.includes(t))!.id
const doCont = (c: string) => cartas.find((x) => x.continente === c)!.id
const numeros = (v: number) => cartas.filter((c) => c.valor === v).map((c) => c.id)
const nova = (n: number, semente = 7, opcoes = {}) => criarPartida({ jogadores: COR.slice(0, n).map((cor, i) => ({ cor, humano: !i })), semente, opcoes })
const todas = (cor: string, ids: string[], n = 1) => Object.fromEntries(ids.map((id) => [id, [cor, n]])) as Situacao['casas']
const ate = (e: Estado, parar: (e: Estado) => boolean) => {
  while (!parar(e)) {
    if (e.fase === 'receber' && faltaColocar(e)) {
      const id = dele(e, e.jogadores[e.vez].cor).find((t) => !porQueNao(e, { tipo: 'colocar', territorio: t, quantidade: 1 }))!
      e = jogar(e, { tipo: 'colocar', territorio: id, quantidade: 1 })
    } else e = jogar(e, e.fase === 'receber' ? { tipo: 'encerrarFase' } : { tipo: 'encerrarVez' })
  }
  return e
}

describe('CP e PR: preparação', () => {
  it('CP-2: de 3 a 6 jogadores', () => {
    expect(() => nova(2)).toThrow('CP-2')
  })
  it('PR-1 e PR-2: maior dado distribui, e cada Centro ganha 2 exércitos', () => {
    // 3 jogadores: 2, 6, 6 empatam no topo; desempate 1 contra 5. O terceiro distribui.
    const roteiro = [2, 6, 6, 1, 5]
    const { eventos, estado } = criarPartida({ jogadores: COR.slice(0, 3).map((cor) => ({ cor, humano: false })), semente: 1 }, () => ((roteiro.shift() ?? 3) - 0.5) / 6)
    expect(achar(eventos, 'preparou').distribuidor).toBe('branco')
    for (const t of territorios) expect(estado.casas[t.id].exercitos).toBe(t.centro ? 2 : 1)
  })
  it.each([[3, 4], [4, 3], [6, 2]])('PR-3: %i jogadores, %i Centros cada', (n, cada) => {
    const { estado, eventos } = nova(n)
    for (const ids of Object.values(achar(eventos, 'preparou').centros)) expect(ids).toHaveLength(cada)
    const quantos = estado.jogadores.map((j) => dele(estado, j.cor).length)
    expect(Math.max(...quantos) - Math.min(...quantos)).toBeLessThanOrEqual(1)
  })
  it('PR-4: com 5, cada um escolhe um Centro ou dois territórios', () => {
    let { estado: e } = nova(5)
    expect(e.fase).toBe('distribuir')
    const vagos = (centro: boolean) => territorios.filter((t) => !e.casas[t.id].dono && t.centro === centro)
    const par = (): Acao => {
      const [x] = vagos(false)
      return { tipo: 'escolherPar', territorios: [x.id, vagos(false).find((t) => t.continente !== x.continente)!.id] }
    }
    const [x, y] = vagos(false).filter((t) => t.continente === 'AN')
    expect(codigo(e, { tipo: 'escolherPar', territorios: [x.id, y.id] })).toBe('PR-4')
    expect(codigo(e, { tipo: 'ocupar', territorio: x.id })).toBe('PR-4')
    e = jogar(e, par())
    e = jogar(e, par())
    e = jogar(e, par())
    expect(texto(e, par())).toMatch(/Três jogadores/)
    const ce = vagos(true)[0].id
    e = jogar(e, { tipo: 'escolherCentro', territorio: ce })
    expect(e.casas[ce].exercitos).toBe(2)
    e = jogar(e, { tipo: 'escolherCentro', territorio: vagos(true)[0].id })
    expect(e.etapa).toBe('volta1')
    // 2 Centros + 1 Centro ou 2 territórios + 5 do sorteio
    expect(e.jogadores.map((j) => dele(e, j.cor).length).sort()).toEqual([8, 8, 9, 9, 9])
  })
  it('PR-4: sem Centro sobrando, só dois territórios', () => {
    let { estado: e } = nova(5)
    const vago = () => territorios.find((t) => t.centro && !e.casas[t.id].dono)!.id
    e = jogar(e, { tipo: 'escolherCentro', territorio: vago() })
    e = jogar(e, { tipo: 'escolherCentro', territorio: vago() })
    expect(texto(e, { tipo: 'escolherCentro', territorio: 'brasil' })).toMatch(/Não sobrou Centro/)
  })
  it('PR-5: ocupação por escolha, um a um', () => {
    let { estado: e } = nova(4, 3, { ocupacao: 'escolha' })
    expect(e.fase).toBe('ocupar')
    const dono = territorios.find((t) => e.casas[t.id].dono)!.id
    expect(codigo(e, { tipo: 'ocupar', territorio: dono })).toBe('PR-5')
    for (const t of territorios) if (!e.casas[t.id].dono) {
      const cor = e.jogadores[e.vez].cor
      e = jogar(e, { tipo: 'ocupar', territorio: t.id })
      expect(e.casas[t.id]).toMatchObject({ dono: cor, exercitos: 1 })
    }
    expect(e.etapa).toBe('volta1')
  })
  it('PR-6, PR-7 e PR-9: baralho inteiro, objetivo sem cor ausente, mãos vazias', () => {
    for (let semente = 0; semente < 40; semente++) {
      const { estado: e } = nova(3, semente)
      expect(e.monte).toHaveLength(61)
      expect(new Set(e.jogadores.map((j) => j.objetivo)).size).toBe(3)
      for (const j of e.jogadores) {
        expect(j.cartas).toEqual([])
        expect(['o02', 'o04', 'o05']).not.toContain(j.objetivo)
      }
      expect(e.jogadores.filter((j) => j.base).length).toBeLessThanOrEqual(1) // só quem já começou a 1ª volta
    }
  })
  it('PR-8: começa quem vem depois do último a ocupar', () => {
    const { estado: e, eventos } = nova(4)
    const distribuidor = COR.indexOf(achar(eventos, 'preparou').distribuidor)
    // 31 territórios depois dos Centros, a partir de quem vem depois do distribuidor
    expect(e.primeiro).toBe((distribuidor + 1 + 31) % 4)
  })
})

describe('R1 e VZ: voltas e fases', () => {
  it('R1-1, R1-2 e R1-3', () => {
    let { estado: e } = nova(4)
    const total = (x: Estado) => Object.values(x.casas).reduce((s, c) => s + c.exercitos, 0)
    expect(e.etapa).toBe('volta1')
    const minha = dele(e, e.jogadores[e.vez].cor)[0]
    expect(codigo(e, { tipo: 'atacar', de: minha, para: 'china', dados: 1 })).toBe('R1-1')
    e = ate(e, (x) => x.etapa === 'volta2')
    expect(e.vez).toBe(e.primeiro)
    expect(e.fase).toBe('atacar')
    expect(faltaColocar(e)).toBe(0)
    expect(codigo(e, { tipo: 'colocar', territorio: minha, quantidade: 1 })).toBe('R1-2')
    const antes = total(e)
    e = ate(e, (x) => x.rodada === 2)
    expect(e).toMatchObject({ etapa: 'normal', fase: 'receber', vez: e.primeiro })
    expect(total(e)).toBe(antes)
    expect(faltaColocar(e)).toBeGreaterThan(0)
  })
  it('VZ-1: começou a deslocar, não ataca mais, nem com a base', () => {
    const e = jogar(montar({ cores: ['azul', 'verde'].concat('preto'), casas: { brasil: ['azul', 5], peru: ['verde', 3] }, bases: { azul: 3 } }), { tipo: 'encerrarFase' })
    expect(codigo(e, { tipo: 'atacar', de: 'brasil', para: 'peru', dados: 3 })).toBe('VZ-1')
    expect(codigo(e, { tipo: 'bombardear', alvo: 'peru', avioes: 1 })).toBe('VZ-1')
  })
  it('VZ-2: bombardear com carta vale mesmo depois de deslocar', () => {
    let e = montar({ cores: ['azul', 'verde', 'preto'], casas: { brasil: ['azul', 5], argentina: ['azul', 1], peru: ['verde', 3] }, maos: { azul: [da('peru')] } })
    e = jogar(e, { tipo: 'encerrarFase' }, { tipo: 'deslocar', de: 'brasil', para: 'argentina', quantidade: 2 })
    const r = aplicar(e, { tipo: 'cartaAviao', carta: da('peru'), territorio: 'peru', numericas: [] }, faces(1, 6))
    expect(r.estado.casas.peru.exercitos).toBe(1)
  })
  it('VZ-3: pegou as cartas, a vez acabou', () => {
    const e = montar({ cores: ['azul', 'verde', 'preto'], casas: { brasil: ['azul', 3] }, mudar: { conquistou: true } })
    const x = jogar(e, { tipo: 'pegarCartas' })
    expect(x.jogadores[x.vez].cor).toBe('verde')
    expect(codigo({ ...e, fase: 'receber' }, { tipo: 'pegarCartas' })).toBe('VZ-3')
  })
})

describe('EX e AV: receber', () => {
  const receber = (casas: Situacao['casas'], extra: Partial<Situacao> = {}) => {
    const e = montar({ cores: ['verde', 'azul', 'preto'], casas: { ...casas, cuba: ['verde', 1] }, ...extra })
    return aplicar(e, { tipo: 'encerrarVez' })
  }
  it('exemplo do manual: 19 territórios dão 17, separados', () => {
    const ids = [...doContinente('AS').map((t) => t.id), 'sumatra', 'borneu', 'novaguine', 'china', 'egito', 'alasca', 'mackenzie', 'groenlandia', 'vancouver', 'islandia', 'suecia', 'franca', 'argelia', 'aral', 'omsk']
    const { estado: e, eventos } = receber(todas('azul', ids))
    const r = achar(eventos, 'recebeu')
    expect(r).toMatchObject({ cor: 'azul', territorios: 19, porTerritorios: 9, total: 17 })
    expect(r.bonus.map((b) => [b.id, b.exercitos])).toEqual(expect.arrayContaining([['AS', 3], ['OC', 2]]))
    expect(e.aColocar).toEqual({ livre: 9, continentes: { AS: 3, OC: 2 }, centros: { brasil: 1, china: 1, egito: 1 } })
  })
  it('EX-1: mínimo de 3, em qualquer território seu', () => {
    const { estado: e } = receber({ peru: ['azul', 1] })
    expect(faltaColocar(e)).toBe(3)
    expect(codigo(e, { tipo: 'colocar', territorio: 'cuba', quantidade: 1 })).toBe('EX-1')
    expect(codigo(e, { tipo: 'encerrarFase' })).toBe('EX-1')
    expect(codigo(jogar(e, { tipo: 'colocar', territorio: 'peru', quantidade: 3 }), { tipo: 'encerrarFase' })).toBeNull()
  })
  it('EX-2: maioria e inteiro não se somam, e só entram no continente', () => {
    const maioria = receber(todas('azul', ['peru', 'argentina', 'venezuela', 'suecia'])).estado
    expect(maioria.aColocar.continentes).toEqual({ AS: 2 })
    const inteiro = receber(todas('azul', ['peru', 'argentina', 'venezuela', 'brasil', 'suecia'])).estado
    expect(inteiro.aColocar.continentes).toEqual({ AS: 3 })
    const e = jogar(maioria, { tipo: 'colocar', territorio: 'suecia', quantidade: 3 })
    expect(faltaColocar(e)).toBe(2)
    expect(codigo(e, { tipo: 'colocar', territorio: 'suecia', quantidade: 1 })).toBe('EX-2')
    expect(codigo(e, { tipo: 'colocar', territorio: 'peru', quantidade: 2 })).toBeNull()
  })
  it('EX-3: o do Centro só entra no próprio Centro', () => {
    const e = jogar(receber(todas('azul', ['brasil', 'peru'])).estado, { tipo: 'colocar', territorio: 'peru', quantidade: 3 })
    expect(codigo(e, { tipo: 'colocar', territorio: 'peru', quantidade: 1 })).toBe('EX-3')
    expect(codigo(e, { tipo: 'colocar', territorio: 'brasil', quantidade: 1 })).toBeNull()
  })
  it('EX: o bônus é o do início da vez, conquistar agora não muda', () => {
    const e = montar({ cores: ['azul', 'verde', 'preto'], casas: { ...todas('azul', ['peru', 'argentina'], 4), venezuela: ['verde', 1], cuba: ['verde', 1] } })
    const { estado: x } = aplicar(e, { tipo: 'atacar', de: 'peru', para: 'venezuela', dados: 1 }, faces(6, 1))
    expect(x.casas.venezuela.dono).toBe('azul')
    expect(faltaColocar(x)).toBe(0)
  })
  it('AV-1 e CP-3: 1 avião por Centro, até 10', () => {
    expect(receber(todas('azul', ['brasil', 'china', 'peru'])).estado.jogadores[1].base).toBe(2)
    const { estado: e } = receber(todas('azul', ['brasil', 'china', 'peru']), { bases: { azul: 9 } })
    expect(e.jogadores[1].base).toBe(10)
    expect(caixa(e, 'azul')).toBe(0)
  })
})

describe('TE: ataque por terra', () => {
  const base = (extra: Partial<Situacao> = {}) =>
    montar({ cores: ['azul', 'verde', 'preto'], casas: { brasil: ['azul', 6], argelia: ['verde', 3], peru: ['azul', 1], egito: ['verde', 4], polonia: ['preto', 1], cuba: ['verde', 1] }, ...extra })
  const ataque = (dados: number, para = 'argelia'): Acao => ({ tipo: 'atacar', de: 'brasil', para, dados })

  it('TE-1: a origem é sua e tem 2 ou mais', () => {
    const e = base()
    expect(codigo(e, { tipo: 'atacar', de: 'peru', para: 'venezuela', dados: 1 })).toBe('TE-1')
    expect(codigo(e, { tipo: 'atacar', de: 'egito', para: 'brasil', dados: 1 })).toBe('TE-1')
  })
  it('TE-2: só vizinho inimigo, e a recusa mostra o caminho', () => {
    const e = base({ casas: { argelia: ['azul', 5], polonia: ['verde', 1], brasil: ['azul', 3] } })
    expect(texto(e, { tipo: 'atacar', de: 'argelia', para: 'polonia', dados: 1 })).toBe('A Argélia não encosta na Polônia. Para chegar lá por terra, passe pelo Egito ou pela França.')
    expect(codigo(e, { tipo: 'atacar', de: 'argelia', para: 'brasil', dados: 1 })).toBe('TE-2')
  })
  it('TE-3: até 3 dados, sempre deixando 1', () => {
    expect(codigo(base(), ataque(4))).toBe('TE-3')
    const e = base({ casas: { brasil: ['azul', 3], argelia: ['verde', 3] } })
    expect(codigo(e, ataque(3))).toBe('TE-3')
    expect(codigo(e, ataque(2))).toBeNull()
  })
  it('TE-4, exemplo do manual: 5, 4, 1 contra 6, 3, 1 tira 2 do ataque e 1 da defesa', () => {
    const { estado: e } = aplicar(base(), ataque(3), faces(1, 5, 4, 3, 6, 1))
    expect([e.casas.brasil.exercitos, e.casas.argelia.exercitos]).toEqual([4, 2])
  })
  it('TE-4: dado sem par não conta', () => {
    const e = base({ casas: { brasil: ['azul', 6], argelia: ['verde', 1], cuba: ['verde', 1] } })
    const { estado: x } = aplicar(e, ataque(3), faces(1, 1, 2, 2))
    expect(x.casas.brasil.exercitos).toBe(5)
  })
  it('TE-5: pode atacar de novo e de outro lugar', () => {
    const { estado: e } = aplicar(base(), ataque(3), faces(1, 1, 1, 6, 6, 6))
    expect(e.casas.brasil.exercitos).toBe(3)
    expect(codigo(e, ataque(2))).toBeNull()
  })
  it('TE-6 e TE-7: entram de 1 até os que lutaram, e o conquistado pode atacar', () => {
    const { estado: e } = aplicar(base(), ataque(3), faces(6, 6, 6, 1, 1, 1))
    expect(e.casas.argelia).toMatchObject({ dono: 'azul', exercitos: 1 })
    expect(e.conquista).toEqual({ de: 'brasil', para: 'argelia', max: 3 })
    expect(codigo(e, ataque(1, 'venezuela'))).toBe('TE-6')
    expect(codigo(e, { tipo: 'moverConquista', quantidade: 4 })).toBe('TE-6')
    const x = jogar(e, { tipo: 'moverConquista', quantidade: 3 })
    expect([x.casas.brasil.exercitos, x.casas.argelia.exercitos]).toEqual([3, 3])
    expect(codigo(x, { tipo: 'atacar', de: 'argelia', para: 'egito', dados: 2 })).toBeNull()
  })
  it('TE-6: deixa sempre 1 na origem', () => {
    const e = base({ casas: { brasil: ['azul', 4], argelia: ['verde', 3], cuba: ['verde', 1] } })
    expect(aplicar(e, ataque(3), faces(6, 6, 6, 1, 1, 1)).estado.conquista!.max).toBe(3)
    const y = base({ casas: { brasil: ['azul', 2], argelia: ['verde', 1], cuba: ['verde', 1] } })
    const { estado: x } = aplicar(y, ataque(1), faces(6, 1))
    expect(x.conquista).toBeNull()
    expect([x.casas.brasil.exercitos, x.casas.argelia.exercitos]).toEqual([1, 1])
  })
})

describe('AR: ataque aéreo', () => {
  const base = (china: number, avioes: number, opcoes = {}) =>
    montar({ cores: ['azul', 'verde', 'preto'], casas: { brasil: ['azul', 3], china: ['verde', china], peru: ['verde', 1] }, bases: { azul: avioes }, opcoes })
  const voar = (n: number, alvo = 'china'): Acao => ({ tipo: 'bombardear', alvo, avioes: n })

  it('AR-1: qualquer inimigo com 2 ou mais, vizinho ou não', () => {
    const e = base(5, 4)
    expect(codigo(e, voar(2))).toBeNull()
    expect(codigo(e, voar(2, 'peru'))).toBe('AR-1')
    expect(codigo(e, voar(2, 'brasil'))).toBe('AR-1')
  })
  it('AR-2: só com o que está na base, sem misturar com a caixa', () => {
    expect(codigo(base(5, 2), voar(3))).toBe('AR-2')
    expect(codigo(base(5, 0), voar(1))).toBe('AR-2')
  })
  it('AR-3 e AR-4: 1 dado de cada lado, com qualquer número de aviões', () => {
    // antiaéreo 6 (derruba 2), bombas 5 (tira 2): só dois dados no roteiro
    const { estado: e, eventos } = aplicar(base(8, 10), voar(10), faces(6, 5))
    expect(achar(eventos, 'bombardeou')).toMatchObject({ abatidos: 2, bombas: 2, destruidos: 2, avioes: 8, defesa: 6 })
    expect(caixa(e, 'azul')).toBe(2)
  })
  it('AR-3: caiu o último avião, não há dado de bombas', () => {
    const { estado: e, eventos } = aplicar(base(8, 1), voar(1), faces(4))
    expect(achar(eventos, 'bombardeou')).toMatchObject({ abatidos: 1, bombas: null })
    expect(e.bombardeio).toBeNull()
  })
  it('AR-5: nunca zera o alvo', () => {
    const { estado: e } = aplicar(base(2, 3), voar(3), faces(1, 6))
    expect(e.casas.china).toMatchObject({ dono: 'verde', exercitos: 1 })
    expect(e.bombardeio).toBeNull()
  })
  it('AR-6 e AR-7: faces dos dados', () => {
    const cai = [1, 2, 3, 4, 5, 6].map((f) => achar(aplicar(base(9, 5), voar(5), faces(1, f)).eventos, 'bombardeou').bombas)
    expect(cai).toEqual([0, 0, 0, 1, 2, 3])
    const abate = [1, 2, 3, 4, 5, 6].map((f) => achar(aplicar(base(9, 5), voar(5), faces(f, 1)).eventos, 'bombardeou').antiaereo)
    expect(abate).toEqual([0, 0, 0, 1, 1, 2])
    expect(achar(aplicar(base(9, 5, { dadoAntiaereo: [0, 0, 0, 2, 2, 2] }), voar(5), faces(4, 1)).eventos, 'bombardeou').antiaereo).toBe(2)
  })
  it('AR-8: parar só se a opção deixar', () => {
    const e = aplicar(base(9, 5), voar(5), faces(1, 1)).estado
    expect(jogar(e, { tipo: 'pararBombardeio' }).jogadores[0].base).toBe(5)
    expect(codigo(e, voar(1))).toBe('AR-3')
    expect(codigo(aplicar(base(9, 5, { podePararBombardeio: false }), voar(5), faces(1, 1)).estado, { tipo: 'pararBombardeio' })).toBe('AR-8')
  })
  it('AR-9: os que sobram voltam para a base, ou para a caixa', () => {
    const e = aplicar(base(2, 3), voar(2), faces(1, 6)).estado
    expect(e.jogadores[0].base).toBe(3)
    expect(aplicar(base(2, 3, { avioesVoltamPara: 'caixa' }), voar(2), faces(1, 6)).estado.jogadores[0].base).toBe(1)
  })
})

describe('DE: deslocar', () => {
  const base = (extra: Partial<Situacao> = {}) =>
    montar({
      cores: ['azul', 'verde', 'preto'],
      casas: { brasil: ['azul', 5], argentina: ['azul', 1], peru: ['azul', 1], africadosul: ['azul', 3], congo: ['azul', 1], cuba: ['verde', 1] },
      mudar: { fase: 'deslocar' },
      ...extra,
    })
  const anda = (de: string, para: string, quantidade: number): Acao => ({ tipo: 'deslocar', de, para, quantidade })
  const voa = (de: string, para: string, quantidade: number): Acao => ({ tipo: 'voar', de, para, quantidade })

  it('DE-1: só para vizinho seu, deixando 1', () => {
    const e = base()
    expect(codigo(e, anda('brasil', 'argentina', 4))).toBeNull()
    expect(codigo(e, anda('brasil', 'argentina', 5))).toBe('DE-1')
    expect(codigo(e, anda('brasil', 'congo', 1))).toBe('DE-1')
    expect(codigo(e, anda('brasil', 'venezuela', 1))).toBe('DE-1')
    expect(texto(e, anda('brasil', 'africadosul', 1))).toMatch(/dá para voar/)
  })
  it('DE-2: cada exército anda uma vez, os outros do mesmo lugar podem', () => {
    let e = jogar(base(), anda('brasil', 'argentina', 3))
    expect(codigo(e, anda('argentina', 'peru', 1))).toBeNull() // o que já estava lá
    e = jogar(e, anda('argentina', 'peru', 1))
    expect(codigo(e, anda('argentina', 'peru', 1))).toBe('DE-2')
  })
  it('DE-3: voar só de Centro para Centro', () => {
    const e = base()
    expect(codigo(e, voa('brasil', 'africadosul', 2))).toBeNull()
    expect(codigo(e, voa('brasil', 'congo', 2))).toBe('DE-3')
  })
  it('DE-4: quem voou não anda, quem andou não voa', () => {
    let e = jogar(base({ casas: { brasil: ['azul', 5], africadosul: ['azul', 1], congo: ['azul', 1], cuba: ['verde', 1] } }), voa('brasil', 'africadosul', 3))
    e = jogar(e, anda('africadosul', 'congo', 1)) // o que já estava lá pode
    expect(codigo(e, anda('africadosul', 'congo', 1))).toBe('DE-4')
    let f = jogar(base({ casas: { argentina: ['azul', 5], brasil: ['azul', 1], africadosul: ['azul', 1], cuba: ['verde', 1] } }), anda('argentina', 'brasil', 3))
    f = jogar(f, voa('brasil', 'africadosul', 1))
    expect(codigo(f, voa('brasil', 'africadosul', 1))).toBe('DE-4')
  })
  it('DE-5: quem conquistou pode deslocar, conforme a opção', () => {
    const casas: Situacao['casas'] = { brasil: ['azul', 5], argelia: ['verde', 1], egito: ['azul', 1], cuba: ['verde', 1] }
    const rodar = (conquistadorPodeDeslocar: boolean) => {
      const e = montar({ cores: ['azul', 'verde', 'preto'], casas, opcoes: { conquistadorPodeDeslocar } })
      const x = aplicar(e, { tipo: 'atacar', de: 'brasil', para: 'argelia', dados: 3 }, faces(6, 6, 6, 1)).estado
      return codigo(jogar(x, { tipo: 'moverConquista', quantidade: 3 }, { tipo: 'encerrarFase' }), anda('argelia', 'egito', 2))
    }
    expect(rodar(true)).toBeNull()
    expect(rodar(false)).toBe('DE-2')
  })
  it('na vez seguinte, todos podem se mover de novo', () => {
    let e = jogar(base(), anda('brasil', 'argentina', 3), { tipo: 'encerrarVez' })
    e = ate(e, (x) => x.vez === 0 && x.fase === 'atacar' || x.fase === 'fim')
    expect(e.casas.argentina.andaram).toBe(0)
  })
})

describe('CA: cartas', () => {
  const N2 = numeros(2)
  const N3 = numeros(3)
  const base = (mao: string[], extra: Partial<Situacao> = {}) =>
    montar({ cores: ['azul', 'verde', 'preto'], casas: { brasil: ['azul', 5], peru: ['azul', 1], japao: ['azul', 2], china: ['verde', 8], cuba: ['verde', 1] }, maos: { azul: mao }, ...extra })

  it('CA-1: 3 cartas por vez, não por conquista', () => {
    expect(codigo(base([]), { tipo: 'pegarCartas' })).toBe('CA-1')
    const r = aplicar(base([], { mudar: { conquistou: true } }), { tipo: 'pegarCartas' })
    expect(r.estado.jogadores[0].cartas).toHaveLength(3)
    expect(r.estado.monte).toHaveLength(58)
  })
  it('CA-2: no máximo 5 na mão', () => {
    const com = (n: number) => base(N2.slice(0, n), { mudar: { conquistou: true } })
    expect(aplicar(com(3), { tipo: 'pegarCartas' }).estado.jogadores[0].cartas).toHaveLength(5)
    expect(codigo(com(5), { tipo: 'pegarCartas' })).toBe('CA-2')
  })
  it('CA-3: carta com vários vale por 1, uma vez só', () => {
    const c = da('peru') // Peru, Argentina
    const e = base([c])
    expect(codigo(e, { tipo: 'cartaExercito', carta: c, territorio: 'brasil', numericas: [] })).toBe('CA-3')
    const x = jogar(e, { tipo: 'cartaExercito', carta: c, territorio: 'peru', numericas: [] })
    expect(x.casas.peru.exercitos).toBe(2)
    expect(codigo(x, { tipo: 'cartaExercito', carta: c, territorio: 'peru', numericas: [] })).toBe('CA-3')
    const cont = base([doCont('AS')])
    expect(codigo(cont, { tipo: 'cartaExercito', carta: doCont('AS'), territorio: 'brasil', numericas: [] })).toBeNull()
  })
  it('CA-4: território seu, 1 exército mais a soma', () => {
    const e = jogar(base([da('brasil'), N2[0], N3[0]]), { tipo: 'cartaExercito', carta: da('brasil'), territorio: 'brasil', numericas: [N2[0], N3[0]] })
    expect(e.casas.brasil.exercitos).toBe(11)
    expect(e.jogadores[0].cartas).toEqual([])
    expect(codigo(base([da('china')]), { tipo: 'cartaExercito', carta: da('china'), territorio: 'china', numericas: [] })).toBe('CA-4')
  })
  it('CA-5, exemplo do manual: China com +2 e +3 dá 6 aviões, que saem da caixa', () => {
    const a: Acao = { tipo: 'cartaAviao', carta: da('china'), territorio: 'china', numericas: [N2[0], N3[0]] }
    const mao = [da('china'), N2[0], N3[0]]
    const { estado: e, eventos } = aplicar(base(mao, { bases: { azul: 2 } }), a, faces(1, 1))
    expect(achar(eventos, 'usouCarta').total).toBe(6)
    expect(e.bombardeio).toMatchObject({ avioes: 6, origem: 'caixa' })
    expect([e.jogadores[0].base, caixa(e, 'azul')]).toEqual([2, 2])
    expect(jogar(e, { tipo: 'pararBombardeio' }).jogadores[0].base).toBe(8)
    expect(codigo(base(mao, { bases: { azul: 5 } }), a)).toBe('CA-5')
    expect(codigo(base([da('brasil')]), { tipo: 'cartaAviao', carta: da('brasil'), territorio: 'brasil', numericas: [] })).toBe('CA-5')
    expect(codigo(base([da('cuba')]), { tipo: 'cartaAviao', carta: da('cuba'), territorio: 'cuba', numericas: [] })).toBe('AR-1')
  })
  it('CA-6: 2 cartas de territórios seus levam exércitos, deixando 1', () => {
    const cs: [string, string] = [da('brasil'), da('japao')]
    const levar = (quantidade: number): Acao => ({ tipo: 'transportar', cartas: cs, de: 'brasil', para: 'japao', quantidade })
    const e = base(cs)
    expect(codigo(e, levar(5))).toBe('CA-6')
    expect(codigo(e, { tipo: 'transportar', cartas: cs, de: 'brasil', para: 'peru', quantidade: 1 })).toBe('CA-6')
    const x = jogar(e, levar(4))
    expect([x.casas.brasil.exercitos, x.casas.japao.exercitos, x.jogadores[0].cartas.length]).toEqual([1, 6, 0])
    // Pela opção padrão não conta como movimento
    expect(x.casas.japao.voaram).toBe(0)
    expect(jogar(base(cs, { opcoes: { transportePorCartaContaComoMovimento: true } }), levar(4)).casas.japao.voaram).toBe(4)
  })
  it('CA-7: número sozinho não vale', () => {
    expect(codigo(base([N2[0]]), { tipo: 'cartaExercito', carta: N2[0], territorio: 'brasil', numericas: [] })).toBe('CA-7')
  })
  it('CA-8: descartar quando quiser, na própria vez', () => {
    const e = jogar(base([N2[0]], { mudar: { fase: 'deslocar' } }), { tipo: 'descartar', carta: N2[0] })
    expect(e.descarte).toEqual([N2[0]])
  })
  it('CA-9: 10 no descarte voltam ao monte, e o monte vazio reembaralha no meio da compra', () => {
    const e = base([N2[0]])
    const nove = e.monte.splice(0, 9)
    const x = aplicar({ ...e, descarte: nove }, { tipo: 'descartar', carta: N2[0] })
    expect(x.estado.descarte).toEqual([])
    expect(x.estado.monte).toHaveLength(61)
    const f = base([], { mudar: { conquistou: true } })
    const y = jogar({ ...f, descarte: f.monte.slice(1, 6), monte: f.monte.slice(0, 1) }, { tipo: 'pegarCartas' })
    expect(y.jogadores[0].cartas).toHaveLength(3)
    expect(y.monte).toHaveLength(3)
  })
  it('CA-10: esqueceu, perdeu, se a opção estiver ligada', () => {
    const rodar = (esqueceuPerdeu: boolean) => jogar(base([], { opcoes: { esqueceuPerdeu }, mudar: { conquistou: true } }), { tipo: 'encerrarVez' }).jogadores[0].cartas.length
    expect([rodar(true), rodar(false)]).toEqual([0, 3])
  })
})

describe('OB e EL: objetivos, eliminação e vitória', () => {
  const ultimo = (extra: Partial<Situacao> = {}) =>
    montar({ cores: ['azul', 'verde', 'preto'], casas: { brasil: ['azul', 5], argelia: ['verde', 1] }, ...extra })
  const golpe: Acao = { tipo: 'atacar', de: 'brasil', para: 'argelia', dados: 3 }
  const vence = faces.bind(null, 6, 6, 6, 1)

  it('OB-1: cada tipo de objetivo', () => {
    const e = (casas: Situacao['casas'], objetivo: string) => cumpriu(montar({ cores: ['azul', 'verde', 'preto'], casas, objetivos: { azul: objetivo } }), 'azul')
    const inteiro = (...c: string[]) => c.flatMap((x) => doContinente(x).map((t) => t.id))
    expect(e(todas('azul', inteiro('AN', 'AF')), 'o07')).toBe(true)
    expect(e(todas('azul', inteiro('AN', 'AF').slice(1)), 'o07')).toBe(false)
    expect(e(todas('azul', inteiro('EU', 'OC')), 'o12')).toBe(false)
    expect(e(todas('azul', inteiro('EU', 'OC', 'AS')), 'o12')).toBe(true)
    expect(e({ orientemedio: ['azul', 49] }, 'o13')).toBe(false)
    expect(e({ orientemedio: ['azul', 50] }, 'o13')).toBe(true)
    expect(e(todas('azul', territorios.slice(0, 24).map((t) => t.id)), 'o14')).toBe(true)
    const ces = territorios.filter((t) => t.centro).map((t) => t.id)
    expect(e(todas('azul', ces.slice(0, 8)), 'o15')).toBe(true)
    expect(e(todas('azul', ces.slice(0, 5), 9), 'o19')).toBe(false)
    expect(e(todas('azul', ces.slice(0, 5), 10), 'o19')).toBe(true)
    expect(e({ novayork: ['azul', 20], japao: ['azul', 19] }, 'o20')).toBe(false)
    expect(e({ novayork: ['azul', 20], japao: ['azul', 20] }, 'o20')).toBe(true)
  })
  it('OB-2: a própria cor, ou cor que outro eliminou, vira 24 territórios', () => {
    const e = ultimo({ objetivos: { azul: 'o01', preto: 'o04' } })
    expect(objetivoAtual(e, 'azul').territorios).toBe(24)
    expect(objetivoAtual(e, 'preto').cor).toBe('verde')
    const r = aplicar(e, golpe, vence())
    expect(objetivoAtual(r.estado, 'preto').territorios).toBe(24)
    expect(achar(r.eventos, 'objetivoMudou')).toMatchObject({ cor: 'preto', motivo: 'eliminada' })
  })
  it('OB-3: cumpriu, venceu', () => {
    const r = aplicar(ultimo({ objetivos: { azul: 'o04' } }), golpe, vence())
    expect(r.estado).toMatchObject({ fase: 'fim', vencedor: { cor: 'azul', motivo: 'objetivo' } })
    expect(codigo(r.estado, { tipo: 'encerrarVez' })).toBe('OB-3')
  })
  it('OB-3: na própria vez, ou a qualquer momento', () => {
    // O Preto tem 24 territórios, mas quem joga é o Azul.
    const rodar = (vitoria: 'na-propria-vez' | 'a-qualquer-momento') => jogar(ultimo({ objetivos: { preto: 'o14' }, opcoes: { vitoria }, casas: { brasil: ['azul', 5], argelia: ['verde', 2] } }), { tipo: 'encerrarFase' }).vencedor?.cor
    expect(rodar('na-propria-vez')).toBeUndefined()
    expect(rodar('a-qualquer-momento')).toBe('preto')
  })
  it('OB-4: com 1 território, vira 3 Centros, só com a opção', () => {
    const rodar = (umTerritorioMudaObjetivo: boolean) => {
      const e = ultimo({ casas: { brasil: ['azul', 5], argelia: ['verde', 1], suecia: ['verde', 1] }, opcoes: { umTerritorioMudaObjetivo } })
      return objetivoAtual(aplicar(e, golpe, vence()).estado, 'verde').centros
    }
    expect([rodar(true), rodar(false)]).toEqual([3, undefined])
  })
  it('EL-1: sem territórios está fora, e as cartas passam, até 5', () => {
    const n = numeros(2)
    const e = ultimo({ maos: { azul: n.slice(0, 3), verde: n.slice(3, 7) } })
    const r = aplicar(e, golpe, sequencia(vence(), 0.5))
    expect(r.estado.jogadores[1]).toMatchObject({ vivo: false, cartas: [], eliminadoPor: 'azul' })
    expect(r.estado.jogadores[0].cartas).toHaveLength(5)
    expect(r.estado.descarte).toHaveLength(2)
    const x = aplicar(ultimo({ maos: { azul: n.slice(0, 3), verde: n.slice(3, 7) }, opcoes: { excessoNaEliminacao: 'escolha' } }), golpe, vence()).estado
    const y = jogar(x, { tipo: 'moverConquista', quantidade: 1 })
    expect(codigo(y, { tipo: 'encerrarVez' })).toBe('EL-1')
    expect(codigo(y, { tipo: 'herdar', cartas: n.slice(3, 6) })).toBe('EL-1')
    expect(jogar(y, { tipo: 'herdar', cartas: n.slice(3, 5) }).jogadores[0].cartas).toEqual(n.slice(0, 5))
    // O eliminado não joga mais
    const depois = jogar(r.estado, { tipo: 'moverConquista', quantidade: 1 }, { tipo: 'encerrarVez' })
    expect(depois.jogadores[depois.vez].cor).toBe('preto')
  })
  it('partida curta: acaba na rodada 8, com mais territórios', () => {
    const e = ultimo({ opcoes: { partidaCurta: true }, casas: { brasil: ['azul', 5], argelia: ['verde', 1] }, objetivos: { preto: 'o13' }, mudar: { rodada: 8, vez: 2 } })
    expect(jogar(e, { tipo: 'encerrarVez' }).vencedor).toEqual({ cor: 'preto', motivo: 'rodadas' })
  })
})

function sequencia(s: () => number, depois: number) {
  return () => {
    try {
      return s()
    } catch {
      return depois
    }
  }
}

it('CP-5: o centro de cada carta está entre os territórios dela', () => {
  for (const c of cartas) if (c.centro) expect(c.territorios).toContain(territorio(c.centro).id)
})
