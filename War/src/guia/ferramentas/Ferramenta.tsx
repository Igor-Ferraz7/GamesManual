import type { ComponentType } from 'react'
import { Botao } from '../Controles'
import { Cartas } from './Cartas'
import { Chances } from './Chances'
import { DadosDeAr, DadosDeTerra } from './Dados'
import { Exercitos } from './Exercitos'
import { Fronteiras } from './Fronteiras'
import { FERRAMENTAS, type IdFerramenta } from './lista'
import { Objetivos } from './Objetivos'
import { Tabuleiro } from './Tabuleiro'
import './ferramentas.css'

const COMPONENTES: Record<IdFerramenta, ComponentType<{ detalhe?: string }>> = {
  fronteiras: Fronteiras,
  tabuleiro: Tabuleiro,
  exercitos: Exercitos,
  terra: DadosDeTerra,
  ar: DadosDeAr,
  cartas: Cartas,
  objetivos: Objetivos,
  chances: Chances,
}

type Props = { id: IdFerramenta; detalhe?: string; fechar: () => void; esconder?: () => void }

/** Camada por cima do slide. Quem não tocar em "Experimentar" nunca a vê. */
export default function Ferramenta({ id, detalhe, fechar, esconder }: Props) {
  const Conteudo = COMPONENTES[id]
  return (
    <div className="ferramenta" role="dialog" aria-modal="true" aria-label={FERRAMENTAS.find((f) => f.id === id)!.nome}>
      <Conteudo detalhe={detalhe} />
      <div className="topo">
        <Botao icone="voltar" nome="Voltar ao slide" rotulo aoTocar={fechar} />
        {esconder && <Botao icone="olho" nome="Esconder rápido" aoTocar={esconder} />}
      </div>
    </div>
  )
}
