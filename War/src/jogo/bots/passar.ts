import { acoesPossiveis } from '../motor/acoes'
import type { Acao, Estado } from '../motor/tipos'

/** Fase B: o bot só coloca o que recebeu, em qualquer lugar permitido, e passa a vez. */
export function passar(e: Estado): Acao {
  const todas = acoesPossiveis(e)
  const uma = (tipo: Acao['tipo']) => {
    const ps = todas.filter((a) => a.tipo === tipo)
    return ps[Math.floor(Math.random() * ps.length)]
  }
  return uma('escolherCentro') ?? uma('escolherPar') ?? uma('ocupar') ?? uma('colocar') ?? uma('herdar') ?? uma('encerrarVez') ?? uma('encerrarFase')
}
