# WAR II: guia e jogo

Site estático (Vite + React + TypeScript), em português do Brasil, celular deitado primeiro.
Guia em `/`, jogo contra bots em `/jogar/`. No ar: https://igor-ferraz7.github.io/GamesManual/war/

O que fazer e em que ordem: `plano-1-guia-interativo.md` e `plano-2-jogo-com-bots.md`. Os pontos **PARE** são para valer.

## Comandos (nesta pasta)
- `npm run dev`, `npm test`, `npm run build`
- `npm run simular`: 300 partidas só de bots, com o resumo de quantas terminaram e em quantas rodadas.
- `npm run telas`: 55 slides em 6 tamanhos, fotos em `fotos/`. `npm run toque`: deslizar, pinça, menu, índice, teclado. `npm run experimentar`: ferramentas, roteiro, esconder rápido, sem internet. `npm run jogar`: joga partidas inteiras no mapa e nos botões. Os quatro usam o último build ou um endereço passado como argumento. Olhe as fotos.

## Onde fica
- `war2-base/`: material de origem. Não editar. `regras/REGRAS.md` manda; `dados/` alimenta tudo; `slides/` são os 55 slides.
- `src/comum/`: `Mapa.tsx` (o único mapa, do guia e do jogo), `regras.ts`, `objetivos.ts`, `tabuleiro.ts` (puros, sem tela), `Tela.tsx`, `gestos.ts`
- `src/guia/`: slides e controles. `ferramentas/lista.ts` diz qual ferramenta cada slide abre em "Experimentar"
- `src/jogo/`: Plano 2. `motor/` são as regras, puras: `aplicar`, `porQueNao`, `acoesPossiveis`, estado em JSON com `versao`. `bots/` (`decidir`, que só vê o que `ver.ts` deixa), `professor/` (diário e explicações), `tela/` e `cenarios/` só usam o motor
- `ferramentas/semInternet.ts` gera o `sw.js` no build: tudo em `dist/` funciona sem internet
- `../.github/workflows/pages.yml` publica a cada push na `main`; teste quebrado não publica. `../site/` é a raiz do site.

## Vale sempre
- Não reescrever nem resumir os textos dos slides, nem trocar o visual.
- Regra, vizinho e chance vêm de `war2-base/dados/`, nunca escritos à mão no código.
- Slide é 1260 × 600, escalado inteiro e isolado em Shadow DOM. Fontes ficam no documento (`src/comum/fontes.css`).
- Tela inicial (`#/`): Manual ou Partida de teste, sem ambiguidade. Voltar, Avançar e pular ficam sempre à vista.
- Tela sem moldura: o fundo de cada slide continua até a borda (`src/guia/bordas.json`, gerado por `node ferramentas/bordas.mjs`) e os controles flutuam só em espaço vazio, nunca sobre cartão ou texto. `npm run telas` confere isso.
- Nada fora de `.rolagem` e `.camada-inicio` pode rolar: use `overflow: clip` e não use `scrollIntoView`.
- Celular em pé: `Tela` (`src/comum/Tela.tsx`) gira tudo por CSS. Dentro dela, use `@container`, não `@media`, e converta toques com `paraLocal`.
- Professor: uma lição por mecânica em `professor/licoes.ts`. Código novo no diário ou no `porQueNao` precisa de lição (há teste). O que já foi visto fica no aparelho.
- Laboratório (`/jogar/#laboratorio`): 8 cenários em `cenarios/laboratorio.ts`, cada passo conferido pelos eventos do motor. Não grava por cima da partida guardada.
- No jogo, o cartão de ação fica do lado contrário da jogada e nunca tapa a origem nem os alvos (`mostrar` em `Mapa.tsx`; `npm run jogar` confere).
- Visual do jogo: inspirado no War online (mar escuro, continentes em neon, relevo, painéis de metal), com desenho todo nosso: `Peca.tsx` (cores, peões, ícones) e `Cena.tsx` (relevo e etiquetas). Não copiar logo, soldados nem imagens da Grow.
- Toque inválido nunca é mudo: o texto vem de `porQueNao`. O que é segredo de outro jogador não aparece no diário.
- No guia, territórios e objetivo marcados ficam só na memória: nem `localStorage`, nem endereço.
- Botão que muda de função no mesmo lugar espera um instante antes de aceitar toque.
- Sem servidor, contas, rastreadores ou envio de dados. `noindex`. Nada de arte da Grow.
- `localStorage` sempre em `try/catch`. Respeitar `prefers-reduced-motion`.
- Commits em português, um por entrega que funciona. Nunca `push --force`.
- Só dizer que funciona o que foi testado.
