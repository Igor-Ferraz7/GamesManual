import { carta } from '../../comum/cartas'
import { territorio, territorios } from '../../comum/tabuleiro'
import { atual, cabemEm, casa, dele, meu, podemSair } from './estado'
import { porQueNao } from './porQueNao'
import type { Acao, Estado } from './tipos'

const todas = territorios.map((t) => t.id)
const de1a = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i + 1)
/** Para quantidades grandes bastam as pontas: 1 e o máximo. */
const pontas = (n: number) => (n > 1 ? [1, n] : de1a(n))

function subconjuntos(ids: string[]): string[][] {
  return ids.reduce<string[][]>((r, id) => [...r, ...r.map((x) => [...x, id])], [[]])
}

/** Tudo que quem está na vez pode fazer agora. Quantidades aparecem só como 1 e o máximo. */
export function acoesPossiveis(e: Estado): Acao[] {
  return candidatas(e).filter((a) => !porQueNao(e, a))
}

function candidatas(e: Estado): Acao[] {
  if (e.fase === 'fim') return []
  if (e.conquista) return de1a(e.conquista.max).map((quantidade) => ({ tipo: 'moverConquista', quantidade }))
  if (e.heranca) {
    const { cartas, quantas } = e.heranca
    return subconjuntos(cartas)
      .filter((c) => c.length === quantas)
      .map((c) => ({ tipo: 'herdar', cartas: c }))
  }
  if (e.bombardeio) return [{ tipo: 'continuarBombardeio' }, { tipo: 'pararBombardeio' }]
  if (e.fase === 'ocupar') return todas.map((id) => ({ tipo: 'ocupar', territorio: id }))
  if (e.fase === 'distribuir') {
    const vagos = todas.filter((id) => !casa(e, id).dono)
    return [
      ...vagos.map((id): Acao => ({ tipo: 'escolherCentro', territorio: id })),
      ...vagos.flatMap((x, i) => vagos.slice(i + 1).map((y): Acao => ({ tipo: 'escolherPar', territorios: [x, y] }))),
    ]
  }

  const r: Acao[] = [{ tipo: 'encerrarFase' }, { tipo: 'pegarCartas' }, { tipo: 'encerrarVez' }]
  const j = atual(e)
  const meus = dele(e, j.cor)
  if (e.fase === 'receber')
    for (const id of meus) for (const quantidade of pontas(cabemEm(e, id))) r.push({ tipo: 'colocar', territorio: id, quantidade })
  if (e.fase === 'atacar') {
    for (const de of meus)
      for (const para of territorio(de).vizinhos)
        if (!meu(e, para)) for (const dados of de1a(Math.min(3, casa(e, de).exercitos - 1))) r.push({ tipo: 'atacar', de, para, dados })
    for (const alvo of todas)
      if (!meu(e, alvo) && casa(e, alvo).exercitos > 1) for (const n of de1a(j.base)) r.push({ tipo: 'bombardear', alvo, avioes: n })
  }
  if (e.fase === 'deslocar')
    for (const de of meus)
      for (const quantidade of pontas(podemSair(e, de))) {
        for (const para of territorio(de).vizinhos) if (meu(e, para)) r.push({ tipo: 'deslocar', de, para, quantidade })
        if (territorio(de).centro)
          for (const para of meus) if (para !== de && territorio(para).centro) r.push({ tipo: 'voar', de, para, quantidade })
      }
  return [...r, ...comCartas(e)]
}

/** Usos da mão inteira (CA-4 a CA-8). */
export function comCartas(e: Estado): Acao[] {
  const mao = atual(e).cartas
  const numeros = subconjuntos(mao.filter((c) => carta(c).tipo === 'numero'))
  const terras = mao.filter((c) => carta(c).tipo !== 'numero')
  const r: Acao[] = mao.map((c) => ({ tipo: 'descartar', carta: c }))
  for (const c of terras)
    for (const t of carta(c).territorios!)
      for (const numericas of numeros)
        r.push({ tipo: meu(e, t) ? 'cartaExercito' : 'cartaAviao', carta: c, territorio: t, numericas })
  terras.forEach((x, i) =>
    terras.slice(i + 1).forEach((y) => {
      const vistos = new Set<string>()
      for (const a of carta(x).territorios!)
        for (const b of carta(y).territorios!)
          for (const [de, para] of [
            [a, b],
            [b, a],
          ]) {
            if (de === para || !meu(e, de) || !meu(e, para) || vistos.has(`${de}>${para}`)) continue
            vistos.add(`${de}>${para}`)
            for (const quantidade of pontas(casa(e, de).exercitos - 1)) r.push({ tipo: 'transportar', cartas: [x, y], de, para, quantidade })
          }
    }),
  )
  return r
}
