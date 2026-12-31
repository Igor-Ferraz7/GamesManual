import { useCallback, useEffect, useRef, useState } from 'react'
import { gravar, ler } from '../../comum/guardar'
import type { Cenario } from '../cenarios/laboratorio'
import { decidir } from '../bots/decidir'
import { aplicar } from '../motor/aplicar'
import { atual, criarPartida, type Config } from '../motor/estado'
import { porQueNao } from '../motor/porQueNao'
import type { Acao, Estado, Evento, Nao } from '../motor/tipos'
import { contar, type Linha } from '../professor/diario'
import { mecanicasEm } from '../professor/licoes'

export type Partida = {
  estado: Estado
  diario: Linha[]
  /** Mecânicas que acabaram de aparecer pela primeira vez, esperando o cartão do professor. */
  aulas?: string[]
  /** Situação do laboratório: não é guardada e pode desfazer tudo. */
  cenario?: string
  /** Só no laboratório: tudo que aconteceu, para saber se a tarefa foi feita. */
  eventos?: Evento[]
}
const LINHAS = 400

export type Ritmo = 'normal' | 'rapido'
/** Jogada nova dá tempo de ler. A repetida, no mesmo alvo, passa mais depressa. */
const ESPERA: Record<Ritmo, { nova: number; repetida: number }> = {
  normal: { nova: 950, repetida: 420 },
  rapido: { nova: 220, repetida: 110 },
}
const lugar = (a: Acao | null) => a && [a.tipo, 'de' in a && a.de, 'para' in a && a.para].join()

export const eu = (e: Estado) => e.jogadores.find((j) => j.humano)!.cor
export const minhaVez = (e: Estado) => atual(e).humano

export function mecanicasVistas(): string[] {
  try {
    const v = JSON.parse(ler('vistas') ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

/** Soma ao diário e separa o que apareceu pela primeira vez neste aparelho. */
function seguir(antes: Partida, estado: Estado, eventos: Evento[]): Partida {
  const cor = eu(estado)
  const vistas = mecanicasVistas()
  const novas = mecanicasEm(eventos, cor, estado).filter((id) => !vistas.includes(id) && !antes.aulas?.includes(id))
  if (novas.length) gravar('vistas', JSON.stringify([...vistas, ...novas]))
  return {
    ...antes,
    estado,
    diario: [...antes.diario, ...eventos.flatMap((x) => contar(x, cor) ?? [])].slice(-LINHAS),
    aulas: [...(antes.aulas ?? []), ...novas],
    eventos: antes.cenario ? [...(antes.eventos ?? []), ...eventos] : undefined,
  }
}

export function novaPartida(c: Config): Partida {
  const { estado, eventos } = criarPartida(c)
  return seguir({ estado, diario: [] }, estado, eventos)
}

export function novoCenario(c: Cenario): Partida {
  const { estado, eventos } = c.montar()
  return { ...seguir({ estado, diario: [], cenario: c.id }, estado, eventos), aulas: [] }
}

/** A última partida, se for desta versão. Dado estranho no aparelho não pode travar o jogo. */
export function partidaSalva(): Partida | null {
  try {
    const p = JSON.parse(ler('partida') ?? 'null')
    return p?.estado?.versao === 1 && Array.isArray(p.diario) ? p : null
  } catch {
    return null
  }
}

function guardar(p: Partida) {
  if (!p.cenario) gravar('partida', p.estado.fase === 'fim' ? '' : JSON.stringify(p))
}

/** A partida em andamento: aplica ações, guarda no aparelho e joga pelos bots. */
export function usePartida(inicial: Partida, ritmo: Ritmo) {
  const [p, setP] = useState(inicial)
  const viva = useRef(inicial)
  /** A última ação de bot, para mostrar no mapa. */
  const [jogada, setJogada] = useState<Acao | null>(null)
  /** Na partida, só desfaz exércitos colocados, antes de qualquer dado. No laboratório, desfaz tudo. */
  const passado = useRef<Partida[]>([])

  /** Quantas ações o bot já fez nesta vez, e a última. */
  const doBot = useRef({ feitas: 0, ultima: null as Acao | null })

  const trocar = (nova: Partida) => {
    viva.current = nova
    setP(nova)
    guardar(nova)
  }

  // Já começa guardada: recarregar antes da primeira jogada não perde a partida.
  useEffect(() => guardar(viva.current), [])

  /** `junto`: faz parte da jogada anterior, e o Desfazer volta as duas. */
  const fazer = useCallback((a: Acao, junto = false): Evento[] | Nao => {
    const antes = viva.current
    const erro = porQueNao(antes.estado, a)
    if (erro) return erro
    const { estado, eventos } = aplicar(antes.estado, a)
    if (antes.cenario) {
      if (minhaVez(antes.estado) && !junto) passado.current.push(antes)
    } else passado.current = a.tipo === 'colocar' && estado.fase === 'receber' ? [...passado.current, antes] : []
    setJogada(minhaVez(antes.estado) ? null : a)
    trocar(seguir(antes, estado, eventos))
    return eventos
  }, [])

  const desfazer = useCallback(() => {
    const antes = passado.current.pop()
    if (!antes) return
    doBot.current = { feitas: 0, ultima: null }
    setJogada(null)
    trocar({ ...antes, aulas: [] })
  }, [])

  const recomecar = useCallback(() => {
    passado.current = []
    doBot.current = { feitas: 0, ultima: null }
    setJogada(null)
    trocar(inicial)
  }, [inicial])

  const fecharAulas = useCallback(() => trocar({ ...viva.current, aulas: [] }), [])

  /** Joga tudo dos bots de uma vez. O diário fica completo. */
  const pular = useCallback(() => {
    const antes = viva.current
    let { estado } = antes
    const eventos: Evento[] = []
    let { feitas } = doBot.current
    for (let i = 0; i < 50000 && estado.fase !== 'fim' && !minhaVez(estado); i++) {
      const r = aplicar(estado, decidir(estado, feitas))
      feitas = r.estado.vez === estado.vez ? feitas + 1 : 0
      estado = r.estado
      eventos.push(...r.eventos)
    }
    doBot.current = { feitas: 0, ultima: null }
    setJogada(null)
    trocar(seguir(antes, estado, eventos))
  }, [])

  useEffect(() => {
    const e = p.estado
    if (e.fase === 'fim' || minhaVez(e)) return
    const { feitas, ultima } = doBot.current
    const a = decidir(e, feitas)
    const t = setTimeout(
      () => {
        if (viva.current !== p) return
        fazer(a)
        doBot.current = viva.current.estado.vez === e.vez ? { feitas: feitas + 1, ultima: a } : { feitas: 0, ultima: null }
      },
      ESPERA[ritmo][lugar(a) === lugar(ultima) ? 'repetida' : 'nova'],
    )
    return () => clearTimeout(t)
  }, [p, ritmo])

  return { ...p, jogada, fazer, desfazer, recomecar, fecharAulas, pular, podeDesfazer: passado.current.length > 0 }
}
