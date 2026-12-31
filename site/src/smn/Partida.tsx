import { useState } from 'react'
import { useTelaAcesa } from '../../../War/src/comum/telaCheia'
import { ler, pontos } from '../aovivo/documento'
import { aparelho, novoCodigo, salaDe } from '../aovivo/sala'
import { criar, depoisDe, equipes, lideres, marcar, partidaDe, rodadaDe, somaDaRodada, total } from '../placar/modelo'
import { Confirmar, Continuar, Convite, Entrar, Equipes, Folha, Procurando, Tabela, textoDeVitorias, useSala } from '../placar/pecas'
import { baralho, CARTAS_POR_PESSOA, CATEGORIAS, RODADAS, SEGUNDOS, type Rodada } from './regras'
import { Assistindo, NoTurno, prepararSom } from './Turno'

const RELAMPAGO = RODADAS.findIndex((r) => r.id === 'raio')
const TODOS: Rodada[] = CATEGORIAS.map((c, i) => ({
  ...RODADAS[0],
  id: (['r1', 'r2', 'r3'] as const)[i],
  curto: `${i + 1}`,
  nome: `Rodada ${i + 1}`,
  lema: c,
  lembrete: `Categoria ${c}. Fale o que quiser, e vale passar. Todos adivinham.`,
  passa: true,
}))

export function Nova({ abrir }: { abrir: (c: string) => void }) {
  const [todos, setTodos] = useState(false)
  const [quantas, setQuantas] = useState(2)
  const [pessoas, setPessoas] = useState(4)
  const [cada, setCada] = useState(CARTAS_POR_PESSOA)
  const minimo = quantas * 2
  const n = Math.max(pessoas, minimo)
  const comecar = () => {
    const c = novoCodigo('S')
    const b = baralho(n, cada)
    const nomes = Array.from({ length: quantas }, (_, i) => `${todos ? 'Pessoa' : 'Equipe'} ${i + 1}`)
    salaDe(c).mudar(() => criar({ modo: todos ? 'todos' : 'equipes', nomes, cartas: todos ? 0 : b.principal, relampago: todos ? 0 : b.relampago }, aparelho))
    abrir(c)
  }
  return (
    <main className="novo">
      <h1>Marcar uma partida</h1>
      <p>Cronômetro de 30 segundos, o que pode em cada rodada e o placar. Em um aparelho, ou um por equipe.</p>
      <Continuar jogo="S" abrir={abrir} />
      <fieldset>
        <legend>Modo</legend>
        <div className="opcoes">
          <button
            type="button"
            aria-pressed={!todos}
            onClick={() => {
              setTodos(false)
              setQuantas(2)
            }}
          >
            Equipes
          </button>
          <button
            type="button"
            aria-pressed={todos}
            onClick={() => {
              setTodos(true)
              setQuantas(3)
            }}
          >
            Todos contra todos
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend>{todos ? 'Quantas pessoas' : 'Quantas equipes'}</legend>
        <div className="opcoes">
          {(todos ? [3, 4, 5, 6, 7, 8] : [2, 3, 4, 5, 6]).map((q) => (
            <button type="button" key={q} aria-pressed={q === quantas} onClick={() => setQuantas(q)}>
              {q}
            </button>
          ))}
        </div>
      </fieldset>
      {!todos && (
        <fieldset>
          <legend>Cartas</legend>
          <div className="quantas">
            <Passo nome="Pessoas ao todo" valor={n} min={minimo} max={24} mudar={setPessoas} />
            <Passo nome="Cartas de cada uma" valor={cada} min={2} max={8} mudar={setCada} />
            <p>
              Baralho principal: <b>{n * cada} cartas</b>. Relâmpago: <b>{n}</b>.
            </p>
          </div>
        </fieldset>
      )}
      <button className="forte" onClick={comecar}>
        Começar
      </button>
      <Entrar jogo="S" entrar={abrir} />
    </main>
  )
}

function Passo({ nome, valor, min, max, mudar }: { nome: string; valor: number; min: number; max: number; mudar: (n: number) => void }) {
  return (
    <div className="passo" role="group" aria-label={nome}>
      <span>{nome}</span>
      <button type="button" aria-label={`Menos: ${nome}`} disabled={valor <= min} onClick={() => mudar(valor - 1)}>
        −
      </button>
      <output>{valor}</output>
      <button type="button" aria-label={`Mais: ${nome}`} disabled={valor >= max} onClick={() => mudar(valor + 1)}>
        +
      </button>
    </div>
  )
}

