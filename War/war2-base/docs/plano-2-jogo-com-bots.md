# Plano 2: partida de teste do WAR II contra bots

Você vai criar um jogo de navegador para eu jogar o WAR II clássico (mapa-múndi) sozinho, contra bots, no celular deitado. Responda e escreva a interface em português do Brasil.

## Para que serve

**Eu quero aprender as regras jogando.** Não é um produto. O jogo dá certo se, a cada jogada, eu entender o que posso fazer, o que não posso e por quê. Quando tiver que escolher entre bonito e claro, escolha claro. Entre bot esperto e bot que joga rápido sem travar, escolha o rápido.

## Antes de programar

1. Este plano usa o repositório do Plano 1: mesmo projeto, mesma pasta `war2-base/`, mesmo componente `Mapa`. O jogo fica em `/jogar/`.
2. Se o Plano 1 não tiver sido feito, faça só a Fase 0 dele (projeto e publicação) e o componente `Mapa`, e siga.
3. Leia `war2-base/regras/REGRAS.md` inteiro. **Ele manda.** Se achar uma regra ambígua, não invente: crie uma opção, use o padrão mais simples e me avise.
4. Existe um projeto parecido no GitHub (`filipefk/WARII`). Ele não tem licença de uso. Não copie código de lá.

## O que entra e o que não entra

| Entra | Não entra |
|---|---|
| 1 humano e de 2 a 5 bots | Multijogador, contas, servidor |
| Todas as regras dos itens 1 a 11 | Espionagem (item 12), só o espaço na configuração |
| Modo professor e laboratório de regras | Loja, ranking, som |
| Salvar e continuar no próprio aparelho | Enviar dados para qualquer lugar |

## Arquitetura

```
src/jogo/
  motor/       regras puras, sem tela
  bots/        decide a jogada a partir do que o bot pode ver
  professor/   transforma eventos e recusas em explicação
  tela/        React
  cenarios/    situações prontas do laboratório
```

**Motor**
- Função pura: `aplicar(estado, acao, sorteador) → { estado, eventos }`. Nunca altera o estado recebido.
- `acoesPossiveis(estado)` e `porQueNao(estado, acao) → { codigo, texto } | null`. O `codigo` é o da regra em `REGRAS.md` (ex.: `AR-1`). **Esta função é o coração do projeto.** A tela e os bots usam a mesma.
- Sorteio com semente, para repetir qualquer partida. O estado é JSON puro, com número de versão.
- Os eventos contam o que houve com dados suficientes para animar e explicar: dados rolados, pares comparados, quem perdeu o quê.
- Cada território guarda quantos exércitos já se moveram nesta vez (`DE-2`, `DE-4`).

**Ações:** colocar exércitos, atacar por terra, mover após conquista, bombardear (base ou carta), continuar ou parar o bombardeio, deslocar, aerotransportar, usar carta (exército, avião, transporte), descartar carta, encerrar fase, pegar cartas, encerrar a vez.

**Etapas:** `preparacao → volta1 (todos recebem) → volta2 (todos atacam, deslocam, pegam cartas) → vez normal (receber → atacar → remanejar)`, com vitória possível conforme `OB-3`.

## Regras que costumam sair erradas

Crie um teste para cada uma:

1. O exército do CE só entra no próprio CE, e o do continente só no próprio continente (`EX-2`, `EX-3`).
2. Maioria e inteiro não se somam (`EX-2`).
3. O bônus é o do início da vez. Conquistar no turno não muda nada agora (`EX`).
4. Bombardeio nunca zera o alvo, mesmo se o dado passar do número (`AR-5`).
5. Um dado de cada lado, com qualquer número de aviões (`AR-4`).
6. Aviões da base e da caixa não se misturam no mesmo ataque (`AR-2`).
7. Aviões por carta saem da caixa, e a caixa precisa ter essa quantidade (`CA-5`). Base + caixa é sempre 10 (`CP-3`).
8. Bombardeio com carta é permitido mesmo depois de começar a deslocar (`VZ-2`).
9. Carta com 2 ou 3 territórios vale por 1 (`CA-3`). A mesma carta pode servir para exército em um e avião em outro, mas só uma das coisas.
10. Voar e andar com o mesmo exército é proibido (`DE-4`). Outros exércitos do mesmo território podem.
11. São 3 cartas por vez, não por conquista, com teto de 5 na mão (`CA-1`, `CA-2`).
12. Objetivo de destruir a própria cor, ou uma cor que outro eliminou, vira 24 territórios (`OB-2`).
13. Na 1ª rodada, quem joga na 2ª volta não recebe de novo (`R1-2`).

## Modo professor

Ligado por padrão, com um botão para desligar.

- **"Por que não?"** Todo toque inválido responde na hora, em uma frase, com o caminho certo. Ex.: "Argélia não encosta na Polônia. Para chegar lá por terra, passe pela França." Nunca deixe um botão apagado sem explicação ao tocar.
- **Primeira vez.** Na primeira vez que uma mecânica aparece, um cartão curto explica e abre o slide correspondente do guia (`indice.json`). Ex.: `EX-3` → `ex-ce`, `AR-3` → `dados-ar`, `CA-4` → `usar`, `DE-3` → `voar`.
- **Conta aberta.** Ao receber exércitos, mostre a soma separada: "7 territórios ÷ 2 = 3. Centros: +2. Maioria na América do Sul: +2. Total: 7".
- **Dados explicados.** Mostre os pares lado a lado e quem perdeu em cada um. Empate ganha destaque.
- **Vez dos bots.** Cada jogada vira uma linha no diário: "Verde bombardeou a China com 3 aviões: 2 exércitos a menos, 1 avião abatido". Tocar na linha explica a regra.
- **Mecânicas vistas.** Uma lista marca o que já aconteceu comigo: maioria, CE, ataque aéreo pela base, avião por carta, exército por carta, transporte, aerotransporte, 5 cartas na mão, eliminação, objetivo trocado. Assim eu sei quais dúvidas ainda não testei.

