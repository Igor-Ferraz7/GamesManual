import { useEffect, useState } from 'react'
import { dadosDeAtaque, dadosDeDefesa, rolarAr, rolarTerra } from '../../comum/regras'
import { AMARELO, AZUL, Contador, Dado, DadoAzul, plural, useRolagem, VERMELHO } from './pecas'

/** Fica no lugar do botão de rolar. Espera um instante: quem toca rápido não perde o resultado. */
function Recomecar({ aoTocar }: { aoTocar: () => void }) {
  const [pronto, setPronto] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setPronto(true), 900)
    return () => clearTimeout(t)
  }, [])
  return (
    <button className="acao forte recomecar" disabled={!pronto} onClick={aoTocar}>
      Recomeçar
    </button>
  )
}

type Terra = ReturnType<typeof rolarTerra>

/** Ataque por terra, uma jogada por vez (TE-3, TE-4). */
export function DadosDeTerra() {
  const [ataque, setAtaque] = useState(6)
  const [defesa, setDefesa] = useState(3)
  const [r, setR] = useState<Terra | null>(null)
  const { rolando, face, rolar } = useRolagem()

  const na = rolando || !r ? dadosDeAtaque(ataque) : r.ataque.length
  const nd = rolando || !r ? dadosDeDefesa(defesa) : r.defesa.length
  const acabou = defesa === 0 ? 'conquistou' : ataque < 2 ? 'parou' : null
  const trocar = (f: () => void) => {
    setR(null)
    f()
  }

  return (
    <div className="mesa">
      <div className="controles">
        <Contador nome="Exércitos de quem ataca" valor={ataque} min={1} max={30} cor={VERMELHO} mudar={(v) => trocar(() => setAtaque(v))} />
        <Contador nome="Exércitos de quem defende" valor={defesa} min={defesa ? 1 : 0} max={30} cor={AMARELO} mudar={(v) => trocar(() => setDefesa(v))} />
        {acabou ? (
          <Recomecar aoTocar={() => trocar(() => (setAtaque(6), setDefesa(3)))} />
        ) : (
          <button
            className="acao forte"
            disabled={rolando}
            onClick={() =>
              rolar(() => {
                const novo = rolarTerra(ataque, defesa)
                setR(novo)
                setAtaque(ataque - novo.ataquePerde)
                setDefesa(defesa - novo.defesaPerde)
              })
            }
          >
            Rolar os dados
          </button>
        )}
        <p className="dica">1 exército sempre fica. Cada lado joga até 3 dados.</p>
      </div>
      <div className="resultado" aria-live="polite">
        <div className="duelos">
          <span>Ataque</span>
          <span />
          <span>Defesa</span>
          <span />
          {[0, 1, 2].map((i) => {
            if (i >= Math.max(na, nd)) return null
            const par = !rolando ? r?.pares[i] : undefined
            return (
              <div key={i} className="duelo" data-vence={par?.vence}>
                {i < na ? <Dado cor={VERMELHO} valor={rolando ? face() : (r?.ataque[i] ?? 0)} /> : <i />}
                <b>{par ? (par.ataque > par.defesa ? '>' : par.ataque < par.defesa ? '<' : '=') : ''}</b>
                {i < nd ? <Dado cor={AMARELO} valor={rolando ? face() : (r?.defesa[i] ?? 0)} /> : <i />}
                <em>
                  {par
                    ? par.vence === 'ataque'
                      ? 'Defesa perde 1'
                      : par.ataque === par.defesa
                        ? 'Empate: ataque perde 1'
                        : 'Ataque perde 1'
                    : r && !rolando
                      ? 'Sem par: não conta'
                      : ''}
                </em>
              </div>
            )
          })}
        </div>
        <p className={`veredito ${acabou === 'conquistou' ? 'sim' : acabou ? 'nao' : ''}`} hidden={rolando || !r}>
          {acabou === 'conquistou'
            ? `Conquistou! Mova de 1 a ${Math.max(1, Math.min(r?.ataque.length ?? 1, ataque - 1))}, deixando 1`
            : acabou
              ? 'Sobrou 1: não ataca mais'
              : r && `Ataque −${r.ataquePerde}, defesa −${r.defesaPerde}`}
        </p>
      </div>
    </div>
  )
}

