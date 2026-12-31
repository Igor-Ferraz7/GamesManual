// O que as casas do documento querem dizer. Vale para qualquer jogo.
import { escrever, ler, pontos, somar, type Doc, type Valor } from '../aovivo/documento'

export type Equipe = { id: string; nome: string; cor: string; ordem: number }
export type Turno = { eq: string; fim: number; ap: string }
export const CORES = ['#2f7bff', '#ff4d6d', '#12b886', '#ffb703', '#9b5de5', '#ff7b2e', '#00b4d8', '#8d99ae']
export const MAXIMO = 8

export function equipes(d: Doc): Equipe[] {
  const r: Equipe[] = []
  for (const k in d)
    if (k.startsWith('eq/') && d[k][0]) {
      const v = d[k][0] as { nome: string; cor: string; ordem: number }
      r.push({ id: k.slice(3), nome: String(v.nome), cor: String(v.cor), ordem: Number(v.ordem) || 0 })
    }
  return r.sort((a, b) => a.ordem - b.ordem || (a.id < b.id ? -1 : 1))
}

export type Configuracao = { modo: string; nomes: string[]; cartas?: number; relampago?: number; menosVence?: boolean }

export function criar(c: Configuracao, aparelho: string): Doc {
  const m: Record<string, Valor> = { modo: c.modo, partida: 1, 'rodada/1': 0, cartas: c.cartas ?? 0, relampago: c.relampago ?? 0, menosVence: !!c.menosVence }
  c.nomes.forEach((nome, i) => (m[`eq/${i}`] = { nome, cor: CORES[i % CORES.length], ordem: i }))
  return escrever({}, m, aparelho)
}

export const partidaDe = (d: Doc) => ler(d, 'partida', 1)
export const rodadaDe = (d: Doc) => ler(d, `rodada/${partidaDe(d)}`, 0)

/** Rodadas com algum ponto, ou já abertas. */
export function quantasRodadas(d: Doc, partida: number) {
  let n = ler(d, `rodada/${partida}`, 0) + 1
  for (const k in d) {
    const [p, qual, r] = k.split('/')
    if (p === 'p' && +qual === partida) n = Math.max(n, +r + 1)
  }
  return n
}
export function total(d: Doc, partida: number, equipe: string) {
  let s = 0
  for (let r = 0; r < quantasRodadas(d, partida); r++) s += pontos(d, partida, r, equipe)
  return s
}

/** Quem está na frente. Empate devolve todos; ninguém pontuou, ninguém lidera. */
export function lideres(d: Doc, partida: number): string[] {
  const t = equipes(d).map((e) => ({ id: e.id, t: total(d, partida, e.id) }))
  if (!t.some((x) => x.t)) return []
  const melhor = ler(d, 'menosVence', false) ? Math.min(...t.map((x) => x.t)) : Math.max(...t.map((x) => x.t))
  return t.filter((x) => x.t === melhor).map((x) => x.id)
}

/** Partidas anteriores vencidas. Empate não conta para ninguém. */
export function vitorias(d: Doc, equipe: string) {
  let n = 0
  for (let p = 1; p < partidaDe(d); p++) {
    const l = lideres(d, p)
    if (l.length === 1 && l[0] === equipe) n++
  }
  return n
}

export const somaDaRodada = (d: Doc, rodada: number) => equipes(d).reduce((s, e) => s + pontos(d, partidaDe(d), rodada, e.id), 0)
export const marcar = (d: Doc, equipe: string, quanto: number, aparelho: string) => somar(d, partidaDe(d), rodadaDe(d), equipe, quanto, aparelho)
export const depoisDe = (d: Doc, equipe: string) => {
  const es = equipes(d)
  return es[(es.findIndex((e) => e.id === equipe) + 1) % es.length]?.id
}
