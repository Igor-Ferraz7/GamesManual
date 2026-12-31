import qrcode from 'qrcode-generator'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { ler, pontos, type Doc } from '../aovivo/documento'
import { aparelho, limparCodigo, mostrarCodigo, salaDe, type Sala } from '../aovivo/sala'
import { CORES, equipes, lideres, MAXIMO, partidaDe, quantasRodadas, total, vitorias } from './modelo'

const gravar = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    // sem armazenamento, sem lembrança
  }
}
const lembrar = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}

const ultimaSala = (jogo: 'S' | 'P') => limparCodigo(lembrar(`jogos:ultima:${jogo}`) ?? '')
export const salaDoEndereco = () => limparCodigo(location.hash.match(/sala=([\w-]+)/)?.[1] ?? '')
/** Entrar pelo código ou convidar alguém liga o ao vivo, e ele continua ligado nesta sala. */
const lembrarAoVivo = (codigo: string) => gravar(`jogos:aovivo:${codigo}`, 'sim')

export function useSala(codigo: string) {
  const sala = salaDe(codigo)
  const { doc, situacao } = useSyncExternalStore(sala.assinar, sala.ver)
  useEffect(() => {
    gravar(`jogos:ultima:${codigo[0]}`, codigo)
    // Sala sem nada aqui: veio pelo convite de alguém.
    if (!Object.keys(sala.doc).length) lembrarAoVivo(codigo)
    if (lembrar(`jogos:aovivo:${codigo}`)) sala.ligar()
  }, [sala])
  return { sala, doc, situacao }
}

export function Folha({ titulo, fechar, children }: { titulo: string; fechar: () => void; children: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && fechar()
    addEventListener('keydown', tecla)
    caixa.current?.focus()
    return () => removeEventListener('keydown', tecla)
  }, [])
  return (
    <div className="folha" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={caixa}>
        <header>
          <h2>{titulo}</h2>
          <button aria-label="Fechar" onClick={fechar}>
            ×
          </button>
        </header>
        {children}
      </div>
    </div>
  )
}

/** Precisa de dois toques: o primeiro pergunta. */
export function Confirmar({ nome, certeza, acao, className }: { nome: string; certeza: string; acao: () => void; className?: string }) {
  const [perguntou, setPerguntou] = useState(0)
  useEffect(() => {
    if (!perguntou) return
    const t = setTimeout(() => setPerguntou(0), 3500)
    return () => clearTimeout(t)
  }, [perguntou])
  return (
    <button
      className={className}
      data-certeza={!!perguntou}
      onClick={() => {
        if (!perguntou) return setPerguntou(Date.now())
        // Toque duplo sem querer não confirma.
        if (Date.now() - perguntou < 350) return
        setPerguntou(0)
        acao()
      }}
    >
      {perguntou ? certeza : nome}
    </button>
  )
}

const SITUACAO = { desligada: 'Só neste aparelho', ligando: 'Conectando…', aoVivo: 'Ao vivo', semRede: 'Sem conexão. Seus pontos estão guardados' }

