import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import type { Plugin } from 'vite'
import { decodePhase, fields, glb, marker, restorePhase, scale } from '../src/lib/phaseCodec.ts'

function encodePlanes(input: ArrayLike<number>, stride: number, width: number, order: number) {
  const n = input.length
  const planes = new Uint8Array(n * width)
  let at = 0
  for (let axis = 0; axis < stride; axis++) {
    let prev = 0, diff = 0
    for (let i = axis; i < n; i += stride) {
      const value = input[i]
      const d = order ? value - prev : value
      const prediction = order === 2 ? d - diff : d
      const word = (prediction << 1) ^ (prediction >> 31)
      for (let byte = 0; byte < width; byte++) planes[at + n*byte] = word >>> (8*byte)
      at++
      diff = d
      prev = value
    }
  }
  return planes
}

// Leave the authored GLB untouched. Regenerate a versioned transport asset
// from that source and exercise the browser decoder during every build.
function pack() {
  const original = readFileSync('public/media/vesper-form.glb')
  const buffer = Uint8Array.from(original).buffer
  const header = new Uint32Array(buffer, 0, 3)
  assert.equal(header[0], glb)
  assert.equal(header[2], buffer.byteLength)
  const residuals: Uint8Array[] = []
  for (const { bytes, vector, indices } of fields(buffer)) {
    if (indices) {
      bytes.set(encodePlanes(new Uint16Array(buffer, bytes.byteOffset, bytes.length / 2), 6, 2, 1))
    } else if (vector) {
      const source = new Float32Array(buffer, bytes.byteOffset, bytes.length / 4)
      const lattice = Int32Array.from(source, x => Math.round(x * scale))
      const originalBits = new Int32Array(buffer, bytes.byteOffset, source.length)
      const differences = new Int32Array(Float32Array.from(lattice, v => v / scale).buffer)
      for (let i = 0; i < source.length; i++) {
        assert(Math.abs(lattice[i] / scale - source[i]) <= .5 / scale)
        differences[i] = originalBits[i] - differences[i]
      }
      residuals.push(encodePlanes(differences, 1, 4, 0))
      bytes.set(encodePlanes(lattice, 3, 4, 2))
    }
  }
  header[0] = marker
  const preview = Buffer.from(buffer)
  const source = gzipSync(Buffer.concat([preview, ...residuals]), { level:9 })
  // Node writes the host OS to the gzip header. Use "unknown" so a
  // Windows preview and the Linux Pages runner emit the same asset URL.
  source[9] = 255
  const restored = gunzipSync(source)
  const check = Uint8Array.from(restored.subarray(0, preview.length)).buffer
  const floats = decodePhase(check)
  const parts = fields(check)
  restorePhase(floats.map(i => {
    const b = parts[i].bytes
    return new Float32Array(check, b.byteOffset, b.length / 4)
  }), restored.subarray(preview.length))
  assert(Buffer.from(check).equals(original), 'Phase Form must round-trip exactly')
  assert(source.length < 600_000, 'Phase Form delivery exceeds its budget')
  const hash = createHash('sha256').update(source).digest('hex').slice(0, 12)
  const fileName = 'assets/phase-form-' + hash + '.bin'
  return { fileName, source, manifest:{ url:'/' + fileName, preview:preview.length, total:restored.length } }
}

export function phaseAsset(): Plugin {
  let asset: ReturnType<typeof pack>
  return {
    name: 'phase-asset',
    apply: 'build',
    config() {
      asset = pack()
      return { define:{ __PHASE_STREAM__:JSON.stringify(asset.manifest) } }
    },
    transformIndexHtml(html) {
      return html.replace('data-phase-src=""', `data-phase-src="${asset.manifest.url}"`)
    },
    generateBundle() {
      this.emitFile({ type:'asset', fileName:asset.fileName, source:asset.source })
    },
  }
}