## Laboratório de regras

Uma partida com 6 jogadores é longa e pode nunca mostrar a regra que eu quero ver. O laboratório resolve isso: situações prontas, de 1 a 3 minutos, com uma tarefa.

| Cenário | Tarefa |
|---|---|
| Primeira vez do Azul | Receber 3 exércitos e +1 em cada CE. Usa `sorteio-6-jogadores.json` |
| Quase maioria | Conquistar a Venezuela e ver o bônus chegar na próxima vez |
| Pilha na China | 6 contra 8: tentar por terra, desfazer e tentar com 4 aviões antes |
| Mão cheia | 5 cartas: usar uma como exército, uma como avião e duas como transporte |
| Ponte aérea | Levar tropas do Brasil para a África do Sul e tentar andar com elas depois |
| Mediterrâneo | Descobrir por onde a França e a Polônia chegam ao Egito |
| Último exército | Eliminar uma cor e herdar as cartas |
| A cor do meu objetivo caiu | Ver o objetivo virar 24 territórios |

Todo cenário tem "Recomeçar" e "Desfazer". Na partida normal não há desfazer depois de rolar dado.

## Bots

Três passos simples, sem trapaça: o bot só vê o que um jogador veria. Nunca lê a mão nem o objetivo dos outros.

1. **Reforçar:** dá uma nota a cada fronteira (vale CE? falta pouco para maioria ou para o objetivo? a pilha inimiga é maior?) e coloca nas 1 ou 2 melhores.
2. **Atacar:** calcula a chance de conquistar com a mesma conta da página de chances. Ataca se passar de 60%, ou de 45% quando fecha maioria, CE ou objetivo. Se ainda não conquistou nada na vez, aceita 50% em um alvo fraco, para pegar cartas. Usa aviões quando o alvo tem 4 ou mais exércitos e um ataque por terra viria em seguida.
3. **Remanejar:** tira tropas do interior para a fronteira mais fraca e usa aerotransporte entre CE quando ajuda. Troca cartas quando tem 4 ou mais, ou quando fecham o objetivo.

- Um pouco de sorte nas notas para não jogarem sempre igual.
- Limite de ações por vez, para nunca entrar em laço.
- Velocidade: normal, rápida e "pular até a minha vez". Mesmo pulando, o diário fica completo.

## Tela, celular deitado primeiro

- Mapa ocupa a tela, com pinça e arrastar. Ao escolher um território pequeno na Europa ou no Caribe, o zoom chega sozinho.
- Embaixo, uma barra com a fase atual, a ação principal e "Encerrar fase". É a mesma trilha de fases do guia.
- À direita, uma gaveta que abre e fecha: minhas cartas, meu objetivo com o que falta, diário, mecânicas vistas.
- Atacar: toque na origem, os alvos acendem, toque no alvo, confirme. Botões "Atacar uma vez" e "Até o fim".
- Colocar exércitos: toque soma 1, segurar repete, com "Desfazer" até confirmar.
- Avisos que evitam erro: "Você ainda tem 2 exércitos para colocar", "Você conquistou e ainda não pegou as cartas" (com `esqueceuPerdeu` ligado, avise antes de encerrar).
- Cor nunca é a única pista: cada jogador tem também um símbolo.
- Use a tela cheia, a rotação e o app da Tela de Início feitos no Plano 1.

## Configuração da partida

- Jogadores: 3 a 6 (padrão 4). Minha cor. Semente.
- As opções de regra de `REGRAS.md`, com o padrão de lá e uma frase explicando cada uma.
- **Partida curta** (regra da casa, desligada por padrão): termina na rodada 8 e vence quem tiver mais territórios, com CE como desempate. Deixe escrito na tela que não é do manual.

## Fases

| Fase | Entrega | Pronto quando |
|---|---|---|
| A | Motor completo, sem tela | Todos os testes e a simulação passam |
| B | Tela jogável com bots que só passam a vez | Consigo fazer uma vez inteira no celular. **PARE** e me mande o link |
| C | Bots | Partida completa do começo ao fim |
| D | Modo professor | Todo toque inválido tem explicação |
| E | Laboratório | Os 8 cenários funcionam. **PARE** para eu testar |
| F | Salvar, partida curta, ajustes | Recarregar a página continua de onde parou |

Um commit por entrega que funciona. Publique ao fim de cada fase, com a mesma automação do Plano 1. O guia em `/` não pode quebrar por causa do jogo.

## Como conferir

- **Regras:** um teste por código de `REGRAS.md`, com dados roteirizados. Inclua os exemplos do manual: 19 territórios dão 17 exércitos; ataque 5, 4, 1 contra 6, 3, 1 tira 2 do ataque e 1 da defesa; China com +2 e +3 dá 6 aviões.
- **Chances:** 20 mil sorteios contra `dados/referencia-de-chances.json`, com tolerância de 1,5 ponto.
- **Simulação:** 300 partidas só de bots, de 3 a 6 jogadores, com limite de rodadas. Depois de cada ação confira: todo território tem dono e pelo menos 1 exército; aviões por cor somam 10; as 61 cartas existem uma única vez; mão de no máximo 5; a vez sempre avança. Me diga quantas terminaram com vencedor e em quantas rodadas, na média.
- **Tela:** Playwright em 844 × 390 e 740 × 360. Jogue 3 vezes completas pela interface, olhe as fotos e corrija.
- Só diga que funciona o que você testou.

## No final, me entregue

O link, como abrir o laboratório, a lista de regras que você teve que interpretar, os números da simulação e o que ficou de fora.
