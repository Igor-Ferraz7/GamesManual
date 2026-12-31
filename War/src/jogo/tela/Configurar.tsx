import { useState } from 'react'
import { cores } from '../../comum/tabuleiro'
import type { Config } from '../motor/estado'
import { PADRAO, type Opcoes } from '../motor/tipos'
import { Avatar, NOME_DA_FORMA, VIVA } from './Peca'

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

type Props = { laboratorio: () => void; comecar: (c: Config) => void; continuar?: () => void; rodada?: number }

type Lugar = 'voce' | 'bot' | 'fora'
const VOLTA: Lugar[] = ['fora', 'bot', 'voce']
const NOME_DO_LUGAR: Record<Lugar, string> = { voce: 'Você', bot: 'Bot', fora: 'Fora' }

export function Configurar({ laboratorio, comecar, continuar, rodada }: Props) {
  const [lugares, setLugares] = useState<Record<string, Lugar>>(() =>
    Object.fromEntries(cores.map((c, i) => [c.id, i === 0 ? 'voce' : i < 4 ? 'bot' : 'fora'])),
  )
  const [recado, setRecado] = useState('')
  const [semente, setSemente] = useState('')
  const [opcoes, setOpcoes] = useState(PADRAO)
  const [verRegras, setVerRegras] = useState(false)
  const mudadas = ESCOLHAS.filter((x) => !igual(opcoes[x.id], PADRAO[x.id])).length
  const quantos = Object.values(lugares).filter((l) => l !== 'fora').length

  const trocar = (cor: string, passo: number) => {
    if (lugares[cor] === 'voce') return setRecado('Para trocar a sua cor, escolha “Você” em outra.')
    const novo = VOLTA[(VOLTA.indexOf(lugares[cor]) + passo + 3) % 3]
    if (novo === 'fora' && quantos === 3) return setRecado('São no mínimo 3 jogadores.')
    setRecado('')
    const outros = novo === 'voce' ? Object.fromEntries(Object.entries(lugares).map(([c, l]) => [c, l === 'voce' ? 'bot' : l])) : lugares
    setLugares({ ...(outros as typeof lugares), [cor]: novo })
  }

  const jogar = () => {
    const cor = cores.find((c) => lugares[c.id] === 'voce')!.id
    const mesa = cores.filter((c) => lugares[c.id] === 'bot').map((c) => ({ cor: c.id, humano: false }))
    const sorteio = semente ? Number(semente) : Math.floor(Math.random() * 1e6)
    // Você entra em qualquer lugar da mesa, e a mesma semente repete o lugar.
    mesa.splice(sorteio % quantos, 0, { cor, humano: true })
    comecar({ jogadores: mesa, opcoes, semente: sorteio })
  }

  return (
    <main className="configurar">
      <header>
        <a href={import.meta.env.BASE_URL}>‹ Início</a>
        <h1>Escolha quem joga</h1>
        <button className="aco" onClick={laboratorio}>
          Laboratório
        </button>
        {continuar && (
          <button className="laranja" onClick={continuar}>
            Continuar a partida
            <small>{rodada === 1 ? '1ª rodada' : `Rodada ${rodada}`}</small>
          </button>
        )}
      </header>
      <ul className="capsulas">
        {cores.map((c) => (
          <li key={c.id} data-lugar={lugares[c.id]} style={{ ['--cor' as string]: VIVA[c.id] }}>
            <Avatar cor={c.id} />
            <b title={`Peça: ${NOME_DA_FORMA[c.id]}`}>{c.nome}</b>
            <div>
              <button aria-label={`Anterior: ${c.nome}`} onClick={() => trocar(c.id, -1)}>
                <svg viewBox="0 0 20 24" aria-hidden="true">
                  <path d="M18 3v18L3 12z" />
                </svg>
              </button>
              <output aria-label={c.nome}>{NOME_DO_LUGAR[lugares[c.id]]}</output>
              <button aria-label={`Próximo: ${c.nome}`} onClick={() => trocar(c.id, 1)}>
                <svg viewBox="0 0 20 24" aria-hidden="true">
                  <path d="M2 3v18l15-9z" />
                </svg>
              </button>
            </div>
          </li>
        ))}
      </ul>
      <footer>
        <button className="regras" aria-expanded={verRegras} onClick={() => setVerRegras(!verRegras)}>
          Regras que mudam conforme a edição{mudadas > 0 && ` (${mudadas} fora do padrão)`}
        </button>
        <p role="status">{recado}</p>
        <button className={continuar ? 'aco' : 'laranja'} onClick={jogar}>
          {continuar ? 'Começar outra' : 'Começar'}
        </button>
      </footer>
      {verRegras && (
        <ul className="opcoes">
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
      )}
    </main>
  )
}
