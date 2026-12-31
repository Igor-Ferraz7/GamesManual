import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Atualizacao } from '../comum/Atualizacao'
import '../comum/base.css'
import { AvisoGirar, Tela, useGirar } from '../comum/Tela'
import { useTelaAcesa } from '../comum/telaCheia'
import './jogo.css'
import { Configurar } from './tela/Configurar'
import { CENARIOS, type Cenario } from './cenarios/laboratorio'
import { Laboratorio } from './tela/Laboratorio'
import { Partida } from './tela/Partida'
import { novaPartida, novoCenario, partidaSalva, type Partida as TPartida } from './tela/usePartida'

function Jogo() {
  const [partida, setPartida] = useState<TPartida | null>(null)
  const { girar, mudarGirar } = useGirar()
  useTelaAcesa()
  const [noLaboratorio, setNoLaboratorio] = useState(location.hash === '#laboratorio')
  const irAoLaboratorio = (sim: boolean) => {
    history.replaceState(null, '', sim ? '#laboratorio' : location.pathname)
    setNoLaboratorio(sim)
  }
  const abrirCenario = (c: Cenario) => setPartida(novoCenario(c))
  const seguinte = partida?.cenario ? CENARIOS[CENARIOS.findIndex((c) => c.id === partida.cenario) + 1] : undefined
  const salva = partida ? null : partidaSalva()

  return (
    // Só o tabuleiro gira no celular em pé. A configuração se adapta.
    <Tela girar={girar && !!partida} emPe={(m) => <AvisoGirar girada={m.girada} naoGirar={() => mudarGirar(false)} />}>
      {() => (
        <>
          {partida ? (
            <Partida key={partida.cenario} inicial={partida} sair={() => setPartida(null)} proximo={seguinte && (() => abrirCenario(seguinte))} />
          ) : noLaboratorio ? (
            <Laboratorio abrir={abrirCenario} voltar={() => irAoLaboratorio(false)} />
          ) : (
            <Configurar
              laboratorio={() => irAoLaboratorio(true)}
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
