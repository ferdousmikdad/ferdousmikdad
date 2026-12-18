// Builds assets/banner.svg from the live ferdousmikdad.com, using the same
// season and time-of-day rules as the site's footer scene. Run hourly by
// .github/workflows/banner.yml. Times are Dhaka time (UTC+6).
import { writeFileSync } from 'node:fs'

const SITE = 'https://ferdousmikdad.com'

const SEASONS = {
  grishmo: { name: 'Grishmo', sub: 'summer', accent: '#e0893a', sky: { day: '#ecece3', afternoon: '#f4c9a4', night: '#22364f' } },
  borsha: { name: 'Borsha', sub: 'monsoon', accent: '#5fb0b2', sky: { day: '#bdcdd5', afternoon: '#c49f7f', night: '#1f324b' } },
  shorot: { name: 'Shorot', sub: 'early autumn', accent: '#9fc6e0', sky: { day: '#abdcf5', afternoon: '#facc9d', night: '#22354e' } },
  hemonto: { name: 'Hemonto', sub: 'late autumn', accent: '#e0a43a', sky: { day: '#ebe5d7', afternoon: '#f0cca9', night: '#23364f' } },
  sheet: { name: 'Sheet', sub: 'winter', accent: '#b8c6d1', sky: { day: '#ebece9', afternoon: '#f3d0a9', night: '#394860' } },
  boshonto: { name: 'Boshonto', sub: 'spring', accent: '#ef5a3c', sky: { day: '#d7f0f5', afternoon: '#f2bd96', night: '#24374c' } },
}

// Same rules as the site's script.
const seasonOf = (md) =>
  md >= 414 && md <= 614 ? 'grishmo'
  : md >= 615 && md <= 815 ? 'borsha'
  : md >= 816 && md <= 1015 ? 'shorot'
  : md >= 1016 && md <= 1213 ? 'hemonto'
  : md >= 1214 || md <= 213 ? 'sheet'
  : 'boshonto'
const timeOf = (h) => (h >= 6 && h < 15 ? 'day' : h >= 15 && h < 18.5 ? 'afternoon' : 'night')

// BANNER_AT (an ISO time such as 2026-07-01T20:00:00+06:00) previews another moment.
const now = process.env.BANNER_AT ? new Date(process.env.BANNER_AT) : new Date()
const dhaka = new Date(now.getTime() + 6 * 3600 * 1000) // read with the UTC getters
const season = seasonOf((dhaka.getUTCMonth() + 1) * 100 + dhaka.getUTCDate())
const time = timeOf(dhaka.getUTCHours() + dhaka.getUTCMinutes() / 60)
const { name, sub, accent, sky: skies } = SEASONS[season]
const sky = skies[time]

const get = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url} -> ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}
const dataUri = (buf, type) => `data:${type};base64,${buf.toString('base64')}`

const [scene, head, clipio, seerah] = await Promise.all([
  get(`${SITE}/seasons/${season}/${time}-sm.webp`),
  get(`${SITE}/mikdad-head.svg`),
  get('https://clipio.pro/assets/icon.svg'),
  get('https://seerahforkids.com/brand/favicon.svg'),
])

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const dark = lum(sky) < 0.45
const ink = dark ? '#f3ebdc' : '#2a2016'
const soft = dark ? '#cfc8b9' : '#4a463f'
const cardFill = dark ? 'rgba(18,28,46,0.72)' : 'rgba(255,255,255,0.80)'
const cardLine = dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.08)'

const caption = `${name} · ${sub} · ${time} in Dhaka`

const serif = "Newsreader, 'Iowan Old Style', Georgia, 'Times New Roman', serif"
const sans = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"

const card = (y, icon, title, line) => `
  <rect x="40" y="${y}" width="372" height="68" rx="14" fill="${cardFill}" stroke="${cardLine}"/>
  <image href="${icon}" x="56" y="${y + 14}" width="40" height="40"/>
  <text x="108" y="${y + 31}" font-family="${serif}" font-size="20" fill="${ink}">${title}</text>
  <text x="108" y="${y + 52}" font-family="${sans}" font-size="12.5" fill="${soft}">${line}</text>`

const leaf = (x, delay, dur) =>
  `<g transform="translate(${x} 0)"><path class="leaf" style="animation-delay:${delay}s;animation-duration:${dur}s" d="M0 0 C6 2 8 9 3 14 C-2 9 -3 4 0 0Z" fill="${accent}"/></g>`

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="500" viewBox="0 0 900 500" role="img" aria-label="Ferdous Mikdad, founder of Clipio and Seerah for Kids. Scene: ${sub} ${time} in Bangladesh.">
  <defs>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${sky}" stop-opacity="1"/>
      <stop offset="0.28" stop-color="${sky}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="round"><rect width="900" height="500" rx="18"/></clipPath>
  </defs>
  <style>
    .leaf { opacity: 0; animation: fall linear infinite; }
    @keyframes fall { 0% { transform: translate(0,-20px) rotate(0); opacity: 0 } 15% { opacity: .8 } 85% { opacity: .6 } 100% { transform: translate(-60px,300px) rotate(260deg); opacity: 0 } }
    @media (prefers-reduced-motion: reduce) { .leaf { animation: none; } }
  </style>
  <g clip-path="url(#round)">
    <rect width="900" height="500" fill="${sky}"/>
    <image href="${dataUri(scene, 'image/webp')}" x="0" y="118" width="900" height="382" preserveAspectRatio="xMidYMid slice"/>
    <rect y="118" width="900" height="382" fill="url(#fade)"/>
    ${[[520, 0, 11], [610, 4, 13], [700, 2, 12], [790, 6, 10], [850, 1, 14]].map((a) => leaf(...a)).join('\n    ')}
    <image href="${dataUri(head, 'image/svg+xml')}" x="40" y="40" width="40" height="49"/>
    <text x="94" y="78" font-family="${serif}" font-size="38" fill="${ink}">Ferdous Mikdad</text>
    <text x="40" y="118" font-family="${sans}" font-size="13.5" fill="${soft}">Founder of Clipio and Seerah for Kids · Dhaka, Bangladesh</text>
    <text x="40" y="160" font-family="${serif}" font-size="19" fill="${ink}">I shape ideas and ship them with AI:</text>
    <text x="40" y="186" font-family="${serif}" font-size="19" fill="${ink}">I design the idea, direct the AI,</text>
    <text x="40" y="212" font-family="${serif}" font-size="19" fill="${ink}">and launch the product.</text>
    ${card(250, dataUri(clipio, 'image/svg+xml'), 'Clipio', 'Screenshots, screen recording and GIFs')}
    ${card(330, dataUri(seerah, 'image/svg+xml'), 'Seerah for Kids', 'Walk through Makkah and learn the Sirah')}
    <rect x="${868 - caption.length * 6.4 - 24}" y="456" width="${caption.length * 6.4 + 24}" height="26" rx="13" fill="${cardFill}" stroke="${cardLine}"/>
    <text x="856" y="473" text-anchor="end" font-family="${sans}" font-size="12" fill="${soft}">${caption}</text>
  </g>
</svg>
`

writeFileSync(new URL('../assets/banner.svg', import.meta.url), svg)
console.log(`Banner: ${season} / ${time} (${(svg.length / 1024).toFixed(0)} KB)`)
