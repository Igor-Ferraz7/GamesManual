import { atual } from '../motor/estado'
import type { Estado } from '../motor/tipos'

export const VIRADA = '?'

/** A mesa pelos olhos de quem está na vez: mãos, objetivos e montes dos outros ficam virados para baixo. */
export function oQueVe(e: Estado): Estado {
  const eu = atual(e)
  return {
    ...e,
    jogadores: e.jogadores.map((j) => (j === eu ? j : { ...j, objetivo: VIRADA, cartas: j.cartas.map(() => VIRADA) })),
    monte: e.monte.map(() => VIRADA),
    // O próximo sorteio também é segredo.
    sorte: 0,
  }
}
