import { useCallback, useEffect, useRef, useState } from 'react'
import { gravar, ler } from '../../comum/guardar'
import { passar } from '../bots/passar'
import { aplicar } from '../motor/aplicar'
import { atual, criarPartida, type Config } from '../motor/estado'
import { porQueNao } from '../motor/porQueNao'
import type { Acao, Estado, Evento, Nao } from '../motor/tipos'
import { contar, type Linha } from '../professor/diario'

export type Partida = { estado: Estado; diario: Linha[] }
const LINHAS = 400

export type Ritmo = 'normal' | 'rapido'
const ESPERA: Record<Ritmo, number> = { normal: 700, rapido: 150 }

export const eu = (e: Estado) => e.jogadores.find((j) => j.humano)!.cor
export const minhaVez = (e: Estado) => atual(e).humano

const somar = (diario: Linha[], eventos: Evento[], cor: string) =>
  [...diario, ...eventos.flatMap((x) => contar(x, cor) ?? [])].slice(-LINHAS)

export function novaPartida(c: Config): Partida {
  const { estado, eventos } = criarPartida(c)
  return { estado, diario: somar([], eventos, eu(estado)) }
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

/** A partida em andamento: aplica ações, guarda no aparelho e joga pelos bots. */
export function usePartida(inicial: Partida, ritmo: Ritmo) {
  const [p, setP] = useState(inicial)
  const viva = useRef(inicial)
  /** Só para desfazer ao colocar exércitos, antes de qualquer dado. */
  const passado = useRef<Partida[]>([])

  const trocar = (nova: Partida) => {
    viva.current = nova
    setP(nova)
    gravar('partida', nova.estado.fase === 'fim' ? '' : JSON.stringify(nova))
  }

  // Já começa guardada: recarregar antes da primeira jogada não perde a partida.
  useEffect(() => gravar('partida', JSON.stringify(viva.current)), [])

  const fazer = useCallback((a: Acao): Evento[] | Nao => {
    const antes = viva.current
    const erro = porQueNao(antes.estado, a)
    if (erro) return erro
    const { estado, eventos } = aplicar(antes.estado, a)
    passado.current = a.tipo === 'colocar' && estado.fase === 'receber' ? [...passado.current, antes] : []
    trocar({ estado, diario: somar(antes.diario, eventos, eu(estado)) })
    return eventos
  }, [])

  const desfazer = useCallback(() => {
    const antes = passado.current.pop()
    if (antes) trocar(antes)
  }, [])

  /** Joga tudo dos bots de uma vez. O diário fica completo. */
  const pular = useCallback(() => {
    let { estado, diario } = viva.current
    const cor = eu(estado)
    for (let i = 0; i < 5000 && estado.fase !== 'fim' && !minhaVez(estado); i++) {
      const r = aplicar(estado, passar(estado))
      estado = r.estado
      diario = somar(diario, r.eventos, cor)
    }
    trocar({ estado, diario })
  }, [])

  useEffect(() => {
    const e = p.estado
    if (e.fase === 'fim' || minhaVez(e)) return
    const t = setTimeout(() => {
      if (viva.current === p) fazer(passar(e))
    }, ESPERA[ritmo])
    return () => clearTimeout(t)
  }, [p, ritmo])

  return { ...p, fazer, desfazer, pular, podeDesfazer: passado.current.length > 0 }
}
