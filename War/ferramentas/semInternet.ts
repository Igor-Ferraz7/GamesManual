import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

/** `nome` separa os arquivos guardados de cada site: todos moram no mesmo endereço.
 * Depois de montar o site, grava um service worker com a lista de todos os arquivos. */
export function semInternet(nome = 'war2'): Plugin {
  let pasta = ''
  let base = '/'
  return {
    name: 'sem-internet',
    apply: 'build',
    configResolved(c) {
      pasta = c.build.outDir
      base = c.base
    },
    closeBundle() {
      const arquivos = readdirSync(pasta, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) => join(f.parentPath, f.name).slice(pasta.length + 1).replaceAll('\\', '/'))
        .sort()
      const soma = createHash('sha256')
      for (const a of arquivos) soma.update(a).update(readFileSync(join(pasta, a)))
      const versao = soma.digest('hex').slice(0, 12)
      writeFileSync(
        join(pasta, 'sw.js'),
        `const VERSAO = '${nome}-${versao}'
const BASE = ${JSON.stringify(base)}
const ARQUIVOS = ${JSON.stringify(arquivos)}

self.addEventListener('install', (e) =>
  e.waitUntil(
    caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(BASE + a, { cache: 'reload' })))),
  ),
)

self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('${nome}-') && k !== VERSAO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
)

// A versão nova só entra quando a pessoa toca em "atualizar" ou fecha o guia.
self.addEventListener('message', (e) => e.data === 'atualizar' && self.skipWaiting())

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return
  const caminho = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname
  e.respondWith(
    caches.open(VERSAO).then((c) => c.match(caminho, { ignoreSearch: true })).then((r) => r ?? fetch(e.request)),
  )
})
`,
      )
    },
  }
}
