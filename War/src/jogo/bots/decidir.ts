// Os bots: reforçar, atacar, remanejar. Cada território recebe uma nota e o bot segue a maior.
// Só vê o que um jogador veria (ver.ts) e só joga o que o motor aceita (porQueNao).
import { carta } from '../../comum/cartas'
import { condicoes } from '../../comum/objetivos'
import { chanceDeConquistar, estragoMedio, receber } from '../../comum/regras'
import { continente, doContinente, territorio, territorios } from '../../comum/tabuleiro'
import { acoesPossiveis, comCartas } from '../motor/acoes'
import { atual, cabemEm, casa, dele, jogador, objetivoAtual, podemSair } from '../motor/estado'
import { porQueNao, valorDasCartas } from '../motor/porQueNao'
import type { Acao, Estado } from '../motor/tipos'
import { oQueVe } from './ver'

/** Depois disto, o bot só encerra o que abriu e passa a vez. */
export const LIMITE_POR_VEZ = 250

const CHANCE = 0.6
const CHANCE_SE_FECHA = 0.45
/** Ainda sem conquista na vez: vale arriscar mais em alvo fraco, para pegar cartas. */
const CHANCE_POR_CARTAS = 0.5
const ALVO_FRACO = 2
const ALVO_DE_AVIAO = 4
const MUITAS_CARTAS = 4

export function decidir(estado: Estado, jaFez = 0): Acao {
  const e = oQueVe(estado)
  const m = new Mesa(e, estado.sorte)
  if (e.etapa === 'preparacao') return m.melhor(acoesPossiveis(e), (a) => m.notaDeEscolha(a))
  if (e.conquista) return m.entrar()
  if (e.heranca) return m.melhor(acoesPossiveis(e), (a) => (a.tipo === 'herdar' ? a.cartas.reduce((s, c) => s + m.notaDaCarta(c), 0) : 0))
  if (e.bombardeio) return m.seguirBombardeio()
  const cansou = jaFez >= LIMITE_POR_VEZ
  if (e.fase === 'receber') return (!cansou && m.usarCartas()) || m.reforcar() || { tipo: 'encerrarFase' }
  if (e.fase === 'atacar') return (!cansou && (m.usarCartas() || m.bombardear() || m.atacar())) || { tipo: 'encerrarFase' }
  return (!cansou && (m.remanejar() || m.abrirLugarNaMao())) || (porQueNao(e, { tipo: 'pegarCartas' }) ? { tipo: 'encerrarVez' } : { tipo: 'pegarCartas' })
}

class Mesa {
  readonly eu: string
  readonly meus: string[]
  /** Quanto cada território ajuda o objetivo. */
  readonly quero = new Map<string, number>()
  /** Pilhas que o objetivo pede: quantos exércitos têm que ficar ali. */
  readonly pilha = new Map<string, number>()
  readonly faltaPouco: boolean
  private readonly valores = new Map<string, number>()
  private acaso: number

  constructor(
    readonly e: Estado,
    sorte: number,
  ) {
    this.eu = atual(e).cor
    this.meus = dele(e, this.eu)
    this.acaso = (Math.imul(sorte ^ 0x2c1b3c6d, 0x297a2d39) >>> 0) % 2147483646
    this.faltaPouco = this.lerObjetivo()
  }

  /** Um pouco de sorte, para não jogarem sempre igual. Não gasta nem revela o sorteio da partida. */
  private sorte(tamanho: number) {
    this.acaso = ((this.acaso + 1) * 48271) % 2147483647
    return (this.acaso / 2147483647) * tamanho
  }

  melhor<T>(itens: T[], nota: (x: T) => number): T {
    let campeao = itens[0]
    let maior = -Infinity
    for (const x of itens) {
      const n = nota(x) + this.sorte(0.6)
      if (n > maior) [campeao, maior] = [x, n]
    }
    return campeao
  }

  private ex = (id: string) => casa(this.e, id).exercitos
  private meu = (id: string) => casa(this.e, id).dono === this.eu
  private inimigos = (id: string) => territorio(id).vizinhos.filter((v) => !this.meu(v))
  private naFrente = (id: string) => this.inimigos(id).length > 0
  private maiorAmeaca = (id: string) => Math.max(0, ...this.inimigos(id).map(this.ex))

