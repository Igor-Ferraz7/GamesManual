import objetivosJson from '../../war2-base/dados/objetivos.json'
import { receber } from './regras'
import { lista, nome } from './tabuleiro'

export type Objetivo = {
  id: string
  texto: string
  tipo: string
  cor?: string
  substituto?: string
  inteiros?: string[]
  maiorias?: string[]
  totalDeInteiros?: number
  totalDeMaiorias?: number
  exercitosEm?: Record<string, number>
  territorios?: number
  centros?: number
  minimoPorCentro?: number
}

export const objetivos = objetivosJson as unknown as Objetivo[]

/** Uma condição do objetivo. `falta` conta territórios; `depende` é o que o mapa não mostra. */
export type Condicao = { texto: string; falta: number; depende?: string }

const n = (q: number, um: string, muitos: string) => `${q} ${q === 1 ? um : muitos}`

/**
 * O que falta para o objetivo (OB-1), com os territórios marcados.
 * Com `exercitos` (no jogo), confere também as pilhas.
 */
export function condicoes(o: Objetivo, ids: Iterable<string>, exercitos?: (id: string) => number): Condicao[] {
  const seus = new Set(ids)
  const { bonus, centros } = receber(seus)
  const cont = (id: string) => bonus.find((b) => b.id === id)!
  const r: Condicao[] = []

  for (const id of o.inteiros ?? []) {
    const c = cont(id)
    r.push({ texto: `${c.nome} inteira: ${c.tem} de ${c.total}`, falta: c.total - c.tem })
  }
  const minimo = (id: string) => {
    const c = cont(id)
    return c.tipo ? c.tem : c.tem + c.falta
  }
  for (const id of o.maiorias ?? []) {
    const c = cont(id)
    r.push({ texto: `Maioria da ${c.nome}: ${c.tem} de ${minimo(id)}`, falta: c.tipo ? 0 : c.falta })
  }
  if (o.totalDeInteiros) {
    // Os continentes que não estão na carta, do mais perto de fechar ao mais longe.
    const livres = bonus
      .filter((b) => !o.inteiros?.includes(b.id))
      .sort((a, b) => a.total - a.tem - (b.total - b.tem))
      .slice(0, o.totalDeInteiros - (o.inteiros?.length ?? 0))
    for (const c of livres)
      r.push({ texto: `Mais 1 continente. O mais perto é ${c.nome}: ${c.tem} de ${c.total}`, falta: c.total - c.tem })
  }
  if (o.totalDeMaiorias) {
    const perto = [...bonus]
      .sort((a, b) => (a.tipo ? 0 : a.falta) - (b.tipo ? 0 : b.falta))
      .slice(0, o.totalDeMaiorias)
    for (const c of perto)
      r.push({ texto: `Maioria: ${c.nome}, ${c.tem} de ${minimo(c.id)}`, falta: c.tipo ? 0 : c.falta })
  }
  for (const [id, q] of Object.entries(o.exercitosEm ?? {})) {
    if (exercitos) {
      const tem = seus.has(id) ? exercitos(id) : 0
      r.push({ texto: `${nome(id)}: ${tem} de ${q} exércitos`, falta: Math.max(0, q - tem) })
      continue
    }
    r.push({
      texto: seus.has(id) ? `${nome(id)} é seu` : `Conquiste ${nome(id)}`,
      falta: seus.has(id) ? 0 : 1,
      depende: `Tenha ${q} exércitos em ${nome(id)}`,
    })
  }
  if (o.territorios)
    r.push({ texto: `Territórios: ${seus.size} de ${o.territorios}`, falta: Math.max(0, o.territorios - seus.size) })
  if (o.centros && o.minimoPorCentro && exercitos) {
    const tem = centros.filter((id) => exercitos(id) >= o.minimoPorCentro!).length
    r.push({ texto: `Centros com ${o.minimoPorCentro} ou mais: ${tem} de ${o.centros}`, falta: Math.max(0, o.centros - tem) })
  } else if (o.centros)
    r.push({
      texto: `Centros: ${centros.length} de ${o.centros}`,
      falta: Math.max(0, o.centros - centros.length),
      depende: o.minimoPorCentro ? `Tenha ${o.minimoPorCentro} ou mais exércitos em cada um` : undefined,
    })
  return r
}

export function resumo(cs: Condicao[]): string {
  const falta = cs.reduce((s, c) => s + c.falta, 0)
  if (falta) return `Faltam ${n(falta, 'território', 'territórios')}`.replace('Faltam 1 ', 'Falta 1 ')
  const depende = cs.flatMap((c) => c.depende ?? [])
  return depende.length ? 'Territórios completos. Confira os exércitos' : 'Objetivo cumprido!'
}

export const nomes = (ids: string[]) => lista(ids.map(nome))
