# Plano 1: guia interativo do WAR II no navegador

Você vai transformar um guia em PDF que já existe em um site estático, feito primeiro para celular deitado, e publicá-lo no GitHub Pages. Responda e escreva a interface em português do Brasil.

## Antes de programar

1. Procure `war2-base.zip` ou a pasta `war2-base/` no repositório. Se for zip, descompacte em `war2-base/`. **Se não existir nenhum dos dois, pare e me peça.** Não recrie mapas, textos ou regras de memória.
2. Leia `war2-base/LEIA-ME.md`, `war2-base/regras/REGRAS.md` e `war2-base/slides/indice.json`.
3. Abra `war2-base/referencia/WAR II - Guia Visual.pdf` e olhe pelo menos as páginas 5, 6, 12, 18, 22, 31, 35 e 55. Esse é o visual a manter.
4. Me mostre em até 10 linhas o que vai fazer na Fase 0 e comece. Não espere aprovação para as fases, só nos pontos marcados com **PARE**.

## Para quem é

- 6 pessoas em volta de uma mesa. Algumas nunca jogaram, outras só conhecem o WAR 1.
- Eu apresento pelo notebook. Cada pessoa acompanha e consulta no próprio celular.
- Durante a partida, alguém abre a colinha sem querer que os outros percebam o que está lendo.

## Decisões já tomadas

| Tema | Decisão |
|---|---|
| Ferramentas | Vite + React + TypeScript. Sem servidor, sem banco, sem login, sem rastreadores |
| Estrutura | Duas páginas separadas no Vite: `/` (guia) e `/jogar/` (fica reservada para o Plano 2, com um "em breve") |
| Rotas do guia | Por hash: `#/s/medit`, usando o `id` de `indice.json`. O link de um slide pode ser compartilhado |
| Conteúdo | Os 55 slides vêm prontos em `war2-base/slides/paginas/*.html`. **Não reescreva nem resuma os textos** |
| Palco | Cada slide tem 1260 × 600. Escale o palco inteiro com `transform: scale()`, sem refluir o conteúdo |
| Publicação | GitHub Pages por GitHub Actions, a cada push na `main` |

Se discordar de alguma, diga por quê em uma frase e siga a minha.

## Tela cheia e celular deitado

As plataformas são diferentes. Trate cada uma:

| Aparelho | O que fazer |
|---|---|
| Android (Chrome) | Botão "Tela cheia" chama `requestFullscreen()` e depois `screen.orientation.lock('landscape')`, no mesmo toque. Trate a rejeição do `lock` sem derrubar a tela cheia |
| Notebook e iPad | `requestFullscreen()`. Tecla `F` no notebook |
| iPhone | O Safari não tem tela cheia para páginas, só para vídeo, nem trava de orientação. **Não mostre um botão que não funciona.** Mostre "Adicionar à Tela de Início", com 2 passos ilustrados. Pelo ícone, o app abre sem as barras do navegador |

- Detecte pelo recurso (`document.fullscreenEnabled`), não pelo nome do aparelho.
- Inclua `manifest.webmanifest` com `display: fullscreen`, `display_override`, `orientation: landscape`, ícones próprios (inclusive com máscara) e as metas da Apple.
- **Celular em pé:** gire o palco com CSS para ocupar a tela deitado, e mostre por 3 segundos "Vire o celular". Um botão "Não girar" mostra o slide reduzido em pé. Quando o palco estiver girado por CSS, os gestos precisam ser girados também.
- Dimensione pelo `visualViewport`. Não confie em `100vh`. Respeite `env(safe-area-inset-*)` com `viewport-fit=cover`.
- Use Wake Lock para a tela não apagar, quando existir.

## Navegação

- Deslizar para os lados, tocar nas bordas, setas do teclado, espaço e controles de apresentação (Page Up e Page Down).
- Deslize vertical e pinça não podem trocar de slide. Pinça dá zoom no slide, toque duplo volta ao normal.
- Barra fina de progresso, colorida por fase (campo `fase`).
- Botão `≡` abre o índice por blocos (`bloco`): Explicação, Colinha, O que mudou, Chances. Os `≡` e links `#id` que já existem dentro dos slides devem funcionar.
- O site lembra o último slide. Coloque leitura e escrita de `localStorage` em `try/catch`.
- **Esconder rápido:** nas páginas da colinha, um botão que troca na hora para o slide "mapa". Tocar de novo volta. É para quando alguém olhar a tela do lado.

## Partes interativas

O slide continua igual e ganha uma camada por cima ou um botão "Experimentar". Quem não tocar em nada vê o mesmo que no PDF.

| Slide (`id`) | Interação |
|---|---|
| `mapa`, `centros` | Tocar em um território mostra nome, continente e se é CE |
| `vizinho`, `medit`, `meioasia`, `c-parece`, mapas `c-AN` a `c-OC` | **Explorador de fronteiras:** toque em um território e os vizinhos acendem. Toque em um segundo e aparece "É vizinho" ou "Não é vizinho. Passe por X", com o menor caminho |
| `nossotab` | Tocar em uma cor destaca os territórios dela |
| `ex-terr`, `ex-cont`, `bonus`, `ex-soma` | **Calculadora de exércitos:** marque territórios no mapa e veja a conta separada: territórios, continente e Centros |
| `dados`, `ex-terra` | Rolar os dados de verdade, com a comparação animada dado a dado |
| `dados-ar`, `ex-ar` | Rolar antiaérea e bombas, rodada a rodada, escolhendo aviões e defesa |
| `usar`, `c-carta` | Escolher cartas e ver o que elas permitem |
| `c-obj1`, `c-obj2`, `c-obj3` | Tocar em um objetivo mostra o que falta, a partir dos territórios que a pessoa marcar. Nada disso é enviado nem aparece no endereço |
| `p-batalha`, `p-conquista`, `p-avioes` | Dois controles, ataque e defesa, e a chance na hora |

