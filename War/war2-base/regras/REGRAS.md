# Regras do WAR II clássico (mapa-múndi)

Fonte de verdade para o guia e para o jogo. Texto próprio, escrito a partir do manual antigo digitalizado, das regras atuais e de fotos do tabuleiro.
Cada regra tem um código (ex.: `AR-3`). Use o código nos testes e nas mensagens do jogo.

Legenda: **[opção]** = muda conforme a edição ou não está no manual. Vira configuração, com o padrão indicado.

## 1. Componentes
- `CP-1` 43 territórios, 6 continentes, 12 Centros Estratégicos (CE), 6 bases aéreas (uma por cor).
- `CP-2` 3 a 6 jogadores. Cores: azul, vermelho, branco, preto, verde, amarelo.
- `CP-3` Cada cor tem 10 aviões e nunca mais que isso: base + caixa + em combate = 10. Exércitos não têm limite no jogo digital.
- `CP-4` Dados: 3 vermelhos (ataque), 3 amarelos (defesa), 1 azul de bombas e 1 azul antiaéreo.
- `CP-5` 61 cartas de troca: 27 de território (12 com CE), 6 de continente, 28 numéricas (+2 ×10, +3 ×8, +4 ×6, +5 ×4). Não há coringa.
- `CP-6` 20 cartas-objetivo.

## 2. Preparação
- `PR-1` Quem tira o maior número no dado é o distribuidor.
- `PR-2` As 12 cartas com CE são embaralhadas e distribuídas uma a uma. Cada CE recebido ganha **2 exércitos** do dono. Se a carta tem mais de um território, os exércitos vão só para o CE.
- `PR-3` Com 3, 4 e 6 jogadores: 4, 3 e 2 CE para cada um.
- `PR-4` Com 5 jogadores: 2 CE para cada um e sobram 2. Na sua vez, cada um escolhe (A) um CE que sobrou, com 2 exércitos, ou (B) dois territórios vagos, sem CE e de continentes diferentes, com 1 exército em cada. Sem CE sobrando, só resta B. Se 3 jogadores já escolheram B, só resta A.
- `PR-5` Os outros territórios são ocupados um a um, com 1 exército, até acabar. **[opção `ocupacao`]** `escolha` (manual) ou `sorteio` (regra da casa). Padrão do jogo: `sorteio`.
- `PR-6` As cartas com CE voltam ao baralho, que é embaralhado inteiro.
- `PR-7` Cada jogador recebe 1 objetivo secreto. Saem do sorteio os objetivos de destruir cores que não estão em jogo.
- `PR-8` Começa quem vem depois do último a ocupar território.
- `PR-9` Ninguém começa com cartas de troca nem com aviões.

## 3. Primeira rodada
- `R1-1` 1ª volta: todos, na ordem, recebem e colocam exércitos e aviões. Ninguém ataca.
- `R1-2` 2ª volta: todos, na ordem, atacam, deslocam e pegam cartas. Não recebem de novo.
- `R1-3` Da 2ª rodada em diante, cada um faz a vez completa.

## 4. A vez
Ordem fixa: receber exércitos, receber aviões, atacar, deslocar, pegar cartas.
- `VZ-1` Começou a deslocar, não ataca mais por terra nem com aviões da base.
- `VZ-2` Cartas podem ser usadas em qualquer momento da própria vez, antes de pegar as novas. Isso inclui o bombardeio com cartas, que não segue a ordem das etapas.
- `VZ-3` Pegou as cartas, a vez acabou.

## 5. Receber exércitos
Tudo é contado no **início da vez**.
- `EX-1` Territórios ÷ 2, arredondado para baixo, no mínimo 3. Coloca onde quiser, em território seu.
- `EX-2` Bônus de continente: **maioria** (mais da metade) ou **inteiro**. Vale só o maior dos dois. Os exércitos entram no próprio continente.

| Continente | Territórios | Maioria | Bônus | Inteiro |
|---|---|---|---|---|
| Ásia | 12 | 7+ | 7 | 10 |
| América do Norte | 10 | 6+ | 5 | 7 |
| Europa | 7 | 4+ | 5 | 7 |
| África | 6 | 4+ | 3 | 4 |
| América do Sul | 4 | 3 | 2 | 3 |
| Oceania | 4 | 3 | 2 | 3 |

- `EX-3` +1 exército por CE seu, colocado no próprio CE.
- Exemplo do manual: 19 territórios, 3 CE, América do Sul inteira e 3 da Oceania = 9 + 3 + 3 + 2 = **17**.

## 6. Receber aviões
- `AV-1` +1 avião por CE seu, na base aérea, até o limite de 10.

## 7. Ataque por terra
- `TE-1` A origem precisa de 2 ou mais exércitos. 1 sempre fica e nunca ataca.
- `TE-2` O alvo é inimigo e vizinho (fronteira ou linha pontilhada).
- `TE-3` Ataque usa de 1 a 3 exércitos, 1 dado por exército. Defesa usa até 3, contando o de ocupação.
- `TE-4` Compara maior com maior, segundo com segundo, terceiro com terceiro. Quem perde tira 1. **Empate: a defesa ganha.** Dado sem par não conta.
- `TE-5` Pode atacar quantas vezes quiser, de onde quiser, um ataque por vez, e parar quando quiser.
- `TE-6` Defesa zerou: o território é seu. Mova de 1 até o número de exércitos que lutaram na última jogada, deixando 1 na origem.
- `TE-7` Pode atacar de novo a partir do que acabou de conquistar.

