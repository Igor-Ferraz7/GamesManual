import { Duvida, PodeOuNao } from '../manual/pecas'
import { Cartao, Linha } from './Linha'
import { ABERTURA, ATALHOS, CARTAS_PARA_VENCER, CONTAS, FICHAS, MANUAL, MAXIMO_DE_FICHAS, NIVEIS, PERGUNTAS } from './regras'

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
        <nav className="atalhos" aria-label="Partes do manual">
          {ATALHOS.map(([id, nome]) => (
            <a key={id} href={`#${id}`}>
              {nome}
            </a>
          ))}
        </nav>
      </section>

      <section id="preparar">
        <h2>Antes de começar</h2>
        <p>De 2 a 10 pessoas, cerca de 30 minutos. A edição brasileira traz 308 cartas de música e 37 fichas.</p>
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
            <b>Escolham quem é DJ,</b> a pessoa que lê os códigos. Começa quem está à esquerda. Dá para trocar de DJ durante a partida.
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
        <p>
          <b>A linha só cresce.</b> Errar faz perder a carta nova, nunca as que você já tem.
        </p>
      </section>

      <section id="exemplo">
        <h2>Uma jogada de exemplo</h2>
        <p>Ana tem 1989 e 2019 na linha. Beto e Caio têm 2 fichas cada.</p>
        <ol className="passos">
          <li>O DJ lê uma carta. Ana acha que a música é dos anos 90 e põe a carta entre 1989 e 2019.</li>
          <li>Ana diz o título e o artista, e acerta os dois. Ganha 1 ficha.</li>
          <li>Beto grita “HITSTER!” primeiro e põe 1 ficha antes de 1989.</li>
          <li>Caio também gritou. Os lugares de Ana e de Beto já estão ocupados, então ele põe 1 ficha depois de 2019.</li>
          <li>
            Ana vira a carta: <b>1984</b>. O lugar certo era o de Beto.
          </li>
        </ol>
        <p>
          <b>Resultado:</b> Beto leva a carta para a linha dele. Beto e Caio gastaram 1 ficha cada. Ana fica sem a carta, mas com a ficha que ganhou.
        </p>
        <p>Se a carta fosse de 1995, Ana ficaria com ela, e Beto e Caio perderiam as fichas do mesmo jeito.</p>
      </section>

      <Linha />

      <section id="fichas">
        <h2>Fichas: como ganhar e perder</h2>
        <p>
          No nível Original, você começa com 2. Em qualquer nível, pode ter no máximo <b>{MAXIMO_DE_FICHAS}</b>.
        </p>
        <p>
          <b>Só há um jeito de ganhar:</b> dizer o título e o artista da música, na sua vez. Vale mesmo que você erre o lugar da carta.
        </p>
        <div className="tabela">
          <table>
            <thead>
              <tr>
                <th scope="col">No Original</th>
                <th scope="col">Fichas</th>
              </tr>
            </thead>
            <tbody>
              {CONTAS.map((c) => (
                <tr key={c.quando}>
                  <th scope="row">{c.quando}</th>
                  <td className="total">{c.muda}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>Ficou sem fichas? Você continua jogando. Só não pode pular, roubar nem comprar até ganhar outra.</p>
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
        <p>
          <b>Acertou o lugar, mas esqueceu o artista?</b> No Pro e no Expert, você não fica com a carta.
        </p>
      </section>

      <section id="juntos">
        <h2>Todos juntos</h2>
        <p>No modo cooperativo, a mesa inteira é uma equipe. Também serve para jogar sozinho.</p>
        <ol className="passos">
          <li>Peguem 5 fichas e 1 carta para começar uma única linha do tempo.</li>
          <li>Decidam juntos o lugar de cada música. Lugar errado: a carta vai para a caixa, e vocês perdem 1 ficha.</li>
          <li>Cheguem a {CARTAS_PARA_VENCER} cartas antes de as fichas acabarem.</li>
        </ol>
        <p>
          <b>Ficou fácil?</b> Comecem com menos fichas ou tentem passar de {CARTAS_PARA_VENCER} cartas.
        </p>
      </section>

      <section id="app">
        <h2>App e música</h2>
        <div className="tabela">
          <table>
            <thead>
              <tr>
                <th scope="col">Serviço</th>
                <th scope="col">O que toca</th>
                <th scope="col">O DJ joga?</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Spotify Premium</th>
                <td>Música inteira</td>
                <td>Sim</td>
              </tr>
              <tr>
                <th scope="row">Spotify gratuito</th>
                <td>Pode ser só um trecho</td>
                <td>Revezem</td>
              </tr>
              <tr>
                <th scope="row">Outros serviços</th>
                <td>Alguém procura à mão</td>
                <td>Revezem</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>O celular precisa de câmera traseira, internet e iOS 17 ou Android 10, no mínimo. Tablet pode funcionar, mas não tem suporte oficial.</p>
        <h3>Se algo falhar</h3>
        <Duvida p="O app não lê o código">Procure mais luz e evite reflexo na carta. Confira se o app tem permissão para usar a câmera.</Duvida>
        <Duvida p="A tela fica preta depois de ler">Confira a internet. Fora do Wi-Fi, veja se o app pode usar os dados do celular.</Duvida>
        <Duvida p="A música não toca">Ela pode ter saído do Spotify, ou a carta é de uma edição de outro país. Ponha a carta na caixa e leia a próxima, sem gastar ficha.</Duvida>
        <Duvida p="O trecho falha no iPhone">Desligue o Modo Pouca Energia e tente de novo.</Duvida>
      </section>

      <PodeOuNao perguntas={PERGUNTAS} />

      <section id="duvidas">
        <h2>Dúvidas da mesa</h2>
        <Duvida p="Ganho ficha por acertar só o lugar?">Não. O lugar certo vale a carta. A ficha vem do título e do artista.</Duvida>
        <Duvida p="Ganho ficha na vez dos outros?">Não. Só na sua.</Duvida>
        <Duvida p="Errei a minha carta. Perco ficha?">Não, só a carta. A exceção é o modo cooperativo, em que cada erro custa 1 ficha.</Duvida>
        <Duvida p="Já tenho 5 fichas e acertei o nome. E agora?">Você não ganha outra, porque 5 é o limite. Vale gastar antes: 3 fichas compram uma carta a qualquer momento.</Duvida>
        <Duvida p="Duas cartas do mesmo ano: qual vem primeiro?">Tanto faz, mesmo que uma tenha saído antes da outra naquele ano.</Duvida>
        <Duvida p="Posso mudar a carta de lugar depois que alguém gritou?">As regras não dizem. Sugestão nossa: depois do primeiro grito, a carta não se mexe mais.</Duvida>
        <Duvida p="Até quando posso gritar?">Até a carta ser virada. Uma boa combinação é perguntar “alguém?” antes de virar.</Duvida>
        <Duvida p="Discordamos do ano da música">Vale o ano impresso na carta.</Duvida>
        <Duvida p="O que é o “R” em algumas cartas?">Avisa que a mesma música aparece em outra versão do Hitster. Não muda nada na partida.</Duvida>
        <Duvida p="Dá para misturar caixas?">Dá, e os símbolos nas cartas ajudam a separar depois. Mas cartas de outros países podem não tocar aqui.</Duvida>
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
