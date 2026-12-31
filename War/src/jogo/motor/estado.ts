// Montagem da partida e consultas. Nada aqui sabe de tela nem de bot.
import { cartas } from '../../comum/cartas'
import { condicoes, objetivos, type Objetivo } from '../../comum/objetivos'
import type { Sorteador } from '../../comum/regras'
import { cores, territorios } from '../../comum/tabuleiro'
import { PADRAO, type Casa, type Estado, type Evento, type Jogador, type Opcoes } from './tipos'
import { comecarPartida } from './vez'

export const AVIOES = 10
export const MAO = 5
const VINTE_E_QUATRO = objetivos.find((o) => o.tipo === 'destruir')!.substituto!
/** OB-4, só do manual antigo. Não existe como carta. */
export const TRES_CENTROS: Objetivo = { id: '3ce', texto: '3 Centros Estratégicos quaisquer.', tipo: 'conquistar', centros: 3 }

export const objetivoPorId = (id: string) => (id === TRES_CENTROS.id ? TRES_CENTROS : objetivos.find((o) => o.id === id)!)

// Sorteio com semente (mulberry32), guardado no próprio estado.
export function sortear(e: Estado): number {
  e.sorte = (e.sorte + 0x6d2b79f5) | 0
  let t = Math.imul(e.sorte ^ (e.sorte >>> 15), 1 | e.sorte)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function embaralhar<T>(itens: T[], s: Sorteador): T[] {
  const r = [...itens]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(s() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

// Consultas
export const atual = (e: Estado): Jogador => e.jogadores[e.vez]
export const jogador = (e: Estado, cor: string) => e.jogadores.find((j) => j.cor === cor)!
export const casa = (e: Estado, id: string): Casa => e.casas[id]
export const meu = (e: Estado, id: string) => e.casas[id].dono === atual(e).cor
export const dele = (e: Estado, cor: string) => territorios.filter((t) => e.casas[t.id].dono === cor).map((t) => t.id)
export const nomeDaCor = (cor: string) => cores.find((c) => c.id === cor)!.nome

/** CP-3: base + caixa + em combate = 10, sempre. */
export function caixa(e: Estado, cor: string) {
  const emCombate = e.bombardeio && atual(e).cor === cor ? e.bombardeio.avioes : 0
  return AVIOES - jogador(e, cor).base - emCombate
}

export const faltaColocar = (e: Estado) => {
  const soma = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0)
  return e.aColocar.livre + soma(e.aColocar.continentes) + soma(e.aColocar.centros)
}

/** Quantos dos exércitos a colocar podem entrar neste território (EX-1 a EX-3). */
export function cabemEm(e: Estado, id: string) {
  const t = territorios.find((t) => t.id === id)!
  return e.aColocar.livre + (e.aColocar.continentes[t.continente] ?? 0) + (e.aColocar.centros[id] ?? 0)
}

/** Podem sair daqui: 1 sempre fica, e quem já se mexeu não se mexe de novo (DE-1, DE-2). */
export function podemSair(e: Estado, id: string) {
  const c = e.casas[id]
  return Math.max(0, Math.min(c.exercitos - 1, c.exercitos - c.andaram - c.voaram))
}

/** OB-2: destruir a própria cor, ou uma que outro eliminou, vira 24 territórios. */
export function objetivoAtual(e: Estado, cor: string): Objetivo {
  const o = objetivoPorId(jogador(e, cor).objetivo)
  if (o.tipo !== 'destruir') return o
  const alvo = e.jogadores.find((j) => j.cor === o.cor)
  if (!alvo || o.cor === cor || (!alvo.vivo && alvo.eliminadoPor !== cor)) return objetivoPorId(VINTE_E_QUATRO)
  return o
}

/** OB-1 */
export function cumpriu(e: Estado, cor: string): boolean {
  const o = objetivoAtual(e, cor)
  if (o.tipo === 'destruir') return jogador(e, o.cor!).eliminadoPor === cor
  return condicoes(o, dele(e, cor), (id) => e.casas[id].exercitos).every((c) => !c.falta)
}

export type Config = {
  jogadores: { cor: string; humano: boolean }[]
  opcoes?: Partial<Opcoes>
  semente: number
}

/** PR-1 a PR-9. Com sorteio, já entrega a partida pronta para a 1ª volta. */
export function criarPartida({ jogadores, opcoes, semente }: Config, sorteador?: Sorteador): { estado: Estado; eventos: Evento[] } {
  const n = jogadores.length
  if (n < 3 || n > 6) throw new Error('CP-2: são de 3 a 6 jogadores')
  const e: Estado = {
    versao: 1,
    opcoes: { ...PADRAO, ...opcoes },
    jogadores: jogadores.map((j) => ({ ...j, objetivo: '', cartas: [], base: 0, vivo: true })),
    casas: Object.fromEntries(territorios.map((t) => [t.id, { dono: null, exercitos: 0, andaram: 0, voaram: 0 }])),
    monte: [],
    descarte: [],
    etapa: 'preparacao',
    fase: 'ocupar',
    rodada: 1,
    vez: 0,
    primeiro: 0,
    aColocar: { livre: 0, continentes: {}, centros: {} },
    conquistou: false,
    conquista: null,
    heranca: null,
    bombardeio: null,
    escolheramPar: 0,
    vencedor: null,
    sorte: semente | 0,
  }
  const s = sorteador ?? (() => sortear(e))
  const eventos: Evento[] = []

  // PR-1: maior dado distribui. Empate no topo: jogam de novo só os empatados.
  const dados: Record<string, number> = {}
  let disputa = e.jogadores.map((_, i) => i)
  while (disputa.length > 1) {
    const r = disputa.map((i) => ({ i, d: 1 + Math.floor(s() * 6) }))
    r.forEach(({ i, d }) => (dados[e.jogadores[i].cor] = d))
    const maior = Math.max(...r.map((x) => x.d))
    disputa = r.filter((x) => x.d === maior).map((x) => x.i)
  }
  const distribuidor = disputa[0]
  e.vez = (distribuidor + 1) % n

  // PR-2 a PR-4: Centros, um a um, a partir de quem vem depois do distribuidor.
  const comCentro = embaralhar(cartas.filter((c) => c.centro).map((c) => c.centro!), s)
  const porCabeca = Math.floor(comCentro.length / n)
  const ganhou: Record<string, string[]> = Object.fromEntries(jogadores.map((j) => [j.cor, []]))
  for (let i = 0; i < porCabeca * n; i++) {
    const cor = e.jogadores[(e.vez + i) % n].cor
    Object.assign(e.casas[comCentro[i]], { dono: cor, exercitos: 2 })
    ganhou[cor].push(comCentro[i])
  }
  eventos.push({ tipo: 'preparou', distribuidor: e.jogadores[distribuidor].cor, dados, centros: ganhou })

  // PR-6 e PR-7
  e.monte = embaralhar(cartas.map((c) => c.id), s)
  const emJogo = new Set(jogadores.map((j) => j.cor))
  const segredos = embaralhar(objetivos.filter((o) => o.tipo !== 'destruir' || emJogo.has(o.cor!)), s)
  e.jogadores.forEach((j, i) => (j.objetivo = segredos[i].id))

  if (porCabeca * n < comCentro.length) e.fase = 'distribuir'
  else comecarOcupacao(e, s, eventos)
  return { estado: e, eventos }
}

/** PR-5: um a um. Por sorteio, resolve tudo de uma vez. */
export function comecarOcupacao(e: Estado, s: Sorteador, eventos: Evento[]) {
  e.fase = 'ocupar'
  if (e.opcoes.ocupacao !== 'sorteio') return
  const vagos = embaralhar(territorios.filter((t) => !e.casas[t.id].dono).map((t) => t.id), s)
  const ficou: Record<string, string[]> = {}
  for (const id of vagos) {
    const { cor } = atual(e)
    Object.assign(e.casas[id], { dono: cor, exercitos: 1 })
    ;(ficou[cor] ??= []).push(id)
    e.vez = (e.vez + 1) % e.jogadores.length
  }
  for (const [cor, ids] of Object.entries(ficou)) eventos.push({ tipo: 'ocupou', cor, territorios: ids, exercitos: 1 })
  comecarPartida(e, eventos)
}
