import { Duvida, PodeOuNao } from '../manual/pecas'
import { Cartao, Linha } from './Linha'
import { ABERTURA, CARTAS_PARA_VENCER, FICHAS, MANUAL, MAXIMO_DE_FICHAS, NIVEIS, PERGUNTAS } from './regras'

export function Manual() {
  return (
    <main className="manual">
      <section className="abertura">
        <h1>Hitster</h1>
        <p>Toca uma música. Ela veio antes ou depois das que você já tem?</p>
        <ol className="linha" aria-label="Exemplo de linha do tempo">
          <li>
            <Cartao m={ABERTURA[0]} />
          </li>
          <li>
            <div className="cartao" data-virada="true">
              <span>Tocando agora</span>
              <b>?</b>
              <span>Entra aqui?</span>
            </div>
          </li>
          <li>
            <Cartao m={ABERTURA[1]} />
          </li>
        </ol>
        <p>
          Quem tiver <b>{CARTAS_PARA_VENCER} cartas</b> na linha do tempo primeiro vence. A carta inicial conta.
        </p>
        <a className="forte" href="#treinar">
          Treinar com 5 músicas
        </a>
      </section>

      <section id="preparar">
        <h2>Antes de começar</h2>
        <ol className="passos">
          <li>
            <b>Baixem o app Hitster,</b> gratuito, em um celular com internet e som. Ele lê o código da carta e toca a música pelo Spotify.
          </li>
          <li>
            <b>Joguem cada um por si ou em equipes.</b> Cada equipe joga como se fosse uma pessoa, com uma linha do tempo só.
          </li>
          <li>
            <b>Cada um recebe 2 fichas e 1 carta.</b> Ponha a carta na mesa com o ano para cima: é o começo da sua linha do tempo.
          </li>
          <li>
            <b>O resto é o baralho,</b> com o código para cima. Ninguém olha o lado do ano.
          </li>
          <li>
            <b>Escolham quem é DJ,</b> a pessoa que lê os códigos. Começa quem está à esquerda.
          </li>
        </ol>
      </section>

      <section id="turno">
        <h2>Uma vez, do início ao fim</h2>
        <ol className="passos">
          <li>O DJ lê o código de uma carta, sem mostrar o ano, e a música toca.</li>
          <li>Ponha a carta, ainda virada, na sua linha do tempo: antes, depois ou entre as outras. As mais antigas ficam à esquerda.</li>
          <li>Sabe o título e o artista? Diga os dois e ganhe 1 ficha, mesmo que erre o lugar.</li>
          <li>Os outros ainda podem gritar “HITSTER!” e tentar roubar a carta.</li>
          <li>Vire. Lugar certo: a carta é sua. Lugar errado: vai para a caixa, se ninguém roubou.</li>
        </ol>
        <p>
          <b>Mesmo ano de outra carta?</b> Vale dos dois lados. Depois, joga a pessoa à esquerda.
        </p>
      </section>

      <Linha />

      <section id="fichas">
        <h2>Para que servem as fichas</h2>
        <p>
          No nível Original, você começa com 2. Em qualquer nível, pode ter no máximo <b>{MAXIMO_DE_FICHAS}</b>.
        </p>
      </section>
      {FICHAS.map((f) => (
        <section key={f.id} className="rodada" data-rodada={f.id}>
          <h2>
            <small>{f.custo}</small>
            {f.nome}
          </h2>
          <p>
            <b>{f.quando}.</b>
          </p>
          <ul className="pode">
            {f.como.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
      ))}

      <section id="niveis">
        <h2>Três níveis</h2>
        <p>Comecem pelo Original. Cada pessoa pode jogar em um nível diferente, para equilibrar.</p>
        <div className="tabela">
          <table>
            <thead>
              <tr>
                <th scope="col">Nível</th>
                <th scope="col">Para ficar com a carta</th>
                <th scope="col">Fichas no início</th>
                <th scope="col">Ganha fichas</th>
              </tr>
            </thead>
            <tbody>
              {NIVEIS.map((n) => (
                <tr key={n.nome}>
                  <th scope="row">{n.nome}</th>
                  <td>{n.precisa}</td>
                  <td>{n.fichas}</td>
                  <td>{n.ganha}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>No Pro e no Expert, para roubar também é preciso dizer tudo o que o nível pede. Se o roubo der certo, a ficha volta para você.</p>
      </section>

      <section id="juntos">
        <h2>Todos juntos</h2>
        <p>No modo cooperativo, a mesa inteira é uma equipe. Também serve para jogar sozinho.</p>
        <ol className="passos">
          <li>Peguem 5 fichas e 1 carta para começar uma única linha do tempo.</li>
          <li>Decidam juntos o lugar de cada música. Lugar errado: a carta vai para a caixa, e vocês perdem 1 ficha.</li>
          <li>Cheguem a {CARTAS_PARA_VENCER} cartas antes de as fichas acabarem.</li>
        </ol>
      </section>

      <PodeOuNao perguntas={PERGUNTAS} />

      <section id="duvidas">
        <h2>Dúvidas da mesa</h2>
        <Duvida p="Precisa de Spotify pago?">Não, mas ajuda. Sem conta, toca só um trecho de cada música. Com o Premium, o DJ também consegue jogar sem ver a resposta. Com o gratuito, uma pessoa fica só de DJ ou vocês se revezam.</Duvida>
        <Duvida p="Dá para usar YouTube Music ou Deezer?">Dá, mas alguém precisa procurar cada música à mão, e essa pessoa vê a resposta.</Duvida>
        <Duvida p="Quanto da música posso ouvir?">Vocês decidem. Se a mesa demora, combinem um limite antes de começar.</Duvida>
        <Duvida p="Gritei “HITSTER!” e errei. E agora?">Você perde a ficha. Se quem estava na vez acertou o lugar, a carta fica com essa pessoa.</Duvida>
        <Duvida p="Preciso dizer o título exato?">As regras pedem o nome certo, mas não dizem o quanto. Combinem antes se um pedaço do título vale.</Duvida>
        <Duvida p="E se empatar?">As regras não falam em empate: vence quem chegar primeiro a 10 cartas.</Duvida>
      </section>

      <footer>
        <p>
          Guia feito por fã, sem vínculo com a Jumbo ou a Galápagos. Texto próprio, a partir das <a href={MANUAL}>regras oficiais, em inglês</a>. As músicas do treino são exemplos nossos. Jogo de Marcus Carleson.
        </p>
      </footer>
    </main>
  )
}