O explorador de fronteiras é o mais importante. Faça ele primeiro.

Regras para as interações:
- Toda resposta vem dos arquivos em `dados/`. Nenhuma regra ou vizinho escrito à mão no código.
- Um único componente `Mapa` serve para tudo e será reaproveitado no Plano 2. Territórios em SVG, com área de toque de pelo menos 44 px nos pequenos (Cuba, Islândia, Japão).
- As chances são calculadas no navegador e conferidas nos testes com `dados/referencia-de-chances.json`.

## Roteiro do apresentador

- Página `#/roteiro`, fora do índice. Lê o campo `roteiro` de `indice.json`: o que falar e o que fazer na mesa, um slide por vez, com letra grande.
- Eu abro no meu celular enquanto o notebook mostra os slides. Os dois não se sincronizam, porque não há servidor. Não tente resolver isso.

## Cuidados

- `slides/estilo.css` usa seletores globais (`h1`, `b`, `section`). Isole os slides com Shadow DOM ou `@scope`, para não estragar o resto da interface.
- Os HTML juntos passam de 3 MB. Carregue só o slide atual e os vizinhos dele.
- Os `id` de `clipPath` são únicos entre os slides. Mantenha.
- Movimento só quando ajuda. Respeite `prefers-reduced-motion`.
- Funciona sem internet depois da primeira visita (service worker). O guia vai ser usado longe do Wi-Fi. Cuidado com versão velha presa no cache: mostre "Nova versão, toque para atualizar".
- `robots: noindex`. Sem logotipo, arte ou foto da Grow. No rodapé do índice: "Guia feito por fã, sem vínculo com a Grow".

## Git e publicação

1. **Repositório.** Se você estiver em um repositório meu, use esse. Se não estiver e tiver o `gh` autenticado, crie com `gh repo create guia-tabuleiro --public`. Se não tiver permissão, pare e me diga o que falta em uma frase.
2. Antes de criar ou deixar público, me lembre: no plano grátis, o GitHub Pages exige repositório público, então qualquer pessoa com o link vê tudo.
3. Um commit por entrega que funciona, com mensagem em português. Nunca `push --force`.
4. Se o ambiente só deixar enviar para uma branch, abra um pull request ao fim de cada fase e me peça para juntar.
5. Workflow em `.github/workflows/pages.yml` com as ações oficiais do Pages. Rode os testes antes de publicar. Se falharem, não publica.
6. Configure o `base` do Vite para `/<nome-do-repositório>/`. É o erro mais comum: a página abre em branco.
7. Tente ativar o Pages por API (origem: GitHub Actions). Se não der, me diga para ir em **Settings › Pages › Source › GitHub Actions**.
8. Crie um `CLAUDE.md` curto: o que é o projeto, comandos, onde ficam os dados e as regras deste plano que valem sempre.

## Fases

| Fase | Entrega | Pronto quando |
|---|---|---|
| 0 | Projeto, publicação automática, capa no ar | O endereço abre no celular. **PARE** e me mande o link para eu testar |
| 1 | Os 55 slides, palco, navegação, índice | Todo slide abre pelo link e nenhum link interno quebra |
| 2 | Tela cheia, celular em pé, iPhone, app na Tela de Início | Matriz de aparelhos conferida. **PARE** para eu testar no meu celular |
| 3 | Componente `Mapa` e explorador de fronteiras | Os 43 territórios respondem certo |
| 4 | Dados, calculadora, cartas, objetivos, chances | Testes passam |
| 5 | Roteiro, esconder rápido, uso sem internet | Funciona em modo avião |
| 6 | Revisão final | Lista abaixo cumprida |

## Como conferir

- **Testes (Vitest):** 43 territórios, 82 fronteiras, vizinhança simétrica, 61 cartas, 20 objetivos, chances contra a referência, e o exemplo dos 19 territórios que dá 17 exércitos.
- **Telas (Playwright):** abra os 55 slides em 844 × 390, 390 × 844, 740 × 360, 1366 × 768 e 1180 × 820. Tire fotos, **olhe as fotos** e corrija corte, sobreposição e texto ilegível. Não confie só no teste passar.
- **Toque:** simule deslizar, inclusive com o palco girado por CSS.
- Se não conseguir testar algo (iPhone real, por exemplo), diga claramente em vez de afirmar que funciona.

## Não faça

- Não troque o visual nem "melhore" os textos.
- Não adicione contas, anúncios, comentários ou estatísticas de acesso.
- Não comece o jogo. Isso é o Plano 2.

## No final, me entregue

O link, o que ficou de fora, o que você não conseguiu testar e as 3 fronteiras com `conferirNoTabuleiro: true`, para eu olhar no meu tabuleiro.
