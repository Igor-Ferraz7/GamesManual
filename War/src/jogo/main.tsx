import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Atualizacao } from '../comum/Atualizacao'
import '../comum/base.css'
import { AvisoGirar, Tela, useGirar } from '../comum/Tela'
import { useTelaAcesa } from '../comum/telaCheia'
import './jogo.css'
import { Configurar } from './tela/Configurar'
import { Partida } from './tela/Partida'
import { novaPartida, partidaSalva, type Partida as TPartida } from './tela/usePartida'

function Jogo() {
  const [partida, setPartida] = useState<TPartida | null>(null)
  const { girar, mudarGirar } = useGirar()
  useTelaAcesa()
  const salva = partida ? null : partidaSalva()

  return (
    // Só o tabuleiro gira no celular em pé. A configuração se adapta.
    <Tela girar={girar && !!partida} emPe={(m) => <AvisoGirar girada={m.girada} naoGirar={() => mudarGirar(false)} />}>
      {() => (
        <>
          {partida ? (
            <Partida inicial={partida} sair={() => setPartida(null)} />
          ) : (
            <Configurar
              comecar={(c) => setPartida(novaPartida(c))}
              continuar={salva ? () => setPartida(salva) : undefined}
              rodada={salva?.estado.rodada}
            />
          )}
          <Atualizacao />
        </>
      )}
    </Tela>
  )
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Jogo />
  </StrictMode>,
)
