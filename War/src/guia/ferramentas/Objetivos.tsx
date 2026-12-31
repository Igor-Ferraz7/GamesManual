import { useState } from 'react'
import { condicoes, objetivos, resumo } from '../../comum/objetivos'
import { cores } from '../../comum/tabuleiro'
import { COR_LIVRE, COR_MARCADO } from './Exercitos'
import { alternar, eMinhaCor, escolherObjetivo, marcar, useMarcas } from './marcados'
import { Abas, ComMapa } from './pecas'

type Grupo = 'continentes' | 'quantidade' | 'destruir'
const GRUPOS: { id: Grupo; nome: string }[] = [
  { id: 'continentes', nome: 'Continente' },
  { id: 'quantidade', nome: 'Quantidade' },
  { id: 'destruir', nome: 'Destruir' },
]
const grupoDe = (o: (typeof objetivos)[number]): Grupo =>
  o.tipo === 'destruir' ? 'destruir' : o.inteiros || (o.maiorias && !o.totalDeMaiorias) ? 'continentes' : 'quantidade'

/** Marque seus territórios, toque em um objetivo e veja o que falta. Nada sai do aparelho. */
export function Objetivos({ detalhe }: { detalhe?: string }) {
  const { ids, objetivo, minhaCor } = useMarcas()
  const [grupo, setGrupo] = useState<Grupo>((detalhe as Grupo) ?? 'continentes')
  const o = objetivos.find((x) => x.id === objetivo)
  // OB-2: destruir a própria cor vira o objetivo substituto.
  const vale = o?.tipo === 'destruir' ? (minhaCor ? objetivos.find((x) => x.id === o.substituto) : undefined) : o
  const cs = vale ? condicoes(vale, ids) : []

  return (
    <ComMapa
      rotulo="Mapa. Toque nos seus territórios"
      aoTocar={alternar}
      cor={(id) => (ids.has(id) ? COR_MARCADO : COR_LIVRE)}
    >
      {!o ? (
        <>
          <h2>Quanto falta?</h2>
          <p>Marque seus territórios no mapa e toque no objetivo.</p>
          <Abas opcoes={GRUPOS} atual={grupo} mudar={setGrupo} />
          <ul className="escolhas">
            {objetivos
              .filter((x) => grupoDe(x) === grupo)
              .map((x) => (
                <li key={x.id}>
                  <button onClick={() => escolherObjetivo(x.id)}>{x.texto}</button>
                </li>
              ))}
          </ul>
        </>
      ) : (
        <>
          <button className="acao" onClick={() => escolherObjetivo(null)}>
            ‹ Outro objetivo
          </button>
          <h2 className="par">{o.texto}</h2>
          {o.tipo === 'destruir' && (
            <>
              <p>
                {minhaCor
                  ? 'É a sua cor, então vale 24 territórios.'
                  : `Tire o último exército do ${cores.find((c) => c.id === o.cor)!.nome}. Se outro jogador eliminar essa cor antes, seu objetivo vira 24 territórios.`}
              </p>
              <button className="acao" aria-pressed={minhaCor} onClick={() => eMinhaCor(!minhaCor)}>
                {minhaCor ? 'Não é a minha cor' : 'É a minha cor, ou já foi eliminada'}
              </button>
            </>
          )}
          {vale && (
            <>
              <p className={`veredito ${cs.some((c) => c.falta) ? '' : 'sim'}`}>{resumo(cs)}</p>
              <ul className="linhas-lista">
                {cs.map((c) => (
                  <li key={c.texto} data-ok={!c.falta}>
                    <span>
                      {c.texto}
                      {c.depende && <small>{c.depende}</small>}
                    </span>
                    <b>{c.falta === 0 ? '✓' : c.falta === 1 ? 'falta 1' : `faltam ${c.falta}`}</b>
                  </li>
                ))}
              </ul>
              {!ids.size && <p className="dica">Marque seus territórios no mapa.</p>}
            </>
          )}
        </>
      )}
      {ids.size > 0 && (
        <button className="acao" onClick={() => marcar([])}>
          Limpar o mapa ({ids.size})
        </button>
      )}
      <p className="dica">Só aparece aqui. Some quando você fechar o guia.</p>
    </ComMapa>
  )
}
