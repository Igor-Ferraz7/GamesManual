// O armazenamento pode estar bloqueado (aba anônima, por exemplo). O site segue sem ele.
export function ler(chave: string): string | null {
  try {
    return localStorage.getItem(`war2:${chave}`)
  } catch {
    return null
  }
}

export function gravar(chave: string, valor: string) {
  try {
    localStorage.setItem(`war2:${chave}`, valor)
  } catch {
    // sem armazenamento, sem lembrança
  }
}
