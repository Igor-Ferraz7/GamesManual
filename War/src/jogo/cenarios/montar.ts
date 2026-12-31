import { cartas } from '../../comum/cartas'
import { territorios } from '../../comum/tabuleiro'
import { criarPartida } from '../motor/estado'
import type { Estado, Opcoes } from '../motor/tipos'

export type Situacao = {
  /** O primeiro é quem está na vez. */
  cores: string[]
  /** Território: [cor, exércitos]. O resto do mapa vai para a última cor, com 1, ou é repartido entre estas. */
  casas?: Record<string, [string, number]>
  repartir?: string[]
  maos?: Record<string, string[]>
  bases?: Record<string, number>
  objetivos?: Record<string, string>
  opcoes?: Partial<Opcoes>
  semente?: number
  mudar?: Partial<Estado>
}

/** Uma situação pronta, na fase de atacar da 2ª rodada, para testes e para o laboratório. */
export function montar({ cores, casas = {}, repartir, maos = {}, bases = {}, objetivos = {}, opcoes, semente = 1, mudar }: Situacao): Estado {
  const { estado: e } = criarPartida({ jogadores: cores.map((cor, i) => ({ cor, humano: i === 0 })), opcoes, semente })
  let i = 0
  for (const t of territorios) {
    const [dono, exercitos] = casas[t.id] ?? [repartir ? repartir[i++ % repartir.length] : cores.at(-1)!, 1]
    e.casas[t.id] = { dono, exercitos, andaram: 0, voaram: 0 }
  }
  const usadas = new Set(Object.values(maos).flat())
  for (const j of e.jogadores) {
    j.cartas = maos[j.cor] ?? []
    j.base = bases[j.cor] ?? 0
    j.objetivo = objetivos[j.cor] ?? 'o13'
  }
  e.monte = cartas.map((c) => c.id).filter((c) => !usadas.has(c))
  return {
    ...e,
    vez: 0,
    primeiro: 0,
    etapa: 'normal',
    fase: 'atacar',
    rodada: 2,
    aColocar: { livre: 0, continentes: {}, centros: {} },
    ...mudar,
  }
}
