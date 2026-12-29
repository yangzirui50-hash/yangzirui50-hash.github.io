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
  "r134-10/blink.mp4": "28187cb6a0175fcda7d41de3bea337a9063fc827909ab369797f99a6fa95b4df",
  "r134-10/body-clay.mp4": "0a3f797f5fe3d9b3fd3ddb483d3da40ce2b561adabd5d2d018f24ee47073df18",
  "r134-10/body-loose.mp4": "8af37dad5b7fbca54ad93d4c4e9f038dcc80d6369ea2432f2324e19a87039f09",
  "r134-10/body-tied.mp4": "6b25bbcb581d4fdf17481c298d571bc7a12352f3ff85a795616fce3ae61d5653",
  "r134-10/body-wire.mp4": "47967f9e2faa68bc08ca4d73a567bb91248e7c9519e8eada396212844637a40a",
  "r134-10/clay.mp4": "bc1114aa54022f162b315097dd2b4d940ddb9c028d1bf5129d86438a6d390c23",
  "r134-10/clay.webp": "04a28cd65f5628832d14b2cb4e5755cc151b8a98b198b955b5c3f3d0b9862f29",
  "r134-10/cover.webp": "cd2ef2eea4e7ede1e23d6e3fa5cd3a6a36c6a01da82a7678565687994f8689c2",
  "r134-10/dawn.webp": "2526da5c7282ccb811ff546e13e1cb6845c70fa7d7f1d27ba5109c490c49c2b6",
  "r134-10/exhibit.mp4": "a3839628c2992186642e3df45569128e51bf9acba5792c40f83d326f34f18cf2",
  "r134-10/loose.mp4": "3c3c9136bf678f0a7df65c9428f03e83274d074cad8b6562e68d26e7a1ecfb37",
  "r134-10/loose.webp": "e380476d5dcb21d5138bdffad5680e61a575dff68cc65a7be26121b9ef861778",
  "r134-10/tied.mp4": "4762063147590f827a48d339157104eba3ef888005272b605e8969f936dd4f38",
  "r134-10/tied.webp": "aa4ab9facc1cba9c1d1e614aa70c1d72b6a28a390d9611827cfa91b12288ee84",
  "r134-10/wire.mp4": "d6b87c3c2fa97d926a64788594ef640e5a32adc3ab52307dff7cac68d8fa723a",
  "r134-10/wire.webp": "aebd722aa99525d6d64bceaa0357d1a9f0d1362f709df4459928976ff9509958"
}
const allowed = new Set(['r134-10', 'index.html', 'portrait.css', 'portrait.js', 'orbit.js', 'studio.js', ...Object.keys(captures)])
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
