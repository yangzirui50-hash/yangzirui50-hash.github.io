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
// Only the stripped static mesh and the approved presentation assets go to Pages.
const characterPath = 'projects/qiaocheng/'
const captures = {
  "r134-10/gallery-ion.webp": "47dd675ac080da842da54323d3596ef3e1d29ff75a53f1a3c929ddef34279325",
  "r134-10/gallery-solar.webp": "e1e41367949bacf76dd0d21c75a197f24004cf304f7ed203f296e9f9612e500b",
  "r134-10/silk-first.webp": "19a7a1a6b2a7bab4dfe8ef28f2557b78d2370b70fa49bd292d5a9527411d4bc2",
  "r134-10/veil-first.webp": "c66da70dfd3cdcb8745453086825491c1661f3851818ecb3d2443a620e71816a",
  "r134-10/wisp-first.webp": "2c9d1fece289027af8e09dacf6ce9e0d8a41ca604f20488d14faaf978356868d",
  "r134-10/cover.webp": "03c494383f9ea5bbeb171009de931e0cef2c98af920cb5ad6e63f7fff834a178",
  "r134-10/loose.webp": "ccd36062589991de0af4ac05e5285bb94e86c6a4f41e65eeaa804c78065a4b77",
  "r134-10/tied.webp": "b8253adf59e7bc0fe2776162cdf87b7b02b09863093318a392f9c684bb8b9a76",
  "r134-10/clay.webp": "620260534497492d9c243b6fc2ef1f574aa099642fa6ba245bd87a7cab21e019",
  "r134-10/wire.webp": "e0eccd00a5d424c3f91b72271d326fc458c3947eb525f3cf94c7ece1afa92d0e",
  "r134-10/blink.mp4": "28187cb6a0175fcda7d41de3bea337a9063fc827909ab369797f99a6fa95b4df",
  "r134-10/portrait-core.bin": "3368446c0dca2761027e9a9cafb6a13923c1e83dbf34b5ee4483de244642e865",
  "r134-10/portrait-detail.bin": "16a0280dac0f1af2cc16c9225e8f6b5e1670eca5f9789444773b55411879cff5",
  "r134-10/portrait-tied.bin": "e1ad5b8830c7f1e9896eb1ed075098b48765c4fdf53ae26e2e837aba04115bcd",
  "r134-10/dermis.webp": "9332a517d9a0d30249cca9029f3d06c95d46267ae95345471aa2f4faf47dc941",
  "r134-10/complexion.webp": "ea0bab9864ce4b03a3e0efdd8c9b2d6dd10a87b2aa818531a1d50474fcd22001",
  "r134-10/contact.webp": "ed22e815c9a7512237bfdd41d21783e3ed4a6d4d519bc5ecec4ddbeac3c4afdb",
  "r134-10/auricle.webp": "5b3264863688752842ec799567d97100654599199876c7673f45fcf04b8bc3e0",
  "r134-10/base.webp": "b135b32adfaadf4cd0f4550c009ed485eaee7d976cac6dd2716483b12f65b1aa",
  "r134-10/iris.webp": "567fc964be3b08badca8de5f23025c01141a8922d36350e3888cc06c39ad4a1b",
  "r134-10/crease.webp": "b7fe0a9a5dc82430d0ff36d7781b2352530ca58cc60c8eb81bc6c92a7186a68e",
  "r134-10/fabric.webp": "a633a3bae3d5148592abd26fd3958f240b9ceb64102133b80f19a5874b4f53d2",
  "r134-10/polish.webp": "41dec80cd2a2058c2c12ddc9a9959734da645f29c94d9823f419529e800e05a5",
  "r134-10/silk.webp": "c5bfe29be2367fa4adc617aa922c1f1c26ed60823a7c3294d131e97693735353",
  "r134-10/veil.webp": "249d9ef347fd0603cbb2000fce2dfa4c1654a6e7af40f53d5798cf7e9975d2c3",
  "r134-10/wisp.webp": "298b29972ccc5ab9f393a3d7101f8d5bbb98f9ee19c5c5730778c711ccbaef3e",
  "r134-10/crown.webp": "9a219198835b94927aa890ae6e66dfc09a91f60a647cd0c949771923c6679c67",
  "r134-10/bun.webp": "9bf121379d72073733f71dcf697bd03a26f1f8e09828c79fc5bb6ef5ced5e798",
  "r134-10/nape.webp": "612b668be78e38dd9e73a89e1919d2e70c340b80a17fafd7c89af23d2126e48d",
  "r134-10/strand.webp": "e44ae3108005cca1b442c9ee3b0c4ac6efa5611485fe26fc1a904310fb9c941f",
  "r134-10/split.webp": "e4263ebcb4f0cbb1793b1f45e0fddb4d0b29523f78582036042fa3c839355f81",
  "r134-10/down.webp": "a9ae06ec38d7f1e366a8cca6cf5ae702702cdfcc98719703ba07a928f2509998"
}
const allowed = new Set(['r134-10','index.html', ...Object.keys(captures)])
const viewer = read(characterPath + 'index.html').toString()
for (const ext of ['js','css']) {
  const part = viewer.match(new RegExp('(?:src|href)="[.]/(qiao-3d-[-a-zA-Z0-9_]+[.]' + ext + ')"'))?.[1]
  assert(part && read(characterPath + part).length, 'Missing real-time character viewer ' + ext)
  allowed.add(part)
}
for (const file of files) {
  if (file.startsWith(characterPath)) assert(allowed.has(file.slice(characterPath.length)), 'Unexpected character file: ' + file)
}
for (const file of allowed) assert(files.has(characterPath + file), 'Missing character file: ' + file)
for (const [file, hash] of Object.entries(captures)) {
  assert.equal(createHash('sha256').update(read(characterPath + file)).digest('hex'), hash, 'Unapproved character asset: ' + file)
}
for (const stage of ['core', 'detail', 'tied']) {
  const bytes = gunzipSync(read(characterPath + 'r134-10/portrait-' + stage + '.bin'))
  assert.equal(bytes.toString('ascii', 0, 4), 'QCM3')
  const manifest = JSON.parse(bytes.toString('utf8', 4, bytes.indexOf(10)))
  assert.equal(manifest.stage, stage)
  assert.equal(manifest.entries.length, stage === 'tied' ? 7 : 21)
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
