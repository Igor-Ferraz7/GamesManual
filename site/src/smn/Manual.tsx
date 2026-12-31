import { useState } from 'react'
import { baralho, CATEGORIAS, maoTodosContraTodos, MANUAL, PERGUNTAS, RODADAS } from './regras'

const BALOES: Record<string, string> = { r1: 'blá blá blá', r2: 'blá', raio: '?!', r3: '…' }

export function Manual({ jogar }: { jogar: () => void }) {
  return (
    <main className="manual">
      <section className="abertura">
        <h1>Say My Name</h1>
        <p>As mesmas cartas voltam a cada rodada. O que muda é o quanto você pode falar.</p>
        <ol className="escada">
          {RODADAS.map((r) => (
            <li key={r.id} data-rodada={r.id}>
              <a href={`#${r.id}`}>
                <span className="balao">{BALOES[r.id]}</span>
                <b>{r.nome}</b>
                <span>{r.lema}</span>
              </a>
            </li>
          ))}
        </ol>
        <p>
          Cada carta adivinhada vale <b>1 ponto</b>. Quem somar mais no fim vence.
        </p>
        <button className="forte" onClick={jogar}>
          Marcar uma partida
        </button>
      </section>

      <section id="preparar">
        <h2>Antes de começar</h2>
        <ol className="passos">
          <li>
            <b>Equipes de 2 ou mais,</b> sentadas alternadas, como no truco. Várias duplas funcionam melhor que duas equipes grandes.
          </li>
          <li>
            <b>Escolham uma categoria</b> para a partida toda: <Categoria n={0} />, <Categoria n={1} /> ou <Categoria n={2} />, que mistura títulos, personagens, lugares e mais.
          </li>
          <li>
            <b>Cada pessoa recebe 8 cartas, fica com 5</b> e devolve 3 à caixa. Não mostre as suas. Juntem e embaralhem sem olhar: é o baralho principal.
          </li>
          <li>
            <b>Cada pessoa pega mais 1 carta sem olhar.</b> Essas formam o baralho da rodada relâmpago.
          </li>
          <li>
            <b>Começa</b> quem ganhou um Oscar por último. Ninguém? Quem terminou de ler um livro por último.
          </li>
        </ol>
        <Quantas />
      </section>

      <section id="turno">
        <h2>Um turno, 30 segundos</h2>
        <ol className="passos">
          <li>Misture as cartas que restam no baralho.</li>
          <li>Pegue a de cima, olhe e ligue o cronômetro. Só a sua equipe adivinha.</li>
          <li>Acertou? É preciso dizer o nome completo, como está na carta. Ela fica com a equipe, e vem a próxima.</li>
          <li>O tempo acabou: o baralho vai para a pessoa à sua esquerda.</li>
        </ol>
        <p>
          A rodada acaba quando <b>todas as cartas</b> foram adivinhadas. Contem 1 ponto por carta e embaralhem tudo de novo: na próxima, os nomes são os mesmos. Começa quem está à esquerda de quem deu as últimas pistas.
        </p>
      </section>

      {RODADAS.map((r) => (
        <section key={r.id} id={r.id} className="rodada" data-rodada={r.id}>
          <h2>
            <small>{r.nome}</small>
            {r.lema}
          </h2>
          {r.id === 'raio' && <p>Entre a 2 e a 3, com o baralho separado. Cada pessoa pega 1 carta sem olhar, e começa quem é mais jovem.</p>}
          <div className="pode-nao">
            <div>
              <h3>Pode</h3>
              <ul className="pode">
                {r.pode.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Não pode</h3>
              <ul className="nao">
                {r.nao.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
          <p>
            <b>Errou:</b> {r.errou}
          </p>
          {r.quebrou && (
            <p>
              <b>Quebrou uma regra:</b> {r.quebrou}
            </p>
          )}
          {r.passa && <p>As cartas passadas e erradas voltam ao baralho no fim do turno, não antes.</p>}
        </section>
      ))}

      <section id="resumo">
        <h2>Tudo em uma tabela</h2>
        <div className="tabela">
          <table>
            <thead>
              <tr>
                <th scope="col">Rodada</th>
                <th scope="col">Palavras</th>
                <th scope="col">Chutes</th>
                <th scope="col">Passar</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['1', 'À vontade', 'À vontade', 'Não'],
                ['2', '1 por carta', '1 por equipe', 'Sim'],
                ['⚡\uFE0E', 'Ler a carta', '1 por pessoa', 'Não'],
                ['3', 'Nenhuma', '1 por equipe', 'Sim'],
              ].map(([r, ...cs]) => (
                <tr key={r}>
                  <th scope="row">{r}</th>
                  {cs.map((c, i) => (
                    <td key={i}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <PodeOuNao />

      <section id="duvidas">
        <h2>Dúvidas da mesa</h2>
        <Duvida p="O que é a palavra-chave?">Fica no pé da carta: é o que os três nomes dela têm em comum. Adivinhá-la é o objetivo da relâmpago. Nas outras rodadas, dizê-la é proibido.</Duvida>
        <Duvida p="Posso usar a dica que está embaixo do nome?">Pode. “Filme”, “Ator” ou “Literatura” estão ali para ajudar quem não conhece o nome.</Duvida>
        <Duvida p="O nome tem uma versão entre parênteses. Qual vale?">As duas.</Duvida>
        <Duvida p="Personagem precisa ser uma pessoa só?">Não. Pode ser um grupo.</Duvida>
        <Duvida p="Dá para jogar mais rápido?">Sim: usem menos cartas por pessoa. Para uma partida longa, mais.</Duvida>
        <Duvida p="E se empatar?">O manual não diz. Uma saída é repetir a relâmpago com cartas novas da caixa.</Duvida>
      </section>

      <section id="todos">
        <h2>Todos contra todos</h2>
        <p>Para 3, 5 ou 7 pessoas, ou para uma partida curta. São 3 rodadas com as regras da Rodada 1, mas aqui vale passar.</p>
        <ol className="passos">
          <li>
            <b>Cartas:</b> 5 para cada pessoa, mais 1 por adversário. Cada um olha as suas e devolve 2. Com 5 pessoas: recebe {maoTodosContraTodos(5).recebe}, fica com {maoTodosContraTodos(5).fica}.
          </li>
          <li>
            <b>Categorias:</b> {CATEGORIAS.map((c, i) => `${c} na ${i + 1}ª`).join(', ')}.
          </li>
          <li>
            <b>No turno</b> você dá pistas das suas cartas, e todos tentam ao mesmo tempo. O primeiro a acertar fica com a carta.
          </li>
          <li>
            <b>Pontos:</b> 1 para quem deu a pista e 1 para quem acertou.
          </li>
          <li>Todos deram pistas uma vez: a rodada acabou. Misturem tudo e distribuam de novo.</li>
        </ol>
      </section>

      <footer>
        <p>
          Guia feito por fã, sem vínculo com a Buró. Texto próprio, a partir do <a href={MANUAL}>manual oficial</a>. Jogo de Michel Fischman e Emmanuel Rabell.
        </p>
      </footer>
    </main>
  )
}

const Categoria = ({ n }: { n: number }) => (
  <span className="categoria" data-categoria={n}>
    {CATEGORIAS[n]}
  </span>
)

function Duvida({ p, children }: { p: string; children: string }) {
  return (
    <details>
      <summary>{p}</summary>
      <p>{children}</p>
    </details>
  )
}

function Quantas() {
  const [n, setN] = useState(6)
  const b = baralho(n)
  return (
    <div className="quantas">
      <div className="passo" role="group" aria-label="Pessoas">
        <span>Pessoas</span>
        <button aria-label="Menos uma pessoa" disabled={n <= 4} onClick={() => setN(n - 1)}>
          −
        </button>
        <output>{n}</output>
        <button aria-label="Mais uma pessoa" disabled={n >= 24} onClick={() => setN(n + 1)}>
          +
        </button>
      </div>
      <p aria-live="polite">
        Baralho principal: <b>{b.principal} cartas</b>. Relâmpago: <b>{b.relampago}</b>.
      </p>
    </div>
  )
}

function PodeOuNao() {
  const [i, setI] = useState(0)
  const [resposta, setResposta] = useState<boolean | null>(null)
  const [certas, setCertas] = useState(0)
  const p = PERGUNTAS[i]
  if (!p)
    return (
      <section id="treino" className="treino">
        <h2>Pode ou não pode?</h2>
        <p className="pergunta" role="status">
          {certas} de {PERGUNTAS.length} certas
        </p>
        <button
          onClick={() => {
            setI(0)
            setCertas(0)
          }}
        >
          De novo
        </button>
      </section>
    )
  const responder = (r: boolean) => {
    setResposta(r)
    if (r === p.pode) setCertas(certas + 1)
  }
  return (
    <section id="treino" className="treino">
      <h2>Pode ou não pode?</h2>
      <p className="miudo">
        {i + 1} de {PERGUNTAS.length}, {p.rodada}
        {p.carta && (
          <>
            . A carta é <b>{p.carta}</b>
          </>
        )}
      </p>
      <p className="pergunta">{p.pergunta}</p>
      {resposta === null ? (
        <div className="lado">
          <button onClick={() => responder(true)}>Pode</button>
          <button onClick={() => responder(false)}>Não pode</button>
        </div>
      ) : (
        <>
          <p role="status">
            <b data-certo={resposta === p.pode}>{resposta === p.pode ? 'Isso.' : p.pode ? 'Pode, sim.' : 'Não pode.'}</b> {p.porque}
          </p>
          <button
            onClick={() => {
              setResposta(null)
              setI(i + 1)
            }}
          >
            {i + 1 < PERGUNTAS.length ? 'Próxima' : 'Ver o resultado'}
          </button>
        </>
      )}
    </section>
  )
}
