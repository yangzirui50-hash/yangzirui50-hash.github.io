import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'

const root = process.argv[2] ?? 'dist'
const read = path => readFileSync(join(root, path))
const files = new Set(readdirSync(root, {recursive:true}).map(path => path.replaceAll('\\', '/')))
// Vite copies public/ verbatim, including unreferenced files. Check all
// output paths before packaging the Pages artifact, without reading secrets.
const privateName = /^(?:\.env(?:\..*)?|\.dev\.vars(?:\..*)?|\.npmrc|\.git|.*\.(?:key|pem|p12|pfx)|.*\.(?:db|sqlite3?)(?:-(?:wal|shm|journal))?)$/i
for (const file of files) {
  assert(!file.split('/').some(part => privateName.test(part)), 'Private file in release: ' + file)
}
import { createHash } from 'node:crypto'
// Only approved captures belong in this case study.
const characterPath = 'projects/qiaocheng/'
const captures = {
  "r134-10/clay-0.webp": "0cb35afa23914ebf0657a284b328d62d3cd4ef3fad853617a92e5bee5434ab7a",
  "r134-10/clay-1.webp": "78bea0fc55858c264d1562b520cbe7439d5a96d1623b0bef21c351e0481f1430",
  "r134-10/clay-2.webp": "eedcf967fee28693773fd0ec2a9545b8db3bd454a7db711c1abcb6ee4114e030",
  "r134-10/clay-3.webp": "9de68f3941b489f2aaf836cf428c205a089b232201cfca7fde72dce34bd2e80b",
  "r134-10/clay-4.webp": "2fa3b2a60deaab4ad4fa6813d2de418ad134ef52c14389be3dc85a7d07c30525",
  "r134-10/clay-5.webp": "3c426a29b7dbe33a82b275ca40a524842dd6d013d00cc1f7d12e9e823ee3adca",
  "r134-10/clay-6.webp": "ef4b5c309a166adf0bb3852d77e28a09eb693cdc33422f1d50be5b0710247766",
  "r134-10/clay-7.webp": "cc05c35906962f6904fa7901b235e98ea3075223b6d9fbe9bbe1007bb2abedda",
  "r134-10/clay-8.webp": "b417f59ea13ca9247f7e8a77b9da8dc53c9b58a671c48300a900d9f877686a3e",
  "r134-10/cover.webp": "10942887f40f698a8906bee7fac766d35c273ff229c6c309ec9801b1a5b71266",
  "r134-10/loose-0.webp": "c9e84e6d3cef76ac3a6c19a87015f9bf83af51d82a2be7450bdd3bf85361e1f9",
  "r134-10/loose-1.webp": "0b9b3d79c5650a535f1778a3b3bbaa53281006fcb5ed626926f00fea6ebd7e52",
  "r134-10/loose-2.webp": "97cb1ee933ccbf7e63742ebd0ac8d2be719bf2eac9fe1b26cb9d4874dfa19844",
  "r134-10/loose-3.webp": "86b741c702f108fd083ffb8d77c82a4453a14ca9ba49a5d8c25d37d77de36ed6",
  "r134-10/loose-4.webp": "a246a51517ba260b49a14f2c819e47db16801736f0ec1e59788c92d89a8de255",
  "r134-10/loose-5.webp": "7a63dd65814d86541a5ca8ec03e1f77b5d27cda3f08f491a3bbdef87e40624a2",
  "r134-10/loose-6.webp": "9f1e848213fa5eced9c2853cf2b9e4835efa959a1806fcbebbdb8264786748cd",
  "r134-10/loose-7.webp": "168f9c117025ff894e408a52cacf17958d808ea0673229c77a5887c56e44b3d3",
  "r134-10/loose-8.webp": "1d8b35e7ff4bcc57d2aeb2ce5ce6f76bd53d422ac1c9bad31bd416ddd2d07fb4",
  "r134-10/motion.mp4": "6169b7a955b8aa26d0e920e1d5a8b704d27bdce98ff8f30ac5bab0128c07e53a",
  "r134-10/tied-0.webp": "dfee887c67bc30def20509ea0e9884bf7e75fa1843cadfd9c07ecd6ea366a880",
  "r134-10/tied-1.webp": "b1eb099fd0d65d9681228521ad850ae31876cd4b551544e818cc31c980042a52",
  "r134-10/tied-2.webp": "8518c16971a906fad44302321316f69965324bdbf7b50e9c54f5e0e8dcc8e21a",
  "r134-10/tied-3.webp": "f695626ba4ac9fd57344053c1fbcc43fe06c96e78148459d324cc0a9050b4052",
  "r134-10/tied-4.webp": "d8530e8656d9033aa9bc8854cc2db4566c79831d5772154fb582281f2cfb87ea",
  "r134-10/tied-5.webp": "e748e4aa44946902171b6de1e6e155c1f1fd9e2e6a54c04cfc8898e435c4e532",
  "r134-10/tied-6.webp": "d3ccb20ab88e3a9d63e1043921cc2e8d840b4604c64200031464c8d02e86293f",
  "r134-10/tied-7.webp": "794a003dfaaa43ca1acf3a3b996871ff7988ff488c658e106ac3d2c415642dbe",
  "r134-10/tied-8.webp": "53a1dde638f34d9a2cd865ea22438bca736e7f59470c7c84424d23ed272f4a5e"
}
const allowed = new Set(['r134-10', 'index.html', 'portrait.css', 'portrait.js', ...Object.keys(captures)])
for (const file of files) {
  if (file.startsWith(characterPath)) assert(allowed.has(file.slice(characterPath.length)), 'Unexpected character file: ' + file)
}
for (const file of allowed) assert(files.has(characterPath + file), 'Missing character file: ' + file)
for (const [file, hash] of Object.entries(captures)) {
  assert.equal(createHash('sha256').update(read(characterPath + file)).digest('hex'), hash, 'Unapproved capture: ' + file)
}
const html = read('index.html').toString()
const urls = new Set()
const entry = html.match(/<script\b[^>]*\ssrc="\.?\/(assets\/index-[^"]+\.js)"/)?.[1]
assert(entry, 'The production entry module is missing')
assert.match(html, /<main class="static-folio">/, 'The static fallback is missing')
assert(!html.includes('@import') && html.includes('.hero-edition'), 'First-view styles must be inline')
const sheet = html.match(/<link data-portfolio rel="stylesheet"[^>]*href="([^"]+)"/)
assert(sheet && sheet.index > html.indexOf('</main>'), 'The static first view must precede the app stylesheet')
assert(html.includes('rel="preload" as="style" crossorigin href="' + sheet[1] + '"'), 'Start the stylesheet in the head')
assert.match(html, /href="\/media\/Zane-Yang-Portfolio\.pdf"/, 'The fallback must offer the PDF')

