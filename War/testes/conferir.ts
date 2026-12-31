import { cartas } from '../src/comum/cartas'
import { territorios } from '../src/comum/tabuleiro'
import { caixa } from '../src/jogo/motor/estado'
import type { Estado } from '../src/jogo/motor/tipos'

export const COR = ['azul', 'vermelho', 'branco', 'preto', 'verde', 'amarelo']
const TODAS = cartas.map((c) => c.id).sort().join()

/** Vale depois de qualquer ação. */
export function conferir(e: Estado) {
  for (const t of territorios) {
    const c = e.casas[t.id]
    if (e.etapa === 'preparacao') continue
    if (!c.dono || !(c.exercitos >= 1) || !Number.isInteger(c.exercitos)) throw new Error(`${t.id}: ${JSON.stringify(c)}`)
    if (!e.jogadores.find((j) => j.cor === c.dono)!.vivo) throw new Error(`${t.id} é de quem já saiu`)
    if (c.andaram < 0 || c.voaram < 0) throw new Error(`${t.id}: movimento negativo`)
  }
  const existem = [...e.monte, ...e.descarte, ...e.jogadores.flatMap((j) => j.cartas), ...(e.heranca?.cartas ?? [])]
  if (existem.sort().join() !== TODAS) throw new Error(`cartas: ${existem.length}`)
  e.jogadores.forEach((j, i) => {
    if (j.cartas.length > 5) throw new Error('mais de 5 na mão')
    const emCombate = i === e.vez ? (e.bombardeio?.avioes ?? 0) : 0
    if (j.base < 0 || caixa(e, j.cor) < 0 || j.base + caixa(e, j.cor) + emCombate !== 10) throw new Error('aviões não somam 10')
  })
  if (e.fase !== 'fim' && !e.jogadores[e.vez].vivo) throw new Error('vez de quem já saiu')
}
