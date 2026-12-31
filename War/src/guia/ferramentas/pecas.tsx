import { useRef, type ReactNode } from 'react'
import { Mapa, type ControleDoMapa } from '../../comum/Mapa'
import { continentes } from '../../comum/tabuleiro'

type ComMapa = Omit<Parameters<typeof Mapa>[0], 'controle'> & { children: ReactNode }

/** Mapa de um lado, resposta do outro, com atalhos de zoom por continente. */
export function ComMapa({ children, ...mapa }: ComMapa) {
  const controle = useRef<ControleDoMapa>(null)
  return (
    <div className="com-mapa">
      <div className="lado-mapa">
        <Mapa {...mapa} controle={controle} />
        <div className="zooms" role="group" aria-label="Aproximar">
          <button onClick={() => controle.current?.focar(null)}>Mundo</button>
          {continentes.map((c) => (
            <button key={c.id} onClick={() => controle.current?.focar(c.id)}>
              {c.nome.replace('América', 'Am.')}
            </button>
          ))}
        </div>
      </div>
      <div className="painel" aria-live="polite">
        {children}
      </div>
    </div>
  )
}

export { plural } from '../../comum/artigos'
export { Abas, AMARELO, AZUL, Contador, Dado, DadoAzul, por, useRolagem, VERMELHO } from '../../comum/pecas'
