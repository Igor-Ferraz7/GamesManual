// Gera os PNG do ícone a partir do SVG: node testes/icones.mjs
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
const b = await chromium.launch()
const svg = readFileSync('public/icone.svg', 'utf8')
for (const n of [180, 192, 512]) {
  const p = await b.newPage({ viewport: { width: n, height: n } })
  await p.setContent(`<style>*{margin:0;display:block}</style>${svg.replace('<svg', `<svg width="${n}" height="${n}"`)}`)
  await p.screenshot({ path: `public/icone-${n}.png` })
}
await b.close()