## 8. Ataque aéreo
- `AR-1` O alvo é qualquer território inimigo com 2 ou mais exércitos, vizinho ou não.
- `AR-2` Origem dos aviões, uma só por ataque: a **base** (sem carta, quantos quiser dos que estão lá) ou a **caixa** (com carta, ver `CA-5`).
- `AR-3` Cada rodada: a defesa joga o dado antiaéreo e os aviões abatidos voltam para a caixa. Se sobrou avião, o ataque joga o dado de bombas e o alvo perde os exércitos indicados.
- `AR-4` É sempre 1 dado de cada lado, não importa quantos aviões.
- `AR-5` Nunca conquista: sobra pelo menos 1 exército no alvo. O excesso se perde.
- `AR-6` Dado de bombas: 0, 0, 0, 1, 2, 3.
- `AR-7` Dado antiaéreo: 3 faces lisas e 3 com avião, no máximo 2 aviões por face. **[opção `dadoAntiaereo`]** padrão `[0,0,0,1,1,2]` (não há fonte que mostre todas as faces).
- `AR-8` Termina quando caem todos os aviões ou resta 1 exército. **[opção `podePararBombardeio`]** padrão `sim` (manual atual); `não` no antigo.
- `AR-9` **[opção `avioesVoltamPara`]** os que sobram vão para a `base` (manual atual, padrão), venham da base ou da caixa, e podem ser usados de novo na mesma vez. No manual antigo vão para a `caixa`.

## 9. Deslocar
- `DE-1` De um território seu para um vizinho seu. Sempre fica 1.
- `DE-2` Cada exército anda uma vez só por vez de jogar.
- `DE-3` Aerotransporte: de um CE seu para outro CE seu, a qualquer distância. Não usa carta nem avião.
- `DE-4` O mesmo exército não pode voar e andar, nem andar e voar, na mesma vez.
- `DE-5` **[opção `conquistadorPodeDeslocar`]** exército que entrou por conquista pode se deslocar depois? O manual atual limita os movimentos "nesta fase" e não proíbe este caso. Padrão `sim`.

## 10. Cartas
- `CA-1` Conquistou 1 ou mais territórios na vez: pega **3** cartas no fim, uma vez só, não importa quantos conquistou.
- `CA-2` Máximo de 5 na mão. Com 3, pega só 2.
- `CA-3` Cada carta serve para 1 uso. Carta com mais de um território vale por 1 só, à escolha. Carta de continente vale por 1 território daquele continente.
- `CA-4` Território **seu**: 1 exército nele, mais a soma das numéricas que juntar.
- `CA-5` Território **inimigo**: 1 avião contra ele, mais a soma das numéricas. Saem da caixa, que precisa ter essa quantidade. O alvo segue `AR-1`.
- `CA-6` **2 cartas de territórios seus**: leva quantos exércitos quiser de um para o outro, a qualquer distância, deixando 1. **[opção `transportePorCartaContaComoMovimento`]** padrão `não`.
- `CA-7` Numérica nunca vale sozinha. Pode juntar quantas quiser com 1 território.
- `CA-8` Pode descartar carta quando quiser, na sua vez.
- `CA-9` Descarte com 10 ou mais cartas volta ao monte e é embaralhado. Se o monte acabar no meio da compra, embaralha o descarte.
- `CA-10` **[opção `esqueceuPerdeu`]** regra da casa: encerrou a vez sem pegar as cartas, perdeu. Padrão `sim`.

## 11. Objetivos, eliminação e vitória
- `OB-1` Lista em `dados/objetivos.json`. "Inteiro" e "maioria" seguem a tabela do item 5.
- `OB-2` Objetivo de destruir uma cor vira **24 territórios** se a cor for a do próprio jogador ou se outro jogador a eliminar.
- `OB-3` Cumpriu o objetivo, mostra a carta e vence. **[opção `vitoria`]** `na-propria-vez` (padrão) ou `a-qualquer-momento`. O manual não detalha.
- `OB-4` **[opção `umTerritorioMudaObjetivo`]** no manual antigo, quem fica com 1 território passa a ter o objetivo "3 CE". Padrão `não` (manual atual).
- `EL-1` Sem territórios, está fora. Quem eliminou fica com as cartas dele, no máximo 5 na mão. **[opção `excessoNaEliminacao`]** `sorteio` (atual, padrão) ou `escolha`.

## 12. Espionagem (opcional, desligada por padrão)
- `CI-1` Cada jogador coloca o Centro de Informação (CI) em território seu na 1ª ou 2ª rodada. Não é exército, não ataca, não é atacado nem destruído.
- `CI-2` Com o CI no tabuleiro e sob seu domínio, na sua vez pode ver todas as cartas de 1 adversário (menos o objetivo), antes de pegar as suas.
- `CI-3` Conquistar o território do CI captura a peça: vê as cartas e o objetivo do dono, guarda e pode mover. O dono não espiona até recuperar.
- `CI-4` O CI anda como um exército (1 vizinho ou CE para CE) ou vai a qualquer distância com 2 cartas de territórios seus.

## 13. O que ainda precisa ser conferido no tabuleiro físico
- Vizinhos marcados com `conferirNoTabuleiro: true` em `dados/fronteiras.json`: Suécia e Alemanha, Omsk e China, Omsk e Mongólia. E o contrário: Dudinka e China, que aqui **não** são vizinhos.
- Faces do dado antiaéreo.
