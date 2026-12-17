// The GLB header and accessor table are preserved. Integer deltas are
// grouped by byte significance so a standard gzip stream can compress them.
// The second part restores the exact Float32 bit patterns, including -0.
export const marker = 0x3146505a // ZPF1
export const glb = 0x46546c67
export const scale = 65536

interface Accessor { bufferView: number; componentType: number; count: number; type: string; byteOffset?:number }
interface View { byteOffset?: number; byteLength: number; byteStride?: number; buffer:number }

export function fields(buffer: ArrayBuffer) {
  const length = new DataView(buffer).getUint32(12, true)
  const json = new TextDecoder().decode(new Uint8Array(buffer, 20, length))
  const { accessors, bufferViews }: { accessors:Accessor[]; bufferViews:View[] } = JSON.parse(json)
  return accessors.map((accessor, index) => {
    const { count, type, componentType } = accessor
    const view = bufferViews[accessor.bufferView]
    const vector = type === 'VEC3' && componentType === 5126
    const indices = type === 'SCALAR' && componentType === 5123
    const color = type === 'VEC4' && componentType === 5121
    const size = vector ? 12 : indices ? 2 : 4
    if ((!vector && !indices && !color) || view.buffer || view.byteStride || accessor.byteOffset ||
        view.byteLength !== count * size || (indices && count % 6)) throw new Error('Unsupported Phase Form layout')
    const bytes = new Uint8Array(buffer, length + 28 + (view.byteOffset ?? 0), view.byteLength)
    return { index, vector, indices, count, bytes }
  })
}

function delta(data: Uint8Array, at: number, length: number, vector: boolean) {
  let word = data[at] | (data[at+length] << 8)
  if (vector) word |= data[at+2*length] << 16 | data[at+3*length] << 24
  return (word >>> 1) ^ -(word & 1)
}

// Rebuild the original layout in place on the rendering thread. For the
// first frame retain every triangle, vertex, normal and baked vertex color.
export function decodePhase(buffer: ArrayBuffer) {
  const magic = new Uint32Array(buffer, 0, 1)
  if (magic[0] === glb) return []
  if (magic[0] !== marker) throw new Error('Invalid Phase Form geometry')
  magic[0] = glb
  const floats: number[] = []
  for (const { bytes, index, vector, indices } of fields(buffer)) {
    if (!vector && !indices) continue
    const target = vector ? new Float32Array(buffer, bytes.byteOffset, bytes.length / 4)
      : new Uint16Array(buffer, bytes.byteOffset, bytes.length / 2)
    if (vector) floats.push(index)
    const planes = bytes.slice()
    const stride = vector ? 3 : 6
    let at = 0
    for (let axis = 0; axis < stride; axis++) {
      let prev = 0, diff = 0
      for (let i = axis; i < target.length; i += stride) {
        diff = delta(planes, at++, target.length, vector) + (vector ? diff : 0)
        prev += diff
        target[i] = vector ? prev / scale : prev
      }
    }
  }
  return floats
}

export function restorePhase(arrays: Float32Array[], detail: Uint8Array) {
  if (arrays.reduce((n, a) => n + a.byteLength, 0) !== detail.length) throw new Error('Incomplete Phase Form detail')
  let offset = 0
  for (const array of arrays) {
    const bits = new Int32Array(array.buffer, array.byteOffset, array.length)
    for (let i = 0; i < bits.length; i++) bits[i] += delta(detail, offset + i, bits.length, true)
    offset += bits.byteLength
  }
}
