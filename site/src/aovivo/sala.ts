// Uma sala é um placar compartilhado por um código. Sem conta e sem servidor nosso: os aparelhos trocam a
// cópia cifrada por dois serviços públicos de mensagens. Se um cair, o outro segura; só o HiveMQ guarda a última
// cópia para quem chega com todos os outros fechados. Sem internet, vale a cópia deste aparelho.
import { conferir, escrever, juntar, temNovidade, type Doc, type Valor } from './documento'
import { ACEITOU, ASSINOU, assinar, conectar, conteudo, leitor, MENSAGEM, publicar, PULSO, pulso } from './mqtt'

const SERVICOS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt']
const GUARDADA_POR = 3 * 24 * 3600

// Sem 0, O, 1, I e L: dá para ditar em voz alta.
const LETRAS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const sortear = (n: number) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => LETRAS[x % LETRAS.length]).join('')
/** A primeira letra diz de que jogo é a sala. */
export const novoCodigo = (jogo: 'S' | 'P') => jogo + sortear(7)
export function limparCodigo(s: string): string | null {
  const c = s.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return /^[SP]/.test(c) && c.length === 8 && [...c].every((l) => LETRAS.includes(l)) ? c : null
}
export const mostrarCodigo = (c: string) => `${c.slice(0, 4)} ${c.slice(4)}`

const guardar = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    // sem armazenamento, o placar vive só enquanto a página está aberta
  }
}
const pegar = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}

export const aparelho = (() => {
  const meu = pegar('jogos:aparelho') ?? sortear(6)
  guardar('jogos:aparelho', meu)
  return meu
})()

export type Situacao = 'desligada' | 'ligando' | 'aoVivo' | 'semRede'
/** `fora` é a última cópia que se sabe estar neste serviço. */
type Conexao = { fora: Doc; ws: WebSocket | null; pronta: boolean; tentativas: number; espera?: ReturnType<typeof setTimeout>; bate?: ReturnType<typeof setInterval>; ouviu: number }

async function segredos(codigo: string) {
  const b = (s: string) => new TextEncoder().encode(s)
  const base = await crypto.subtle.importKey('raw', b(codigo), 'PBKDF2', false, ['deriveBits'])
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: b('gamesmanual placar'), iterations: 100000 }, base, 384))
  const chave = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt'])
  return { chave, topico: `gamesmanual/placar/1/${Array.from(bits.slice(32), (x) => x.toString(16).padStart(2, '0')).join('')}` }
}

export class Sala {
  doc: Doc
  situacao: Situacao = 'desligada'
  private ouvintes = new Set<() => void>()
  private conexoes: Conexao[] = []
  private segredo?: ReturnType<typeof segredos>
  private envio?: ReturnType<typeof setTimeout>
  private foto: { doc: Doc; situacao: Situacao }

  constructor(readonly codigo: string) {
    let doc: Doc | null = null
    try {
      doc = conferir(JSON.parse(pegar(`jogos:sala:${codigo}`) ?? 'null'))
    } catch {
      // cópia estragada: começa vazia
    }
    this.doc = doc ?? {}
    this.foto = { doc: this.doc, situacao: this.situacao }
    // Outra aba deste aparelho mexeu.
    addEventListener('storage', (e) => {
      if (e.key !== `jogos:sala:${codigo}` || !e.newValue) return
      try {
        this.receber(conferir(JSON.parse(e.newValue)))
      } catch {
        // ignora
      }
    })
  }

  ver = () => this.foto
  assinar = (f: () => void) => {
    this.ouvintes.add(f)
    return () => void this.ouvintes.delete(f)
  }
  private avisar() {
    this.foto = { doc: this.doc, situacao: this.situacao }
    this.ouvintes.forEach((f) => f())
  }

  mudar(f: (d: Doc) => Doc) {
    this.doc = f(this.doc)
    guardar(`jogos:sala:${this.codigo}`, JSON.stringify(this.doc))
    this.avisar()
    this.enviarEm(120)
  }
  escrever = (m: Record<string, Valor>) => this.mudar((d) => escrever(d, m, aparelho))

  private receber(d: Doc | null, por?: Conexao) {
    if (!d) return
    if (por) por.fora = d
    const junto = juntar(this.doc, d)
    if (junto !== this.doc) {
      this.doc = junto
      guardar(`jogos:sala:${this.codigo}`, JSON.stringify(junto))
      this.avisar()
    }
    // Falta algo em um dos serviços: manda a completa. O tempo sorteado evita todos falarem juntos.
    if (this.conexoes.some((c) => this.falta(c))) this.enviarEm(300 + Math.random() * 900)
  }

