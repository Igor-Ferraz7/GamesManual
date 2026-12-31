import { useState } from 'react'
import { chanceDeConquistar, estragoMedio, umaJogada } from '../../comum/regras'
import { Abas, AMARELO, AZUL, Contador, por, VERMELHO } from './pecas'

const ABAS = [
  { id: 'conquista', nome: 'Conquistar' },
  { id: 'jogada', nome: 'Uma jogada' },
  { id: 'avioes', nome: 'Aviões' },
] as const
type Aba = (typeof ABAS)[number]['id']

const CORES = ['#2F9E4B', '#8CBF5A', '#EFA63A', '#D7352B']

/** Dois controles e a chance na hora. A conta é exata, não é sorteio. */
export function Chances({ detalhe }: { detalhe?: string }) {
  const [aba, setAba] = useState<Aba>((detalhe as Aba) ?? 'conquista')
  const [ataque, setAtaque] = useState(6)
  const [defesa, setDefesa] = useState(3)
  const [dadosA, setDadosA] = useState(3)
  const [dadosD, setDadosD] = useState(3)
  const [avioes, setAvioes] = useState(4)
  const [alvo, setAlvo] = useState(8)

  const p = chanceDeConquistar(ataque, defesa)
  const pares = Math.min(dadosA, dadosD)
  const media = estragoMedio(avioes, alvo)

  return (
    <div className="mesa">
      <div className="controles">
        <Abas opcoes={[...ABAS]} atual={aba} mudar={setAba} />
        {aba === 'conquista' && (
          <>
            <Contador nome="No seu território" valor={ataque} min={2} max={30} cor={VERMELHO} mudar={setAtaque} />
            <Contador nome="Na defesa" valor={defesa} min={1} max={30} cor={AMARELO} mudar={setDefesa} />
          </>
        )}
        {aba === 'jogada' && (
          <>
            <Contador nome="Dados do ataque" valor={dadosA} min={1} max={3} cor={VERMELHO} mudar={setDadosA} />
            <Contador nome="Dados da defesa" valor={dadosD} min={1} max={3} cor={AMARELO} mudar={setDadosD} />
          </>
        )}
        {aba === 'avioes' && (
          <>
            <Contador nome="Seus aviões" valor={avioes} min={1} max={10} cor={AZUL} mudar={setAvioes} />
            <Contador nome="Exércitos no alvo" valor={alvo} min={2} max={30} cor={AMARELO} mudar={setAlvo} />
          </>
        )}
      </div>
      <div className="resultado" aria-live="polite">
        {aba === 'conquista' && (
          <>
            <p className="numero" style={{ color: p >= 0.6 ? '#1E7A38' : p >= 0.4 ? '#9A5B00' : VERMELHO }}>
              {por(p)}
            </p>
            <p>de chance de conquistar, atacando até o fim.</p>
            <div className="medidor">
              <i style={{ width: `${p * 100}%`, background: p >= 0.6 ? CORES[0] : p >= 0.4 ? CORES[2] : CORES[3] }} />
            </div>
            <p className="dica">Já conta o 1 que sempre fica. Usa o máximo de dados.</p>
          </>
        )}
        {aba === 'jogada' && (
          <ul className="barras">
            {umaJogada(dadosA, dadosD).map((x, i, todos) => (
              <li key={x.defesaPerde}>
                <span>
                  {x.defesaPerde === 0
                    ? `Ataque perde ${pares}`
                    : x.ataquePerde === 0
                      ? `Defesa perde ${pares}`
                      : `Defesa perde ${x.defesaPerde}, ataque perde ${x.ataquePerde}`}
                </span>
                <div>
                  <i style={{ width: `${x.prob * 100}%`, background: i === 0 ? CORES[0] : i === todos.length - 1 ? CORES[3] : CORES[i] }} />
                </div>
                <b>{por(x.prob)}</b>
              </li>
            ))}
          </ul>
        )}
        {aba === 'avioes' && (
          <>
            <p className="numero" style={{ color: AZUL }}>
              −{media.toFixed(1).replace('.', ',')}
            </p>
            <p>exércitos, em média, bombardeando até o fim.</p>
            <p>
              O alvo fica com cerca de <b>{Math.max(1, Math.round(alvo - media))}</b>.
            </p>
            <p className="dica">Dado antiaéreo com 3 faces lisas, 1, 1 e 2. Sempre sobra 1 exército.</p>
          </>
        )}
      </div>
    </div>
  )
}
