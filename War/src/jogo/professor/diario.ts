import { avioes, de, em, exercitos, o, para, plural } from '../../comum/artigos'
import { carta } from '../../comum/cartas'
import { continente, lista, nome } from '../../comum/tabuleiro'
import { nomeDaCor } from '../motor/estado'
import type { Evento } from '../motor/tipos'

export type Linha = { cor: string | null; codigo: string; texto: string; destaque?: boolean }

/** "Você ataca" ou "Verde ataca". */
const quem = (cor: string, eu: string) => (cor === eu ? 'Você' : nomeDaCor(cor))
const maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1)

export const nomeDaCarta = (id: string) => {
  const c = carta(id)
  if (c.tipo === 'numero') return `+${c.valor}`
  return c.continente ? continente(c.continente).nome : lista(c.territorios!.map(nome), 'ou')
}

/** "7 territórios ÷ 2 = 3. Centros: +2. Maioria na América do Sul: +2. Total: 7." */
export function contaAberta(e: Extract<Evento, { tipo: 'recebeu' }>) {
  const partes = [
    e.territorios < 6 ? `${plural(e.territorios, 'território', 'territórios')}: mínimo de 3` : `${e.territorios} territórios ÷ 2 = ${e.porTerritorios}`,
  ]
  for (const b of e.bonus) partes.push(`${b.tipo === 'inteiro' ? 'Inteiro' : 'Maioria'}, ${b.nome}: +${b.exercitos}`)
  if (e.centros.length) partes.push(`Centros: +${e.centros.length}`)
  return `${partes.join('. ')}. Total: ${e.total}.`
}

/** Uma linha do diário, com o código da regra. O que é segredo de outro jogador não aparece. */
export function contar(e: Evento, eu: string): Linha | null {
  const cor = 'cor' in e ? e.cor : null
  const q = cor ? quem(cor, eu) : ''
  const voce = cor === eu
  const linha = (codigo: string, texto: string, destaque = false): Linha => ({ cor, codigo, texto, destaque })
  switch (e.tipo) {
    case 'preparou':
      return linha('PR-1', `${quem(e.distribuidor, eu)} tirou o maior número e distribuiu as cartas dos Centros.`)
    case 'ocupou':
      return linha(
        e.exercitos === 2 ? 'PR-4' : 'PR-5',
        `${q} ficou com ${e.territorios.length > 3 ? `${e.territorios.length} territórios no sorteio` : lista(e.territorios.map(nome))}.`,
      )
    case 'vez':
      return linha(
        e.etapa === 'volta1' ? 'R1-1' : e.etapa === 'volta2' ? 'R1-2' : 'R1-3',
        `${voce ? 'Sua vez' : `Vez do ${q}`}. ${e.etapa === 'volta1' ? '1ª volta: só colocar exércitos' : e.etapa === 'volta2' ? '2ª volta: atacar, sem receber' : `Rodada ${e.rodada}`}.`,
        true,
      )
    case 'recebeu':
      return linha('EX-1', contaAberta(e))
    case 'avioes':
      return linha('AV-1', e.quantos ? `${q} recebeu ${avioes(e.quantos)}. Base: ${e.base}.` : `${q} já tem os 10 aviões na base.`)
    case 'colocou':
      return linha('EX-1', `${q} colocou ${exercitos(e.quantidade)} ${em(e.territorio)}.`)
    case 'fase':
      return null
    case 'atacou': {
      const { dados: d } = e
      return linha(
        'TE-4',
        `${q} atacou ${o(e.para)}, saindo ${de(e.de)}: ${d.ataque.join(', ')} contra ${d.defesa.join(', ')}. Ataque −${d.ataquePerde}, defesa −${d.defesaPerde}.`,
      )
    }
    case 'conquistou':
      return linha('TE-6', `${q} conquistou ${o(e.para)}, que era ${e.contra === eu ? 'seu' : `do ${nomeDaCor(e.contra)}`}.`, true)
    case 'entraram':
      return e.quantidade > 1 ? linha('TE-6', `Entraram ${exercitos(e.quantidade)} ${em(e.para)}.`) : null
    case 'bombardeou': {
      const tiro = e.abatidos ? `${plural(e.abatidos, 'avião abatido', 'aviões abatidos')}` : 'nenhum avião abatido'
      const bomba = e.bombas === null ? 'não sobrou avião para bombardear' : e.destruidos ? `${exercitos(e.destruidos)} a menos` : 'as bombas erraram'
      return linha('AR-3', `${q} bombardeou ${o(e.alvo)}: ${tiro}, ${bomba}.`)
    }
    case 'bombardeioAcabou':
      return e.sobraram ? linha('AR-9', `${maiuscula(avioes(e.sobraram))} de volta para a ${e.para}.`) : linha('AR-8', 'Caíram todos os aviões.')
    case 'deslocou':
      return linha('DE-1', `${q} andou com ${exercitos(e.quantidade)}: ${nome(e.de)} → ${nome(e.para)}.`)
    case 'voou':
      return linha('DE-3', `${q} voou com ${exercitos(e.quantidade)}: ${nome(e.de)} → ${nome(e.para)}.`)
    case 'transportou':
      return linha('CA-6', `${q} usou 2 cartas e levou ${exercitos(e.quantidade)} ${de(e.de)} ${para(e.para)}.`)
    case 'usouCarta': {
      const conta = e.numericas.length ? ` (1 + ${e.numericas.map((c) => carta(c).valor).join(' + ')})` : ''
      return e.como === 'exercito'
        ? linha('CA-4', `${q} usou carta: ${exercitos(e.total)}${conta} ${em(e.territorio)}.`)
        : linha('CA-5', `${q} usou carta: ${avioes(e.total)}${conta} contra ${o(e.territorio)}.`)
    }
    case 'descartou':
      return linha('CA-8', `${q} descartou uma carta: ${nomeDaCarta(e.carta)}.`)
    case 'embaralhou':
      return linha('CA-9', 'O descarte foi embaralhado de volta no monte.')
    case 'pegouCartas':
      return linha('CA-1', voce && e.quantas ? `Você pegou ${e.cartas.map(nomeDaCarta).join('; ')}.` : `${q} pegou ${plural(e.quantas, 'carta', 'cartas')}.`)
    case 'esqueceuCartas':
      return linha('CA-10', `${q} conquistou, mas encerrou sem pegar as cartas. Perdeu.`, true)
    case 'eliminou':
      return linha('EL-1', `${q} eliminou ${e.quem === eu ? 'você' : `o ${nomeDaCor(e.quem)}`}${e.cartas ? ` e ficou com as cartas dele (${e.cartas})` : ''}.`, true)
    case 'objetivoMudou':
      if (!voce) return null
      return e.motivo === 'eliminada'
        ? linha('OB-2', 'Outro jogador eliminou a cor do seu objetivo. Agora ele é: 24 territórios.', true)
        : linha('OB-4', 'Você ficou com 1 território. Seu objetivo agora é: 3 Centros.', true)
    case 'venceu':
      return linha('OB-3', `${q} venceu!`, true)
  }
}

