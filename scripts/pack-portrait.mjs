// Rebuild the three public streams from the already stripped R134.10 mesh.
// node scripts/pack-portrait.mjs <QCM2 portrait.bin> [output directory]
// The original is also available in the Git tree preceding the QCM3 migration.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'

const source = readFileSync(process.argv[2])
const target = process.argv[3] ?? 'public/projects/qiaocheng/r134-10'
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
assert.equal(digest(source), '7eb5f7b190774649e50f249dbcb76eab02d8dc152848d4faa403b27519e04304')
const bytes = gunzipSync(source)
const end = bytes.indexOf(10)
const rows = JSON.parse(bytes.toString('utf8', 4, end))
let cursor = end + 1
function read(count) {
  const values = new Int32Array(count)
  let current = 0
  for (let i = 0; i < count; i++) {
    let u = 0, shift = 0, byte
    do {
      byte = bytes[cursor++]
      u |= (byte & 127) << shift
      shift += 7
    } while (byte & 128)
    current = (current + ((u >>> 1) ^ -(u & 1))) | 0
    values[i] = current
  }
  return values
}

// Store component deltas one byte plane at a time, so the browser can use
// native streaming gzip and a fixed-stride integer loop for every attribute.
function plane(values, width) {
  const n = values.length, out = Buffer.alloc(n * width)
  let previous = 0
  for (let i = 0; i < n; i++) {
    const delta = values[i] - previous
    previous = values[i]
    for (let b = 0; b < width; b++) out[b * n + i] = delta >>> (8 * b)
  }
  return out
}

const core = [], detail = [], tied = []
for (const row of rows) {
  const [, , look, count, indices, mask] = row
  const shared = look !== 'tied'
  const stream = shared ? core : tied
  for (let k = 0; k < 3; k++) {
    const bits = read(count)
    if (!shared) {
      stream.push(plane(bits, 4))
      continue
    }
    const exact = new Float32Array(bits.buffer)
    const origin = k === 1 ? 32768 : 0
    const grid = Int16Array.from(exact, x => Math.round(x * 32768) - origin)
    const coarse = Float32Array.from(grid, q => (q + origin) / 32768)
    const reference = new Int32Array(coarse.buffer)
    for (let i = 0; i < count; i++) {
      assert(Math.abs(coarse[i] - exact[i]) <= 1 / 65536)
      bits[i] -= reference[i] // integer residual against exact IEEE 754 bits
    }
    stream.push(plane(grid, 2))
    detail.push(plane(bits, 4))
  }
  const normals = [read(count), read(count), read(count)]
  for (const axis of normals) {
    if (!shared) {
      stream.push(plane(axis, 2))
      continue
    }
    const high = axis.map(v => v >> 8)
    const low = Buffer.from(axis)
    if (axis === normals[2]) {
      // Z is highly predictable from X and Y. Encode its sign and both
      // residuals separately. Each stage is exact for its own 8 bits.
      const [x, y] = normals
      const z = (a, b) => Math.floor(Math.sqrt(Math.max(0, 32767 ** 2 - a * a - b * b)))
      for (let i = 0; i < count; i++) {
        const sign = high[i] < 0
        const estimated = z((x[i] & -256) + 128, (y[i] & -256) + 128)
        high[i] = ((sign ? ~high[i] : high[i]) - (estimated >> 8)) * 2 + Number(sign)
        low[i] -= (sign ? -1 : 1) * z(x[i], y[i])
      }
    }
    stream.push(plane(high, 1))
    detail.push(low)
  }
  const width = (mask & 1 ? 2 : 0) + (mask & 2 ? 2 : 0) + (mask & 4 ? 4 : 0)
  for (let k = 0; k < width; k++) stream.push(plane(read(count), 2))
  stream.push(plane(read(indices), count > 65535 ? 4 : 2))
}
assert.equal(cursor, bytes.length)
mkdirSync(target, { recursive:true })
for (const [stage, parts] of Object.entries({ core, detail, tied })) {
  const entries = rows.map((row, order) => [...row, order]).filter(row => (row[2] === 'tied') === (stage === 'tied'))
  const header = Buffer.from('QCM3' + JSON.stringify({ stage, entries }) + '\n')
  const payload = gzipSync(Buffer.concat([header, ...parts]), { level:9 })
  const file = 'portrait-' + stage + '.bin'
  writeFileSync(join(target, file), payload)
  console.log(file, payload.length, digest(payload))
}
