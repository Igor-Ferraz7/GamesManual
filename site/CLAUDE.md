# Raiz do site: escolha do jogo, Say My Name, Hitster e placar ao vivo

Vite + React + TypeScript, em português do Brasil, celular em pé primeiro. Vale o que está em `War/CLAUDE.md` sobre textos, commits, `noindex`, `localStorage` em `try/catch` e só dizer que funciona o que foi testado.

## Comandos (nesta pasta; antes, `npm ci` também em `../War`)
- `npm run dev`, `npm test`, `npm run build`
- `npm run aparelhos`: abre o último build em vários tamanhos, joga uma partida e liga 3 aparelhos pela internet. Aceita endereço e cena: `node testes/aparelhos.mjs "" aovivo`. Fotos em `fotos/`: olhe.

## Onde fica
- `src/inicio/jogos.ts`: a lista da tela inicial. Jogo novo entra aqui e ganha uma pasta como `say-my-name/` (e uma linha em `vite.config.ts`).
- `src/smn/regras.ts`: regras do Say My Name, texto próprio a partir do manual oficial. Não copiar texto nem arte da Buró.
- `src/hitster/`: manual do Hitster. `regras.ts` tem as regras (texto próprio, das regras oficiais em inglês) e a linha do tempo do treino. Não copiar texto nem arte da Jumbo ou da Galápagos.
- `src/manual/pecas.tsx`: o que os manuais dividem (“Pode ou não pode?” e dúvidas).
- `src/placar/`: `modelo.ts` (equipes, rodadas, totais, puro), `pecas.tsx` (convite, tabela, nomes), `Livre.tsx` (placar de qualquer jogo).
- `src/aovivo/`: `documento.ts` (a cópia que se junta em qualquer ordem), `mqtt.ts` (o protocolo), `sala.ts` (conexão e código).

## Placar ao vivo
- Sem conta e sem servidor nosso: a cópia cifrada passa por dois serviços públicos (EMQX e HiveMQ), sem garantia deles. Só o HiveMQ guarda a última cópia para quem chega com os outros fechados.
- A chave e o tópico saem do código da sala. Nada vai para a internet antes de alguém convidar ou entrar por código.
- Ponto nunca é gravado como total: cada aparelho soma na própria casa (`somar`), e o total é a soma das casas. É isso que permite marcar ao mesmo tempo.
- Botão grande do turno muda de função no mesmo lugar: passa por `calmo`.