  // Rede
  private falta = (c: Conexao) => c.pronta && temNovidade(this.doc, c.fora)
  ligar() {
    if (this.conexoes.length) return
    this.situacao = 'ligando'
    this.avisar()
    this.segredo ??= segredos(this.codigo)
    this.conexoes = SERVICOS.map(() => ({ fora: {}, ws: null, pronta: false, tentativas: 0, ouviu: 0 }))
    this.conexoes.forEach((_, i) => this.abrir(i))
    addEventListener('online', this.acordar)
    document.addEventListener('visibilitychange', this.acordar)
  }
  desligar() {
    removeEventListener('online', this.acordar)
    document.removeEventListener('visibilitychange', this.acordar)
    const cs = this.conexoes
    this.conexoes = []
    for (const c of cs) {
      clearTimeout(c.espera)
      clearInterval(c.bate)
      c.ws?.close()
    }
    this.situacao = 'desligada'
    this.avisar()
  }
  /** O celular apagou a tela ou trocou de rede: a conexão pode ter morrido em silêncio. */
  private acordar = () => {
    // Saindo da tela: manda já o que estava esperando a vez.
    if (document.visibilityState !== 'visible') return void this.enviar()
    this.conexoes.forEach((c, i) => {
      if (c.pronta && Date.now() - c.ouviu < PULSO * 1000) return void c.ws?.send(pulso())
      clearTimeout(c.espera)
      c.tentativas = 0
      this.abrir(i)
    })
  }

  private async abrir(i: number) {
    const c = this.conexoes[i]
    if (!c) return
    const velho = c.ws
    c.ws = null
    c.pronta = false
    clearInterval(c.bate)
    velho?.close()
    const { topico } = await this.segredo!
    if (this.conexoes[i] !== c || c.ws) return
    let ws: WebSocket
    try {
      ws = new WebSocket(SERVICOS[i], 'mqtt')
    } catch {
      return
    }
    c.ws = ws
    c.fora = {}
    ws.binaryType = 'arraybuffer'
    const ler = leitor()
    const caiu = () => {
      if (c.ws !== ws) return
      c.ws = null
      c.pronta = false
      clearInterval(c.bate)
      this.medir()
      c.espera = setTimeout(() => this.abrir(i), Math.min(15000, 1000 * 2 ** c.tentativas++))
    }
    const demora = setTimeout(() => !c.pronta && (ws.close(), caiu()), 12000)
    ws.onopen = () => ws.send(conectar(`gm-${aparelho}-${sortear(5)}`))
    ws.onclose = ws.onerror = () => (clearTimeout(demora), caiu())
    ws.onmessage = async (m) => {
      if (c.ws !== ws) return
      c.ouviu = Date.now()
      try {
        for (const p of ler(new Uint8Array(m.data as ArrayBuffer))) {
          const tipo = p.tipo & 0xf0
          if (tipo === ACEITOU) {
            if (p.corpo[1]) return ws.close()
            ws.send(assinar(topico))
          } else if (tipo === ASSINOU) {
            c.pronta = true
            c.tentativas = 0
            clearTimeout(demora)
            c.bate = setInterval(() => {
              if (Date.now() - c.ouviu > PULSO * 2500) return ws.close()
              ws.send(pulso())
            }, PULSO * 700)
            this.medir()
            // Dá tempo de chegar a cópia guardada, e só então manda o que faltar.
            setTimeout(() => this.enviar(), 1200)
          } else if (tipo === MENSAGEM) this.receber(await this.abrirCarta(conteudo(p)), c)
        }
      } catch {
        ws.close()
      }
    }
  }

  private medir() {
    if (!this.conexoes.length) return
    const nova: Situacao = this.conexoes.some((c) => c.pronta) ? 'aoVivo' : this.conexoes.some((c) => c.tentativas > 1) ? 'semRede' : 'ligando'
    if (nova === this.situacao) return
    this.situacao = nova
    this.avisar()
  }

  private enviarEm(ms: number) {
    if (!this.conexoes.length) return
    clearTimeout(this.envio)
    this.envio = setTimeout(() => this.enviar(), ms)
  }
  private async enviar() {
    if (!this.conexoes.some(this.falta)) return
    const enviado = this.doc
    const { chave, topico } = await this.segredo!
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const cifra = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, new TextEncoder().encode(JSON.stringify(enviado))))
    const carta = new Uint8Array(12 + cifra.length)
    carta.set(iv)
    carta.set(cifra, 12)
    const p = publicar(topico, carta, GUARDADA_POR)
    for (const c of this.conexoes) {
      if (!c.pronta || c.ws?.readyState !== 1 || !temNovidade(enviado, c.fora)) continue
      c.ws.send(p)
      c.fora = juntar(c.fora, enviado)
    }
  }
  private async abrirCarta(carta: Uint8Array): Promise<Doc | null> {
    try {
      const { chave } = await this.segredo!
      const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: carta.slice(0, 12) }, chave, carta.slice(12))
      return conferir(JSON.parse(new TextDecoder().decode(claro)))
    } catch {
      return null // lixo de outra pessoa no mesmo tópico
    }
  }
}

const abertas = new Map<string, Sala>()
export function salaDe(codigo: string) {
  let s = abertas.get(codigo)
  if (!s) abertas.set(codigo, (s = new Sala(codigo)))
  return s
}