  // Objetivo
  private lerObjetivo() {
    const { e, eu, meus } = this
    const o = objetivoAtual(e, eu)
    const querer = (ids: string[], peso: number) => ids.forEach((id) => this.quero.set(id, (this.quero.get(id) ?? 0) + peso))
    const todoContinente = (id: string, peso: number) => querer(doContinente(id).map((t) => t.id), peso)
    const { bonus } = receber(meus)
    const faltaMaioria = (b: (typeof bonus)[number]) => (b.tipo ? 0 : b.falta)

    if (o.tipo === 'destruir') {
      const restam = dele(e, o.cor!)
      querer(restam, 3 + 9 / restam.length)
      return restam.length <= 3
    }
    for (const id of o.inteiros ?? []) todoContinente(id, 2.5)
    if (o.totalDeInteiros) {
      const extra = bonus.filter((b) => !o.inteiros?.includes(b.id)).sort((a, b) => a.total - a.tem - (b.total - b.tem))
      extra.slice(0, o.totalDeInteiros - (o.inteiros?.length ?? 0)).forEach((b) => todoContinente(b.id, 2.5))
    }
    const maiorias = [
      ...bonus.filter((b) => o.maiorias?.includes(b.id)),
      ...[...bonus].sort((a, b) => faltaMaioria(a) - faltaMaioria(b)).slice(0, o.totalDeMaiorias ?? 0),
    ]
    for (const b of maiorias) todoContinente(b.id, faltaMaioria(b) ? 2.5 : 1)
    if (o.territorios) querer(territorios.map((t) => t.id), 1)
    if (o.centros) querer(territorios.filter((t) => t.centro).map((t) => t.id), 3)
    for (const [id, q] of Object.entries(o.exercitosEm ?? {})) {
      querer([id], 8)
      this.pilha.set(id, q)
    }
    if (o.minimoPorCentro) {
      const centros = meus.filter((id) => territorio(id).centro).sort((a, b) => this.ex(b) - this.ex(a))
      centros.slice(0, o.centros).forEach((id) => this.pilha.set(id, o.minimoPorCentro!))
    }
    return condicoes(o, meus, this.ex).reduce((s, c) => s + c.falta, 0) <= 2
  }

  private faltaNaPilha = (id: string) => (this.meu(id) ? Math.max(0, (this.pilha.get(id) ?? 0) - this.ex(id)) : 0)

  // Notas
  private bonusCom(cont: string, tem: number) {
    const c = continente(cont)
    return tem >= c.territorios ? c.bonusInteiro : tem >= c.minimoMaioria ? c.bonusMaioria : 0
  }
  private quantosDe = (cor: string, cont: string) => doContinente(cont).filter((t) => casa(this.e, t.id).dono === cor).length

  /** Exércitos a mais por vez se este território virar meu. */
  private ganhoDeBonus(id: string) {
    const cont = territorio(id).continente
    const tenho = this.quantosDe(this.eu, cont)
    return this.bonusCom(cont, tenho + 1) - this.bonusCom(cont, tenho)
  }

  /** Quanto vale ter este território. */
  valor(id: string): number {
    let v = this.valores.get(id)
    if (v === undefined) {
      const t = territorio(id)
      const { dono } = casa(this.e, id)
      v = 1 + (this.quero.get(id) ?? 0) * (this.faltaPouco ? 2 : 1) + (t.centro ? 2.5 : 0)
      v += (1.5 * this.quantosDe(this.eu, t.continente)) / continente(t.continente).territorios
      if (dono && dono !== this.eu) {
        v += this.ganhoDeBonus(id)
        const tem = this.quantosDe(dono, t.continente)
        v += (this.bonusCom(t.continente, tem) - this.bonusCom(t.continente, tem - 1)) / 2
        // O último território de alguém traz as cartas dele.
        if (dele(this.e, dono).length === 1) v += 2 + jogador(this.e, dono).cartas.length
      }
      this.valores.set(id, v)
    }
    return v
  }

  private fecha = (id: string) => !!territorio(id).centro || this.ganhoDeBonus(id) > 0 || (this.faltaPouco && this.quero.has(id))

  private chanceMinima(alvo: string) {
    if (this.fecha(alvo)) return CHANCE_SE_FECHA
    return !this.e.conquistou && this.ex(alvo) <= ALVO_FRACO ? CHANCE_POR_CARTAS : CHANCE
  }

