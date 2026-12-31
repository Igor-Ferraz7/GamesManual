// O mínimo de MQTT 5 para avisar os outros aparelhos: conectar, assinar um tópico e deixar a última mensagem guardada.
const texto = new TextEncoder()

const tamanho = (n: number) => {
  const r: number[] = []
  do {
    const resto = n % 128
    n = Math.floor(n / 128)
    r.push(n ? resto | 128 : resto)
  } while (n)
  return r
}
const u16 = (n: number) => [n >> 8, n & 255]
const u32 = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
const cadeia = (s: string) => {
  const b = texto.encode(s)
  return [...u16(b.length), ...b]
}
const pacote = (tipo: number, corpo: Iterable<number>) => {
  const c = Uint8Array.from(corpo)
  const cabeca = [tipo, ...tamanho(c.length)]
  const r = new Uint8Array(cabeca.length + c.length)
  r.set(cabeca)
  r.set(c, cabeca.length)
  return r
}

export const PULSO = 30
export const conectar = (cliente: string) => pacote(0x10, [...cadeia('MQTT'), 5, 2, ...u16(PULSO), 0, ...cadeia(cliente)])
/** 4 = não me devolva o que eu mesmo mandei. */
export const assinar = (topico: string) => pacote(0x82, [...u16(1), 0, ...cadeia(topico), 4])
/** Fica guardada por `segundos` para quem chegar depois. */
export const publicar = (topico: string, dados: Uint8Array, segundos: number) => pacote(0x31, [...cadeia(topico), 5, 2, ...u32(segundos), ...dados])
export const pulso = () => pacote(0xc0, [])

export type Pacote = { tipo: number; corpo: Uint8Array }

/** Junta os pedaços que chegam e devolve os pacotes completos. */
export function leitor() {
  let sobra = new Uint8Array(0)
  return (novo: Uint8Array): Pacote[] => {
    const tudo = new Uint8Array(sobra.length + novo.length)
    tudo.set(sobra)
    tudo.set(novo, sobra.length)
    const r: Pacote[] = []
    let i = 0
    while (i < tudo.length) {
      let n = 0
      let peso = 1
      let j = i + 1
      for (;;) {
        if (j >= tudo.length) return (sobra = tudo.slice(i)), r
        n += (tudo[j] & 127) * peso
        peso *= 128
        if (!(tudo[j++] & 128)) break
        if (j - i > 5) throw new Error('pacote inválido')
      }
      if (j + n > tudo.length) break
      r.push({ tipo: tudo[i], corpo: tudo.slice(j, j + n) })
      i = j + n
    }
    sobra = tudo.slice(i)
    return r
  }
}

/** O conteúdo de uma mensagem recebida (QoS 0). */
export function conteudo({ corpo }: Pacote): Uint8Array {
  let i = 2 + (corpo[0] << 8) + corpo[1]
  let props = 0
  let peso = 1
  for (;;) {
    props += (corpo[i] & 127) * peso
    peso *= 128
    if (!(corpo[i++] & 128)) break
  }
  return corpo.slice(i + props)
}

export const ACEITOU = 0x20
export const ASSINOU = 0x90
export const MENSAGEM = 0x30
