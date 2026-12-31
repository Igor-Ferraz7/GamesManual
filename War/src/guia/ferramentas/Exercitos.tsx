import { useEffect } from 'react'
import sorteio from '../../../war2-base/dados/sorteio-6-jogadores.json'
import { receber } from '../../comum/regras'
import { lista, nome } from '../../comum/tabuleiro'
import { alternar, marcar, useMarcas } from './marcados'
import { ComMapa, plural } from './pecas'

const DO_AZUL = sorteio.territorios.azul
export const COR_MARCADO = '#2473DB'
export const COR_LIVRE = '#dfe8e9'

/** Marque os territórios e veja a conta separada (EX-1 a EX-3). */
export function Exercitos({ detalhe }: { detalhe?: string }) {
  const { ids } = useMarcas()
  useEffect(() => {
    // No slide "A conta do Azul", começa com o exemplo.
    if (detalhe === 'azul' && !ids.size) marcar(DO_AZUL)
  }, [detalhe])

  const r = receber(ids)
  const ganhos = r.bonus.filter((b) => b.tipo)
  const quase = r.bonus.filter((b) => b.falta === 1 && b.tipo !== 'inteiro')

  return (
    <ComMapa
      rotulo="Mapa. Toque nos seus territórios"
      aoTocar={alternar}
      cor={(id) => (ids.has(id) ? COR_MARCADO : COR_LIVRE)}
      nomes={ids.size < 9 ? [...ids] : []}
    >
      <h2>Quantos eu recebo?</h2>
      {!ids.size ? (
        <p>Toque nos seus territórios. A conta aparece aqui.</p>
      ) : (
        <>
          <dl className="conta">
            <div>
              <dt>
                {plural(r.territorios, 'território', 'territórios')} ÷ 2
                {r.territorios < 6 && <small>Mínimo 3</small>}
              </dt>
              <dd>+{r.porTerritorios}</dd>
            </div>
            {ganhos.map((b) => (
              <div key={b.id}>
                <dt>
                  {b.nome}
                  <small>
                    {b.tipo === 'inteiro' ? 'Inteiro' : 'Maioria'}: {b.tem} de {b.total}. Só entram lá
                  </small>
                </dt>
                <dd>+{b.exercitos}</dd>
              </div>
            ))}
            {!ganhos.length && (
              <div>
                <dt>Continente</dt>
                <dd>0</dd>
              </div>
            )}
            <div>
              <dt>
                {plural(r.centros.length, 'Centro', 'Centros')}
                {r.centros.length > 0 && <small>1 em cada: {lista(r.centros.map(nome))}</small>}
              </dt>
              <dd>{r.centros.length ? `+${r.centros.length}` : 0}</dd>
            </div>
          </dl>
          <p className="total">
            Total <b>{r.total}</b>
          </p>
          {r.centros.length > 0 && <p className="dica">E {plural(r.centros.length, 'avião', 'aviões')} na base.</p>}
          {quase.map((b) => (
            <p key={b.id} className="dica">
              Falta 1 para {b.tipo ? 'o continente inteiro' : 'a maioria'}: {b.nome}.
            </p>
          ))}
        </>
      )}
      <div className="acoes-painel">
        <button className="acao" onClick={() => marcar(DO_AZUL)}>
          Exemplo do Azul
        </button>
        <button className="acao" disabled={!ids.size} onClick={() => marcar([])}>
          Limpar
        </button>
      </div>
    </ComMapa>
  )
}
