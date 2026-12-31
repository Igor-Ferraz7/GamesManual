import { useState } from 'react'
import { Contador } from '../../comum/pecas'
import { cores } from '../../comum/tabuleiro'
import type { Config } from '../motor/estado'
import { PADRAO, type Opcoes } from '../motor/tipos'
import { NOME_DA_FORMA, Simbolo } from './Peca'

type Escolha = { [K in keyof Opcoes]: { id: K; nome: string; explica: string; opcoes: [Opcoes[K], string][] } }[keyof Opcoes]
const simNao: [boolean, string][] = [
  [true, 'Sim'],
  [false, 'Não'],
]

// O primeiro valor de cada lista é o padrão de REGRAS.md.
const ESCOLHAS: Escolha[] = [
  { id: 'ocupacao', nome: 'Territórios sem Centro', explica: 'No manual, cada um escolhe o seu, um por vez. O sorteio começa mais rápido.', opcoes: [['sorteio', 'Sorteio'], ['escolha', 'Cada um escolhe']] },
  { id: 'dadoAntiaereo', nome: 'Dado antiaéreo', explica: 'São 3 faces lisas. Nenhuma fonte mostra as outras 3: confira no seu dado.', opcoes: [[PADRAO.dadoAntiaereo, '1, 1, 2 aviões'], [[0, 0, 0, 1, 2, 2], '1, 2, 2 aviões'], [[0, 0, 0, 1, 1, 1], '1, 1, 1 avião']] },
  { id: 'podePararBombardeio', nome: 'Parar o bombardeio no meio', explica: 'O manual atual deixa. No antigo, vai até cair tudo ou restar 1.', opcoes: simNao as never },
  { id: 'avioesVoltamPara', nome: 'Aviões que sobram', explica: 'No manual atual vão para a base e podem voar de novo. No antigo, para a caixa.', opcoes: [['base', 'Vão para a base'], ['caixa', 'Vão para a caixa']] },
  { id: 'conquistadorPodeDeslocar', nome: 'Quem conquistou pode andar depois', explica: 'O manual não proíbe.', opcoes: simNao as never },
  { id: 'transportePorCartaContaComoMovimento', nome: 'Transporte por carta conta como movimento', explica: 'Se contar, quem foi transportado não anda mais nesta vez.', opcoes: [[false, 'Não'], [true, 'Sim']] },
  { id: 'esqueceuPerdeu', nome: 'Esqueceu as cartas, perdeu', explica: 'Regra da casa: encerrou a vez sem pegar as cartas, fica sem.', opcoes: simNao as never },
  { id: 'vitoria', nome: 'Quando se vence', explica: 'O manual não diz se é só na própria vez.', opcoes: [['na-propria-vez', 'Na própria vez'], ['a-qualquer-momento', 'A qualquer momento']] },
  { id: 'umTerritorioMudaObjetivo', nome: 'Com 1 território, objetivo vira 3 Centros', explica: 'Só no manual antigo.', opcoes: [[false, 'Não'], [true, 'Sim']] },
  { id: 'excessoNaEliminacao', nome: 'Cartas de quem você elimina', explica: 'Se passar de 5 na mão, sorteia quais ficam ou você escolhe.', opcoes: [['sorteio', 'Sorteio'], ['escolha', 'Eu escolho']] },
  { id: 'partidaCurta', nome: 'Partida curta', explica: 'Não é do manual. Acaba na rodada 8: vence quem tiver mais territórios, com Centros como desempate.', opcoes: [[false, 'Não'], [true, 'Sim']] },
]

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

type Props = { comecar: (c: Config) => void; continuar?: () => void; rodada?: number }

export function Configurar({ comecar, continuar, rodada }: Props) {
  const [quantos, setQuantos] = useState(4)
  const [cor, setCor] = useState('azul')
  const [semente, setSemente] = useState('')
  const [opcoes, setOpcoes] = useState(PADRAO)
  const mudadas = ESCOLHAS.filter((x) => !igual(opcoes[x.id], PADRAO[x.id])).length

  const jogar = () => {
    const bots = cores.map((c) => c.id).filter((c) => c !== cor)
    // Você entra em qualquer lugar da mesa.
    const mesa = bots.slice(0, quantos - 1).map((c) => ({ cor: c, humano: false }))
    mesa.splice(Math.floor(Math.random() * quantos), 0, { cor, humano: true })
    comecar({ jogadores: mesa, opcoes, semente: semente ? Number(semente) : Math.floor(Math.random() * 1e6) })
  }

  return (
    <main className="configurar">
      <header>
        <a href={import.meta.env.BASE_URL}>‹ Início</a>
        <h1>Partida de teste</h1>
      </header>
      {continuar && (
        <button className="continuar" onClick={continuar}>
          Continuar a partida
          <small>{rodada === 1 ? '1ª rodada' : `Rodada ${rodada}`}</small>
        </button>
      )}
      <section>
        <h2>Sua cor</h2>
        <div className="escolher-cor">
          {cores.map((c) => (
            <button key={c.id} aria-pressed={c.id === cor} onClick={() => setCor(c.id)} title={NOME_DA_FORMA[c.id]}>
              <Simbolo cor={c.id} tamanho={34} />
              {c.nome}
            </button>
          ))}
        </div>
      </section>
      <section className="mesa-de">
        <Contador nome="Jogadores, com você" valor={quantos} min={3} max={6} mudar={setQuantos} cor="#1D5B7D" />
        <button className="comecar" onClick={jogar}>
          {continuar ? 'Começar outra' : 'Começar'}
        </button>
      </section>
      <details>
        <summary>Regras que mudam conforme a edição{mudadas > 0 && ` (${mudadas} fora do padrão)`}</summary>
        <ul>
          {ESCOLHAS.map((x) => (
            <li key={x.id}>
              <label>
                <b>{x.nome}</b>
                <small>{x.explica}</small>
                <select
                  value={x.opcoes.findIndex(([v]) => igual(v, opcoes[x.id]))}
                  onChange={(ev) => setOpcoes({ ...opcoes, [x.id]: x.opcoes[+ev.target.value][0] })}
                >
                  {x.opcoes.map(([, nome], i) => (
                    <option key={nome} value={i}>
                      {nome}
                    </option>
                  ))}
                </select>
              </label>
            </li>
          ))}
          <li>
            <label>
              <b>Semente</b>
              <small>O mesmo número repete os mesmos sorteios. Vazio: ao acaso.</small>
              <input inputMode="numeric" value={semente} maxLength={9} onChange={(ev) => setSemente(ev.target.value.replace(/\D/g, ''))} />
            </label>
          </li>
        </ul>
      </details>
    </main>
  )
}