  /** Vale a pena ter mais `mais` exércitos aqui? */
  private notaDeReforco(id: string, mais: number) {
    if (this.faltaNaPilha(id)) return 20
    const alvos = this.inimigos(id)
    if (!alvos.length) return 0
    const tenho = this.ex(id)
    const ataque = Math.max(...alvos.map((v) => this.valor(v) * chanceDeConquistar(Math.min(tenho + mais, 60), Math.min(this.ex(v), 60))))
    const ameaca = this.maiorAmeaca(id)
    const defesa = (this.valor(id) * Math.max(0, ameaca - tenho + 1)) / (ameaca + tenho)
    return ataque + defesa
  }

  notaDeEscolha(a: Acao) {
    if (a.tipo === 'escolherPar') return a.territorios.reduce((s, id) => s + this.valor(id), 0) / 2
    return 'territorio' in a ? this.valor(a.territorio) : 0
  }

  notaDaCarta(id: string) {
    const c = carta(id)
    return c.tipo === 'numero' ? c.valor! : 2 + Math.max(...c.territorios!.map((t) => (this.meu(t) ? 1.5 : 0))) + c.territorios!.length / 6
  }

  // 1. Reforçar: primeiro o que tem lugar certo, depois as 1 ou 2 melhores fronteiras.
  reforcar(): Acao | null {
    const { aColocar } = this.e
    const colocar = (ids: string[], quantidade: number): Acao => ({
      tipo: 'colocar',
      territorio: this.melhor(ids, (id) => this.notaDeReforco(id, quantidade)),
      quantidade,
    })
    const centro = Object.entries(aColocar.centros).find(([, n]) => n)
    if (centro) return { tipo: 'colocar', territorio: centro[0], quantidade: centro[1] }
    const doBonus = Object.entries(aColocar.continentes).find(([, n]) => n)
    if (doBonus) return colocar(this.meus.filter((id) => territorio(id).continente === doBonus[0]), doBonus[1])
    const { livre } = aColocar
    if (!livre) return null
    const a = colocar(this.meus, livre > 5 ? Math.ceil(livre * 0.6) : livre)
    return a.tipo === 'colocar' && a.quantidade > cabemEm(this.e, a.territorio) ? { ...a, quantidade: 1 } : a
  }

  // 2. Atacar
  private ataques() {
    return this.meus.flatMap((de) => {
      // A pilha do objetivo não se gasta em ataque.
      if (this.ex(de) < 2 || this.pilha.has(de)) return []
      return this.inimigos(de).map((para) => ({ de, para, chance: chanceDeConquistar(this.ex(de), this.ex(para)) }))
    })
  }

  atacar(): Acao | null {
    const bons = this.ataques().filter((a) => a.chance > this.chanceMinima(a.para))
    if (!bons.length) return null
    const { de, para } = this.melhor(bons, (a) => this.valor(a.para) * a.chance)
    return { tipo: 'atacar', de, para, dados: Math.min(3, this.ex(de) - 1) }
  }

  /** Avião só quando abre caminho: alvo com 4 ou mais e um ataque por terra logo depois. */
  private abreCaminho(alvo: string, avioes: number) {
    const antes = this.ex(alvo)
    if (antes < ALVO_DE_AVIAO) return 0
    const depois = Math.max(1, Math.round(antes - estragoMedio(avioes, antes)))
    const daqui = Math.max(0, ...territorio(alvo).vizinhos.filter((v) => this.meu(v) && !this.pilha.has(v)).map(this.ex))
    const chance = chanceDeConquistar(daqui, depois)
    if (chance <= this.chanceMinima(alvo) || chanceDeConquistar(daqui, antes) > 0.85) return 0
    return this.valor(alvo) * chance
  }

  bombardear(): Acao | null {
    const { base } = atual(this.e)
    if (base < 2) return null
    const alvos = territorios.map((t) => t.id).filter((id) => !this.meu(id) && this.abreCaminho(id, base))
    return alvos.length ? { tipo: 'bombardear', alvo: this.melhor(alvos, (id) => this.abreCaminho(id, base)), avioes: base } : null
  }

  seguirBombardeio(): Acao {
    const { alvo } = this.e.bombardeio!
    const daqui = Math.max(0, ...territorio(alvo).vizinhos.filter(this.meu).map(this.ex))
    const parar: Acao = { tipo: 'pararBombardeio' }
    return chanceDeConquistar(daqui, this.ex(alvo)) > 0.9 && !porQueNao(this.e, parar) ? parar : { tipo: 'continuarBombardeio' }
  }