type Ar = ReturnType<typeof rolarAr> & { antes: number }

/** Bombardeio, rodada a rodada (AR-3 a AR-8). */
export function DadosDeAr() {
  const [avioes, setAvioes] = useState(4)
  const [defesa, setDefesa] = useState(8)
  const [rodadas, setRodadas] = useState<Ar[]>([])
  const { rolando, rolar } = useRolagem()

  const r = rodadas.at(-1)
  const acabou = rodadas.length > 0 && (avioes === 0 || defesa === 1)
  const trocar = (f: () => void) => {
    setRodadas([])
    f()
  }
  const sorte = () => Math.floor(Math.random() * 3)

  return (
    <div className="mesa">
      <div className="controles">
        <Contador nome="Aviões" valor={avioes} min={avioes ? 1 : 0} max={10} cor={AZUL} mudar={(v) => trocar(() => setAvioes(v))} />
        <Contador nome="Exércitos no alvo" valor={defesa} min={rodadas.length ? 1 : 2} max={30} cor={AMARELO} mudar={(v) => trocar(() => setDefesa(Math.max(2, v)))} />
        {acabou ? (
          <Recomecar aoTocar={() => trocar(() => (setAvioes(4), setDefesa(8)))} />
        ) : (
          <button
            className="acao forte"
            disabled={rolando}
            onClick={() =>
              rolar(() => {
                const novo = rolarAr(avioes, defesa)
                setRodadas([...rodadas, { ...novo, antes: defesa }])
                setAvioes(novo.avioes)
                setDefesa(novo.defesa)
              })
            }
          >
            {rodadas.length ? 'Mais uma rodada' : 'Bombardear'}
          </button>
        )}
        <p className="dica">É 1 dado de cada lado, com qualquer número de aviões.</p>
      </div>
      <div className="resultado" aria-live="polite">
        <div className="passos-ar">
          <div>
            <h3>1. A defesa atira</h3>
            <DadoAzul tipo="antiaereo" valor={rolando ? sorte() : (r?.antiaereo ?? 0)} />
            <p>{!rolando && r && (r.abatidos ? `${plural(r.abatidos, 'avião abatido', 'aviões abatidos')}` : 'Errou')}</p>
          </div>
          <div>
            <h3>2. O ataque bombardeia</h3>
            {!rolando && r?.bombas === null ? <i className="sem-dado">Sem avião, sem bomba</i> : <DadoAzul tipo="bomba" valor={rolando ? sorte() : (r?.bombas ?? 0)} />}
            <p>
              {!rolando &&
                r &&
                r.bombas !== null &&
                (r.destruidos ? `${plural(r.destruidos, 'exército', 'exércitos')} a menos` : 'Nada acontece')}
              {!rolando && r && (r.bombas ?? 0) > r.destruidos && '. Sempre sobra 1'}
            </p>
          </div>
        </div>
        {!rolando && acabou && (
          <p className="veredito">
            {defesa === 1 ? 'Restou 1 exército: acabou. Só por terra se conquista' : 'Caíram todos os aviões'}
          </p>
        )}
        {rodadas.length > 0 && (
          <ol className="diario">
            {rodadas.map((x, i) => (
              <li key={i}>
                Rodada {i + 1}: {plural(x.avioes, 'avião', 'aviões')}, alvo {x.antes} → {x.defesa}
              </li>
            ))}
          </ol>
        )}
        {rodadas.length > 0 && !acabou && !rolando && <p className="dica">Pode parar quando quiser. O que sobrou volta para a base.</p>}
      </div>
    </div>
  )
}
