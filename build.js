'use strict'
// node build.js --web で公開用のURLを更新。オプションなしなら単体HTMLも作る。
const { readFileSync, writeFileSync } = require('node:fs')
const { createHash } = require('node:crypto')
const path = require('node:path')
const read = file => readFileSync(path.join(__dirname, file), 'utf8')

// 公開版では変更したファイルだけURLを変え、単体版では元のパスで読み込む。
const source = read('index.html')
const resource = /(src|href)="([\w./-]+\.(?:js|css))(?:\?v=[a-f0-9]+)?"/g
const web = source.replace(resource, (_, attr, file) => {
  const version = createHash('sha256').update(read(file).replace(/\r\n/g, '\n')).digest('hex').slice(0, 12)
  return `${attr}="${file}?v=${version}"`
})
if (web !== source) writeFileSync(path.join(__dirname, 'index.html'), web)
if (process.argv.includes('--web')) process.exit(0)

const assets = new Map()
function inline(name) {
  if (!assets.has(name)) {
    const ext = path.extname(name)
    const type = ext === '.woff2' ? 'font/woff2' : ext === '.svg' ? 'image/svg+xml' : 'image/' + ext.slice(1)
    const bytes = readFileSync(path.join(__dirname, name)).toString('base64')
    assets.set(name, `data:${type};base64,${bytes}`)
  }
  return assets.get(name)
}
const scripts = []
const spriteURLs = new Set()
let html = source.replace(resource, '$1="$2"')
  .replace(/<script defer src="([^"]+)"><\/script>\s*/g, (tag, file) => {
    const code = read(file).replace(/(['"])(assets\/[\w.-]+)\1/g,(match, quote, name) => {
      spriteURLs.add(name)
      return `artwork[${JSON.stringify(name)}]`
    })
    scripts.push(`<script>\n${code}\n</script>`)
    return ''
  })
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${read('style.css')}\n</style>`)
  .replace(/assets\/[\w.-]+\.(png|webp|svg|woff2)/g, inline)
  .replace('</head>', () => `<!-- Mochiy Pop One\n${read('assets/MochiyPopOne-OFL.txt')}-->\n</head>`)

// アイコンごとに大きな文字列を挿入せず、1枚の画像を全マスで参照する。
const embedded = Object.fromEntries([...spriteURLs].map(key => [key,inline(key)]))
const init = `<script>
const artwork = {}
for (const [key, data] of Object.entries(${JSON.stringify(embedded)})) {
  const [info, body] = data.split(',')
  const bytes = Uint8Array.from(atob(body), c => c.charCodeAt(0))
  artwork[key] = URL.createObjectURL(new Blob([bytes], { type: info.split(';')[0].slice(5) }))
}
</script>`
html = html.replace('</body>', () => `${init}\n${scripts.join('\n')}\n</body>`)
const filename = 'GensoSkills.html'
writeFileSync(path.join(__dirname, filename),html)
console.log(`${filename} (${(Buffer.byteLength(html)/1024/1024).toFixed(1)} MB)`)
