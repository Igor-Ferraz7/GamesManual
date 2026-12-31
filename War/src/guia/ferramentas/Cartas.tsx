import { useState } from 'react'
import cartasJson from '../../../war2-base/dados/cartas.json'
import { continente, lista, nome, territorio } from '../../comum/tabuleiro'
import { plural } from './pecas'

type Carta = { id: string; tipo: string; territorios?: string[]; continente?: string; valor?: number }
type NaMao = Carta & { usa: string; meu: boolean }

const cartas = cartasJson as Carta[]
const comTerritorio = cartas.filter((c) => c.tipo !== 'numero')
const titulo = (c: Carta) => (c.continente ? `${continente(c.continente).nome} (continente)` : c.territorios!.map(nome).join(', '))
const opcoes = [...comTerritorio].sort((a, b) => titulo(a).localeCompare(titulo(b), 'pt-BR'))
const pegar = (c: Carta): NaMao => ({ ...c, usa: c.territorios?.[0] ?? '', meu: true })

const EXEMPLO = ['brasil', 'china'].map((t) => ({ ...pegar(comTerritorio.find((c) => c.territorios!.includes(t))!), usa: t, meu: t === 'brasil' }))
const numero = (valor: number, fora: Carta[]) =>
  cartas.find((c) => c.valor === valor && !fora.some((f) => f.id === c.id))

/** Monte a mão e veja o que ela permite (CA-3 a CA-7). */
export function Cartas() {
  const [mao, setMao] = useState<NaMao[]>(() => [...EXEMPLO, pegar(numero(3, [])!)])
  const cheia = mao.length >= 5
  const por = (c?: Carta) => c && !cheia && setMao([...mao, pegar(c)])
  const trocar = (id: string, novo: Partial<NaMao>) => setMao(mao.map((c) => (c.id === id ? { ...c, ...novo } : c)))

  const terras = mao.filter((c) => c.tipo !== 'numero')
  const numeros = mao.filter((c) => c.tipo === 'numero').map((c) => c.valor!)
  const soma = numeros.reduce((a, b) => a + b, 0)
  const meus = terras.filter((c) => c.meu)
  const inimigos = terras.filter((c) => !c.meu)
  // Transporte é de um território para outro diferente.
  const destinos = [...new Set(meus.map((c) => c.usa))]
  const conta = numeros.length ? ` (1 + ${numeros.join(' + ')})` : ''

  return (
    <div className="mesa larga">
      <div className="controles">
        <h3>Sua mão: {mao.length} de 5</h3>
        <ul className="mao">
          {mao.map((c) => (
            <li key={c.id} data-tipo={c.tipo === 'numero' ? 'numero' : c.meu ? 'meu' : 'inimigo'}>
              {c.tipo === 'numero' ? (
                <b>+{c.valor}</b>
              ) : (
                <>
                  {c.territorios!.length > 1 ? (
                    <select aria-label="Qual território da carta" value={c.usa} onChange={(e) => trocar(c.id, { usa: e.target.value })}>
                      {c.territorios!.map((t) => (
                        <option key={t} value={t}>
                          {nome(t)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <b>{nome(c.usa)}</b>
                  )}
                  <button className="meu" onClick={() => trocar(c.id, { meu: !c.meu })}>
                    {c.meu ? 'É meu' : 'É inimigo'}
                  </button>
                </>
              )}
              <button className="tirar" aria-label={`Tirar ${c.tipo === 'numero' ? `+${c.valor}` : nome(c.usa)}`} onClick={() => setMao(mao.filter((x) => x.id !== c.id))}>
                ×
              </button>
            </li>
          ))}
        </ul>
        <div className="juntar">
          <select aria-label="Juntar carta de território" value="" disabled={cheia} onChange={(e) => por(cartas.find((c) => c.id === e.target.value))}>
            <option value="">{cheia ? 'Mão cheia: máximo 5' : '+ Carta de território'}</option>
            {opcoes
              .filter((c) => !mao.some((m) => m.id === c.id))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {titulo(c)}
                </option>
              ))}
          </select>
          {[2, 3, 4, 5].map((v) => (
            <button key={v} disabled={cheia || !numero(v, mao)} onClick={() => por(numero(v, mao))}>
              +{v}
            </button>
          ))}
        </div>
      </div>
      <div className="resultado" aria-live="polite">
        <h3>O que dá para fazer</h3>
        <ul className="usos">
          {meus.map((c) => (
            <li key={c.id} data-tipo="meu">
              <b>
                {nome(c.usa)} recebe {plural(1 + soma, 'exército', 'exércitos')}
              </b>
              {conta && <small>Juntando os números{conta}</small>}
            </li>
          ))}
          {inimigos.map((c) => (
            <li key={c.id} data-tipo="inimigo">
              <b>
                {plural(1 + soma, 'avião', 'aviões')} contra {nome(c.usa)}
              </b>
              <small>
                {conta && `Juntando os números${conta}. `}Saem da caixa. O alvo precisa ter 2 exércitos ou mais
              </small>
            </li>
          ))}
          {destinos.length > 1 && (
            <li data-tipo="transporte">
              <b>Transporte entre {lista(destinos.map(nome), 'e')}</b>
              <small>Gasta 2 cartas. Leve quantos quiser de um para outro, a qualquer distância, deixando 1</small>
            </li>
          )}
          {!terras.length && (
            <li data-tipo="numero">
              <b>{numeros.length ? 'Número sozinho não vale' : 'Mão vazia'}</b>
              <small>{numeros.length ? 'Guarde até ter um território para juntar' : 'Junte cartas ao lado para ver'}</small>
            </li>
          )}
        </ul>
        {terras.length > 0 && <p className="dica">Cada carta serve para 1 uso só. Os números vão todos com um território, ou divididos.</p>}
        {terras.some((c) => c.meu && territorio(c.usa).centro) && <p className="dica">A carta de Centro vale 1, como as outras.</p>}
      </div>
    </div>
  )
}