export function Convite({ sala, situacao }: { sala: Sala; situacao: keyof typeof SITUACAO }) {
  const [aberto, setAberto] = useState(false)
  const [copiou, setCopiou] = useState(false)
  const endereco = `${location.origin}${location.pathname}#sala=${sala.codigo}`
  const qr = useMemo(() => {
    const q = qrcode(0, 'M')
    q.addData(endereco)
    q.make()
    const n = q.getModuleCount()
    let d = ''
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`
    return { n, d }
  }, [endereco])
  const mandar = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: 'Placar ao vivo', url: endereco })
      await navigator.clipboard.writeText(endereco)
      setCopiou(true)
      setTimeout(() => setCopiou(false), 2500)
    } catch {
      // a pessoa desistiu, ou o navegador não deixa: o código está na tela
    }
  }
  return (
    <>
      <button
        className="ao-vivo"
        aria-label={situacao === 'desligada' ? 'Convidar outro aparelho' : undefined}
        data-situacao={situacao}
        onClick={() => {
          lembrarAoVivo(sala.codigo)
          sala.ligar()
          setAberto(true)
        }}
      >
        <i />
        {situacao === 'desligada' ? 'Convidar' : situacao === 'semRede' ? 'Sem conexão' : SITUACAO[situacao]}
      </button>
      {aberto && (
        <Folha titulo="Placar ao vivo" fechar={() => setAberto(false)}>
          <p>Abra a câmera do outro celular aqui. Quem entrar vê o placar e também marca pontos.</p>
          <svg className="qr" viewBox={`-3 -3 ${qr.n + 6} ${qr.n + 6}`} role="img" aria-label="Código QR do placar" shapeRendering="crispEdges">
            <rect x="-3" y="-3" width={qr.n + 6} height={qr.n + 6} fill="#fff" />
            <path d={qr.d} fill="#1b1230" />
          </svg>
          <p className="codigo">
            <small>ou digite o código</small>
            <b>{mostrarCodigo(sala.codigo)}</b>
          </p>
          <button className="forte" onClick={mandar}>
            {copiou ? 'Link copiado' : 'Mandar o link'}
          </button>
          <p className="situacao" role="status" data-situacao={situacao}>
            <i /> {SITUACAO[situacao]}
          </p>
          <p className="miudo">Só quem tem o código entra. Na internet, a cópia fica cifrada e some 3 dias depois da última mudança. Neste aparelho ela continua.</p>
        </Folha>
      )}
    </>
  )
}

export function Entrar({ entrar, jogo }: { entrar: (codigo: string) => void; jogo?: 'S' | 'P' }) {
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  return (
    <form
      className="entrar"
      onSubmit={(e) => {
        e.preventDefault()
        const c = limparCodigo(texto)
        if (!c) return setErro('O código tem 8 letras e números. Confira na tela do outro aparelho.')
        if (jogo && c[0] !== jogo) return setErro('Este código é de outro jogo. Entre pela tela inicial.')
        setErro('')
        entrar(c)
      }}
    >
      <label>
        Já tem um código?
        <input value={texto} onChange={(e) => setTexto(e.target.value.toUpperCase())} placeholder="ABCD 2345" maxLength={11} autoCapitalize="characters" autoComplete="off" spellCheck={false} />
      </label>
      <button>Entrar</button>
      {erro && <p role="alert">{erro}</p>}
    </form>
  )
}

export function Continuar({ jogo, abrir }: { jogo: 'S' | 'P'; abrir: (codigo: string) => void }) {
  const codigo = ultimaSala(jogo)
  const doc = codigo && salaDe(codigo).doc
  if (!codigo || !doc || !equipes(doc).length) return null
  return (
    <button className="continuar" onClick={() => abrir(codigo)}>
      <small>Continuar de onde parou</small>
      {equipes(doc)
        .map((e) => `${e.nome} ${total(doc, partidaDe(doc), e.id)}`)
        .join(', ')}
    </button>
  )
}

/** Entrou pelo código e a cópia ainda não chegou. */
export function Procurando({ codigo, situacao, desistir }: { codigo: string; situacao: string; desistir: () => void }) {
  const [demorou, setDemorou] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setDemorou(true), 9000)
    return () => clearTimeout(t)
  }, [])
  return (
    <section className="procurando">
      <h2>Procurando o placar {mostrarCodigo(codigo)}</h2>
      <p>{situacao === 'semRede' ? 'Sem conexão com a internet.' : demorou ? 'Ainda não achei. Confira o código e deixe o placar aberto no aparelho que convidou.' : 'Leva uns segundos.'}</p>
      <button onClick={desistir}>Voltar</button>
    </section>
  )
}

export function Tabela({ doc, rodadas }: { doc: Doc; rodadas?: string[] }) {
  const partida = partidaDe(doc)
  const n = rodadas?.length ?? quantasRodadas(doc, partida)
  const agora = ler(doc, `rodada/${partida}`, 0)
  const frente = lideres(doc, partida)
  return (
    <div className="tabela">
      <table>
        <thead>
          <tr>
            <th scope="col">Rodada</th>
            {Array.from({ length: n }, (_, r) => (
              <th scope="col" key={r} data-agora={r === agora}>
                {rodadas?.[r] ?? r + 1}
              </th>
            ))}
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {equipes(doc).map((e) => (
            <tr key={e.id} data-frente={frente.includes(e.id)}>
              <th scope="row" style={{ ['--equipe' as string]: e.cor }}>
                {e.nome}
              </th>
              {Array.from({ length: n }, (_, r) => {
                const q = pontos(doc, partida, r, e.id)
                return (
                  <td key={r} data-agora={r === agora}>
                    {q || r <= agora ? q : '·'}
                  </td>
                )
              })}
              <td className="total">{total(doc, partida, e.id)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Equipes({ sala, doc, chama }: { sala: Sala; doc: Doc; chama: string }) {
  const es = equipes(doc)
  const partida = partidaDe(doc)
  return (
    <div className="editar-equipes">
      {es.map((e) => (
        <div key={e.id}>
          <i style={{ background: e.cor }} />
          <input aria-label={`Nome: ${e.nome}`} defaultValue={e.nome} maxLength={18} onBlur={(ev) => ev.target.value.trim() && ev.target.value !== e.nome && sala.escrever({ [`eq/${e.id}`]: { nome: ev.target.value.trim(), cor: e.cor, ordem: e.ordem } })} />
          {es.length > 2 && <Confirmar nome="Tirar" certeza={total(doc, partida, e.id) ? 'Perde os pontos?' : 'Tirar mesmo?'} acao={() => sala.escrever({ [`eq/${e.id}`]: null })} />}
        </div>
      ))}
      {es.length < MAXIMO && (
        <button
          onClick={() => {
            const ordem = Math.max(...es.map((e) => e.ordem)) + 1
            const cor = CORES.find((c) => !es.some((e) => e.cor === c)) ?? CORES[0]
            sala.escrever({ [`eq/${ordem}-${aparelho}`]: { nome: `${chama} ${es.length + 1}`, cor, ordem } })
          }}
        >
          + {chama}
        </button>
      )}
    </div>
  )
}

export const textoDeVitorias = (doc: Doc, id: string) => {
  const v = vitorias(doc, id)
  return v ? `${v} ${v === 1 ? 'vitória' : 'vitórias'}` : ''
}
