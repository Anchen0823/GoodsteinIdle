// Emit a service worker with a content-addressed manifest, after Vite has
// finished writing its assets. No runtime dependency on a CDN or a backend.
import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { sep } from 'node:path'

const files = (await readdir('dist', { recursive: true }))
  .map(f => f.split(sep).join('/'))
  .filter(f => /\.(js|css|html|svg|webp|png|woff2?|lean|webmanifest|txt)$/.test(f) && f !== 'sw.js')
  .sort()
const source = await readFile('scripts/worker.js', 'utf8')
const version = createHash('sha256').update(source)
for (const f of files) version.update(f).update(await readFile('dist/' + f))
const worker = source.replace('__RELEASE__', version.digest('hex').slice(0, 16))
  .replace('[/*__ASSETS__*/]', JSON.stringify(files))
await writeFile('dist/sw.js', worker)
console.log('Offline assets:', files.length)