for (const file of files) {
  if (!/\.(html|js|css)$/.test(file)) continue
  const source = read(file).toString()
  const base = new URL(file, 'https://build.invalid/')
  // Vite emits bare relative filenames inside new URL() for module workers.
  for (const match of source.matchAll(/["'(]((?:\.\/|(?:phase|flux)Worker-)[\w.-]+\.js|[./]*?(?:assets|fonts|media)\/[\w./-]+\.(?:woff2|pdf|jpg|png|webp|mp4|glb|bin|hdr|js|css))(?=["')?#])/g)) {
    urls.add(new URL(match[1], base).pathname.slice(1))
  }
}
// Models, lighting, and themed images have runtime-composed URLs.
for (const tone of ['ion', 'solar']) {
  for (const suffix of ['.webp', '-thumb.webp']) urls.add('media/palette-lab/' + tone + suffix)
  for (const name of ['iris', 'vesper']) {
    for (const angle of ['front', 'side']) urls.add('media/' + name + '-' + tone + '-' + angle + '.webp')
  }
  for (const model of ['fold', 'flow']) urls.add('media/exhibit-' + model + '-' + tone + '-thumb.webp')
  for (const scene of ['home', 'gallery', 'projects']) {
    const edges = scene === 'gallery' ? [640, 641] : [720, 721]
    for (const width of [390, 768, 1440, ...edges]) {
      urls.add(`media/studies/${scene}-${tone}-${width}.webp`)
    }
  }
  urls.add('media/phase-' + tone + '-studio.hdr')
  urls.add('media/iris-' + tone + '-front-small.webp')
}
urls.add('media/zy-parallax-cover.jpg')

// The case study chooses its media at runtime. Validate every rendition,
// including the mobile film and the unselected captions.
const dossier = 'projects/mtg-vault/'
for (const file of ['index.html','case.css','case.js','MTG-Vault-Zane-Yang.pdf','media/overview.webp','share.jpg']) {
  urls.add(dossier + file)
}
// Only the opening trio and the first comparison are present in the HTML.
const classic = dossier + 'media/classic/'
for (const number of [232, 83, 174, 39, 186, 47]) {
  urls.add(classic + 'lea-' + number + '.webp')
  urls.add(classic + 'lea-' + number + '-art.webp')
}
for (const print of ['lea-161', 'sta-42', 'lea-54', 'sta-15']) urls.add(classic + print + '.webp')
for (const asset of ['lea-39-thumb','lea-174-thumb','ema-49-art','3ed-274','eoe-132','eoc-79','eos-67']) {
  urls.add(classic + asset + '.webp')
}
for (const [key, cues] of Object.entries({brief:15,story:18,lesson:21,gallery:10,'brief-portrait':0})) {
  const base = dossier + 'media/' + key
  const movie = read(base + '.mp4')
  assert(movie.indexOf('moov') > 0 && movie.indexOf('moov') < movie.indexOf('mdat'), 'MP4 must be streamable: ' + key)
  urls.add(base + '.mp4')
  urls.add(base + '.webp')
  if (!cues) continue
  let timings
  for (const language of ['zh', 'en']) {
    const caption = base + '.' + language + '.vtt'
    urls.add(caption)
    const body = read(caption).toString()
    const stamps = body.split(/\r?\n/).filter(line => line.includes(' --> ')).map(line => line.split(/\s+/).slice(0,3).join(' '))
    assert(body.startsWith('WEBVTT') && stamps.length === cues, caption)
    if (timings) assert.deepEqual(stamps, timings, 'Subtitle languages out of sync: ' + key)
    timings = stamps
  }
}
// Older project sheets link to the full recording directly. Keep the asset
// available without adding a second tour to the current project page.
urls.add('media/mtg-vault-v1.2-demo.mp4')
urls.add('favicon.svg')
const signatures = { pdf:'%PDF-', webp:'RIFF', woff2:'wOF2', glb:'glTF', hdr:'#?' }

// The MP4 header alone also survives a partially copied movie.
function verifyMovie(data, url) {
  const boxes = new Set()
  for (let start = 0; start < data.length;) {
    assert(start + 8 <= data.length, 'Incomplete MP4 header: ' + url)
    const size = data.readUInt32BE(start)
    const bytes = size === 1 ? Number(data.readBigUInt64BE(start + 8)) : size || data.length - start
    assert(bytes >= (size === 1 ? 16 : 8) && bytes <= data.length - start, 'Truncated MP4: ' + url)
    boxes.add(data.toString('ascii', start + 4, start + 8))
    start += bytes
  }
  for (const type of ['ftyp', 'moov', 'mdat']) assert(boxes.has(type), 'Missing MP4 ' + type + ': ' + url)
}

for (const url of urls) {
  // Exact case matters on the published host even when testing on Windows.
  assert(files.has(url), 'Missing or misnamed resource: ' + url)
  const data = read(url)
  const ext = url.split('.').pop()
  assert(data.length, 'Empty resource: ' + url)
  const signature = signatures[ext]
  if (signature) assert.equal(data.toString('ascii', 0, signature.length), signature, url)
  if (ext === 'mp4') verifyMovie(data, url)
  if (ext === 'woff2') assert.equal(data.readUInt32BE(8), data.length, 'Truncated font: ' + url)
  if (ext === 'jpg') assert.equal(data.readUInt16BE(data.length - 2), 0xffd9, 'Truncated JPEG: ' + url)
  if (ext === 'webp') assert.equal(data.readUInt32LE(4) + 8, data.length, 'Truncated WebP: ' + url)
  if (ext === 'glb') assert.equal(data.readUInt32LE(8), data.length, 'Truncated glTF: ' + url)
  if (ext === 'pdf') assert(data.subarray(-128).includes('%%EOF'), 'Incomplete PDF: ' + url)
}
assert(!/rel="modulepreload"[^>]+(?:three-core|phase(?:Viewer|Worker|Renderer|Loaders))/.test(html), '3D code must stay lazy')
const controller = [...urls].find(path => path.startsWith('assets/phaseViewer-'))
assert(controller && gzipSync(read(controller)).length < 35_000, 'Keep WebGL out of the camera controls')
const direct = [...urls].find(path => path.startsWith('assets/phaseWorker-direct-'))
const iris = [...urls].find(path => path.startsWith('assets/phaseWorker-') && path !== direct)
assert(iris && direct && html.includes(`data-studio-src="./${iris}"`) &&
  html.includes(`data-direct-src="./${direct}"`), 'First view must reuse the two studio entry URLs')
assert(html.includes(`data-camera-src="./${controller}"`), 'Wrong camera URL')
assert(!read(direct).includes('phaseLoaders-'), 'Direct entry must not queue another parser request')
assert(read(iris).includes('phaseLoaders-'), 'Iris Loop should keep the parsers lazy')
assert(gzipSync(read(direct)).length < 175_000, 'Check Phase Form worker size')
assert([...urls].some(path => path.startsWith('assets/phaseLoaders-')), 'Missing Phase Form parsers')
const streams = [...urls].filter(path => /^assets\/phase-form-[a-f0-9]+\.bin$/.test(path))
assert.equal(streams.length, 1, 'Use one versioned model stream for Phase Form')
assert(html.includes('data-phase-src="/' + streams[0] + '"'), 'Phase Form link must use the same model stream')
const decoded = gunzipSync(read(streams[0]))
assert.equal(decoded.toString('ascii', 0, 4), 'ZPF1')
assert.equal(decoded.readUInt32LE(8), read('media/vesper-form.glb').length)
assert(decoded.length > decoded.readUInt32LE(8), 'Missing Phase Form refinement')
const flowWorker = [...urls].find(path => path.startsWith('assets/fluxWorker-'))
const painter = html.match(/data-flow-src="data:text\/javascript;charset=utf-8,([^"]+)"/)?.[1]
assert(flowWorker && painter && decodeURIComponent(painter) === read(flowWorker).toString(), 'Mismatched initial painter')
assert(gzipSync(html).length < 16_384, 'Keep the first HTML response small')
console.log('Verified', urls.size, 'resources. Entry gzip:', gzipSync(read(entry)).length, 'bytes.')