  /** Conquistou: vão todos, a não ser que a origem continue mais ameaçada. */
  entrar(): Acao {
    const { de, para, max } = this.e.conquista!
    const vaoTodos = !this.naFrente(de) || (this.naFrente(para) && this.notaDeReforco(para, max) >= this.notaDeReforco(de, max) * 0.8)
    return { tipo: 'moverConquista', quantidade: vaoTodos && !this.faltaNaPilha(de) ? max : 1 }
  }

  // 3. Remanejar: do interior para a fronteira, a pé ou voando.
  remanejar(): Acao | null {
    const { e } = this
    const longe = this.distanciaDaFrente()
    for (const de of this.meus) {
      const sobra = this.pilha.has(de) ? 0 : podemSair(e, de)
      const d = longe.get(de) ?? Infinity
      if (!sobra || !d) continue
      const andar = territorio(de).vizinhos.filter((v) => this.meu(v) && (longe.get(v) ?? Infinity) < d)
      const voar = territorio(de).centro ? this.meus.filter((id) => id !== de && territorio(id).centro && longe.get(id) === 0) : []
      const nota = (id: string) => this.notaDeReforco(id, sobra) - (longe.get(id) ?? 0)
      const destinos = [...new Set([...andar, ...voar])]
      const possiveis = destinos.flatMap((para): Acao[] =>
        [{ tipo: andar.includes(para) ? 'deslocar' : 'voar', de, para, quantidade: sobra } as Acao].filter((a) => !porQueNao(e, a)),
      )
      if (possiveis.length) return this.melhor(possiveis, (a) => ('para' in a ? nota(a.para) : 0))
    }
    return null
  }

  /** Passos por territórios meus até um que encosta em inimigo, ou até a pilha do objetivo. */
  private distanciaDaFrente() {
    const r = new Map(this.meus.filter((id) => this.naFrente(id) || this.faltaNaPilha(id)).map((id) => [id, 0]))
    const fila = [...r.keys()]
    for (const id of fila)
      for (const v of territorio(id).vizinhos)
        if (this.meu(v) && !r.has(v)) {
          r.set(v, r.get(id)! + 1)
          fila.push(v)
        }
    return r
  }

  // Cartas: com 4 ou mais, ou quando completam a pilha do objetivo.
  usarCartas(): Acao | null {
    const { e } = this
    const { cartas } = atual(e)
    const muitas = cartas.length >= MUITAS_CARTAS
    if (!cartas.length || (!muitas && !this.pilha.size)) return null
    const notas = comCartas(e)
      .map((a) => ({ a, nota: this.notaDoUso(a, muitas) }))
      .filter((x) => x.nota > 0 && !porQueNao(e, x.a))
    return notas.length ? this.melhor(notas, (x) => x.nota).a : null
  }

  private notaDoUso(a: Acao, muitas: boolean) {
    if (a.tipo === 'cartaExercito') {
      const total = valorDasCartas(a.numericas)
      const falta = this.faltaNaPilha(a.territorio)
      if (falta) return total >= falta ? 50 : muitas ? 10 + total : 0
      return muitas ? total + (this.naFrente(a.territorio) ? Math.min(4, this.notaDeReforco(a.territorio, total) / 2) : -1.5) : 0
    }
    if (!muitas) return 0
    if (a.tipo === 'cartaAviao' && this.e.fase === 'atacar') {
      const total = valorDasCartas(a.numericas)
      return this.abreCaminho(a.territorio, total) ? total + 1 : 0
    }
    // Tira do interior e leva para a frente.
    if (a.tipo === 'transportar' && !this.naFrente(a.de) && !this.pilha.has(a.de) && this.naFrente(a.para) && a.quantidade > 3) return a.quantidade / 2
    return 0
  }

  /** Vai pegar cartas e a mão está cheia de números soltos: solta o menor. */
  abrirLugarNaMao(): Acao | null {
    const { conquistou } = this.e
    const { cartas } = atual(this.e)
    if (!conquistou || cartas.length < 5) return null
    const pior = [...cartas].sort((a, b) => this.notaDaCarta(a) - this.notaDaCarta(b))[0]
    return { tipo: 'descartar', carta: pior }
  }
}