export function Partida({ codigo, sair }: { codigo: string; sair: () => void }) {
  const { sala, doc, situacao } = useSala(codigo)
  useTelaAcesa()
  const [noTurno, setNoTurno] = useState<string | null>(null)
  const [nomes, setNomes] = useState(false)
  const es = equipes(doc)
  if (!es.length) return <Procurando codigo={codigo} situacao={situacao} desistir={sair} />

  const todos = ler<string>(doc, 'modo', '') === 'todos'
  const rodadas = todos ? TODOS : RODADAS
  const partida = partidaDe(doc)
  const rodada = rodadaDe(doc)
  const r = rodadas[rodada]
  const raio = !todos && rodada === RELAMPAGO
  const cartas = todos ? 0 : raio ? ler(doc, 'relampago', 0) : ler(doc, 'cartas', 0)
  const soma = somaDaRodada(doc, rodada)
  const frente = lideres(doc, partida)
  const vez = es.find((e) => e.id === ler(doc, `vez/${partida}`, '')) ?? es[0]
  const irPara = (n: number) => sala.escrever({ [`rodada/${partida}`]: n })

  if (!r) {
    const campeoes = es.filter((e) => frente.includes(e.id))
    return (
      <main className="placar fim">
        <h1>{campeoes.length === 1 ? `${campeoes[0].nome} venceu!` : campeoes.length ? `Empate: ${campeoes.map((e) => e.nome).join(' e ')}` : 'Fim da partida'}</h1>
        {campeoes.length > 1 && <p>O manual não tem desempate. Que tal mais uma relâmpago, com cartas novas da caixa?</p>}
        <Tabela doc={doc} rodadas={rodadas.map((x) => x.curto)} />
        <button className="forte" onClick={() => sala.escrever({ partida: partida + 1 })}>
          Jogar outra, com as mesmas equipes
        </button>
        <div className="lado">
          <button onClick={() => irPara(rodadas.length - 1)}>Corrigir pontos</button>
          <button onClick={sair}>Sair</button>
        </div>
        <Convite sala={sala} situacao={situacao} />
      </main>
    )
  }

  const jogando = noTurno && es.find((e) => e.id === noTurno)
  const cheia = cartas > 0 && soma === cartas
  return (
    <main className="placar" data-rodada={r.id}>
      <nav className="rodadas" aria-label="Rodadas">
        {rodadas.map((x, i) => (
          <button key={x.id} data-rodada={x.id} aria-label={x.nome} aria-current={i === rodada ? 'step' : undefined} onClick={() => irPara(i)}>
            {x.curto}
          </button>
        ))}
        <Convite sala={sala} situacao={situacao} />
      </nav>
      <header className="da-rodada">
        <h1>
          <small>{r.nome}</small>
          {r.lema}
        </h1>
        <p>{r.lembrete}</p>
      </header>

      <Assistindo doc={doc} es={es} />

      {!raio && !cheia && (
        <button
          className="forte comecar-turno"
          style={{ ['--equipe' as string]: vez.cor }}
          onClick={() => {
            prepararSom()
            setNoTurno(vez.id)
          }}
        >
          Vez de {vez.nome}
          <small>Abrir o cronômetro de {SEGUNDOS} segundos</small>
        </button>
      )}

      <ul className="cartoes">
        {es.map((e) => {
          const q = pontos(doc, partida, rodada, e.id)
          return (
            <li key={e.id} style={{ ['--equipe' as string]: e.cor }} data-frente={frente.includes(e.id)}>
              <h2>
                {e.nome} <small>{textoDeVitorias(doc, e.id)}</small>
              </h2>
              <output aria-label={`Total: ${e.nome}`}>{total(doc, partida, e.id)}</output>
              <div>
                <button aria-label={`Menos 1: ${e.nome}`} disabled={q <= 0} onClick={() => sala.mudar((d) => marcar(d, e.id, -1, aparelho))}>
                  −
                </button>
                <span className="nesta">
                  {q}
                  <small>nesta rodada</small>
                </span>
                <button aria-label={`Mais 1: ${e.nome}`} onClick={() => sala.mudar((d) => marcar(d, e.id, 1, aparelho))}>
                  +1
                </button>
                {!raio && !cheia && e.id !== vez.id && (
                  <button className="dar-vez" onClick={() => sala.escrever({ [`vez/${partida}`]: e.id })}>
                    Dar a vez
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {cartas > 0 && (
        <div className="progresso" role="status">
          <i style={{ width: `${Math.min(100, (soma / cartas) * 100)}%` }} />
          <span>
            {soma > cartas ? `${soma} pontos para ${cartas} cartas: confiram` : `${soma} de ${cartas} cartas`}
            {cheia && ', acabou a rodada'}
          </span>
        </div>
      )}
      <button className={cheia || raio ? 'forte' : ''} onClick={() => irPara(rodada + 1)}>
        {rodada + 1 < rodadas.length ? `Ir para a ${rodadas[rodada + 1].nome.toLowerCase()}` : 'Terminar e ver quem venceu'}
      </button>

      <Tabela doc={doc} rodadas={rodadas.map((x) => x.curto)} />
      <div className="lado">
        <button onClick={() => setNomes(true)}>Nomes</button>
        <Confirmar nome="Recomeçar" certeza="Zerar os pontos?" acao={() => sala.escrever({ partida: partida + 1 })} />
        <button onClick={sair}>Outra partida</button>
      </div>
      {nomes && (
        <Folha titulo="Nomes" fechar={() => setNomes(false)}>
          <Equipes sala={sala} doc={doc} chama={todos ? 'Pessoa' : 'Equipe'} />
        </Folha>
      )}
      {jogando && (
        <NoTurno
          sala={sala}
          doc={doc}
          e={jogando}
          r={r}
          todos={todos}
          restam={cartas ? cartas - soma : Infinity}
          fechar={() => {
            sala.escrever({ turno: null, [`vez/${partida}`]: depoisDe(doc, jogando.id) })
            setNoTurno(null)
          }}
          desistir={() => setNoTurno(null)}
        />
      )}
    </main>
  )
}
