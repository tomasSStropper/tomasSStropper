import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const usuario = 'tomasSStropper'
const salida = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'logros.svg')

const niveles = ['C', 'B', 'A', 'AA', 'AAA', 'S', 'SS', 'SSS']

const escalas = {
  commits: [1, 10, 100, 200, 500, 1000, 2000, 4000],
  prs: [1, 10, 20, 50, 100, 200, 500, 1000],
  repos: [1, 10, 20, 30, 35, 40, 45, 50],
  lenguajes: [1, 2, 3, 4, 5, 6, 8, 10],
  anios: [0, 1, 2, 3, 5, 7, 10, 15],
}

const letras = {
  S: ['.###.', '#...#', '#....', '.###.', '....#', '#...#', '.###.'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
}

const colores = { S: '#35e04a', A: '#5c76ff', B: '#d8d6d2', C: '#8a8884' }

async function api(ruta) {
  const r = await fetch('https://api.github.com/' + ruta, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'logros-perfil' },
  })
  if (!r.ok) throw new Error(ruta + ' respondió ' + r.status)
  return r.json()
}

function nivel(valor, escala) {
  let i = -1
  escala.forEach((minimo, k) => {
    if (valor >= minimo) i = k
  })
  const siguiente = i < escala.length - 1 ? escala[i + 1] : null
  const base = i >= 0 ? escala[i] : 0
  const avance = siguiente === null ? 1 : (valor - base) / (siguiente - base)
  return { rango: niveles[Math.max(i, 0)], siguiente, avance: Math.min(Math.max(avance, 0), 1) }
}

function puntos(rango, centroX, arriba, color) {
  const paso = 7
  const lado = 5
  const ancho = rango.length * 5 * paso + (rango.length - 1) * paso - (paso - lado)
  let x0 = centroX - ancho / 2
  let svg = ''
  for (const letra of rango) {
    letras[letra].forEach((fila, f) => {
      ;[...fila].forEach((celda, c) => {
        if (celda === '#') {
          svg += `<rect x="${(x0 + c * paso).toFixed(1)}" y="${arriba + f * paso}" width="${lado}" height="${lado}" rx="1" fill="${color}"/>`
        }
      })
    })
    x0 += 6 * paso
  }
  return svg
}

function tarjeta(indice, titulo, valor, texto, escala) {
  const ancho = 158
  const alto = 172
  const x = indice * (ancho + 10)
  const n = nivel(valor, escala)
  const color = colores[n.rango[0]]
  const pie = n.siguiente === null ? 'nivel máximo' : `siguiente: ${n.siguiente}`
  const barra = 110
  return `<g transform="translate(${x} 0)">
<rect x="0.5" y="0.5" width="${ancho - 1}" height="${alto - 1}" rx="14" fill="#050505" stroke="#2c2c2c"/>
<text x="${ancho / 2}" y="30" text-anchor="middle" font-size="11" letter-spacing="2" fill="#7d92ff">${titulo}</text>
${puntos(n.rango, ancho / 2, 48, color)}
<text x="${ancho / 2}" y="128" text-anchor="middle" font-size="22" font-weight="700" fill="#ecebe7">${texto}</text>
<text x="${ancho / 2}" y="146" text-anchor="middle" font-size="10" fill="#8a8884">${pie}</text>
<rect x="${(ancho - barra) / 2}" y="156" width="${barra}" height="3" rx="1.5" fill="#1d1d1d"/>
<rect x="${(ancho - barra) / 2}" y="156" width="${(barra * n.avance).toFixed(1)}" height="3" rx="1.5" fill="${color}"/>
</g>`
}

const perfil = await api('users/' + usuario)
const repos = await api('users/' + usuario + '/repos?per_page=100')
const commits = await api('search/commits?q=author:' + usuario)
const prs = await api('search/issues?q=author:' + usuario + '+type:pr')

const lenguajes = new Set(repos.map((r) => r.language).filter(Boolean)).size
const anios = (Date.now() - new Date(perfil.created_at).getTime()) / (365.25 * 24 * 3600 * 1000)

const datos = [
  ['COMMITS', commits.total_count, String(commits.total_count), escalas.commits],
  ['PULL REQUESTS', prs.total_count, String(prs.total_count), escalas.prs],
  ['REPOSITORIOS', perfil.public_repos, String(perfil.public_repos), escalas.repos],
  ['LENGUAJES', lenguajes, String(lenguajes), escalas.lenguajes],
  ['AÑOS EN GITHUB', anios, anios.toFixed(1).replace('.', ','), escalas.anios],
]

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 830 172" width="830" height="172" role="img" aria-label="Logros en GitHub de ${usuario}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">
${datos.map((d, i) => tarjeta(i, ...d)).join('\n')}
</svg>
`

writeFileSync(salida, svg)
console.log(datos.map((d) => `${d[0]}: ${d[2]} (${nivel(d[1], d[3]).rango})`).join('\n'))
