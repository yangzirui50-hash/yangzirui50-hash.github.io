import * as THREE from 'three'

// Public render data only. See scripts/pack-portrait.mjs for the QCM3 layout.
const check = ok => { if (!ok) throw new Error('Invalid portrait geometry') }
const sizes = { core:3148546, detail:3482067, tied:1080789 }

async function fetchMesh(url, progress) {
  const file = await fetch(url)
  if (!file.ok) throw new Error('Portrait request failed (' + file.status + ')')
  if (!file.body || !globalThis.DecompressionStream) throw new Error('需要支持解压缩数据流的浏览器')
  const variant = String(url).match(/portrait-(core|detail|tied)\.bin/)?.[1]
  const total = Number(file.headers.get('content-length')) || sizes[variant]
  let count = 0
  const source = file.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      count += chunk.byteLength
      progress?.(count, total)
      controller.enqueue(chunk)
    }
  })).pipeThrough(new DecompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(source).arrayBuffer())
  const end = bytes.indexOf(10)
  const decode = new TextDecoder()
  check(bytes.length < 20000000 && end > 4 && end < 16384 && decode.decode(bytes.subarray(0, 4)) === 'QCM3')
  const { stage, entries } = JSON.parse(decode.decode(bytes.subarray(4, end)))
  check(stage === variant && entries.length === (stage === 'tied' ? 7 : 21))
  let cursor = end + 1
  function take(length) {
    const from = cursor
    cursor += length
    check(cursor <= bytes.length)
    return bytes.subarray(from, cursor)
  }
  // The TypedArray assignment handles wrapping for each channel's bit depth.
  function channel(dst, component, stride, width, add = false) {
    const n = dst.length / stride
    const data = take(width * n)
    let value = 0
    for (let i = 0, j = component; i < n; i++, j += stride) {
      let delta = data[i]
      if (width >= 2) delta |= data[n + i] << 8
      if (width === 4) delta |= (data[2 * n + i] << 16) | (data[3 * n + i] << 24)
      value = (value + delta) | 0
      dst[j] = add ? dst[j] + value : value
    }
  }
  if (stage === 'detail') check(cursor + entries.reduce((n, row) => n + row[3] * 15, 0) === bytes.length)
  return { stage, entries, channel, take, done:() => check(cursor === bytes.length) }
}

const normalZ = (x, y) => Math.floor(Math.sqrt(Math.max(0, 32767 ** 2 - x * x - y * y)))

export async function loadPortrait(url, onProgress) {
  const { stage, entries, channel, done } = await fetchMesh(url, onProgress)
  const core = stage === 'core'
  check(core || stage === 'tied')
  const group = new THREE.Group()
  group.name = 'QiaoCheng'
  const preview = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
  for (const [name, material, look, count, indexCount, mask, order] of entries) {
    check(count > 0 && count < 200000 && indexCount > 0 && indexCount < 500000 && indexCount % 3 === 0)
    const geo = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const raw = new Int32Array(pos.buffer)
    const normals = new Int16Array(count * 3)
    for (let k = 0; k < 3; k++) channel(raw, k, 3, core ? 2 : 4)
    for (let k = 0; k < 3; k++) channel(normals, k, 3, core ? 1 : 2)
    if (core) {
      // All vertices and triangles are present immediately. Each coordinate
      // lands on a 1/32768 metre grid until the bit-exact refinement arrives.
      for (let i = 0; i < pos.length; i += 3) {
        pos[i] = (raw[i] << 16 >> 16) / 32768
        pos[i+1] = (raw[i+1] << 16 >> 16) / 32768 + 1
        pos[i+2] = (raw[i+2] << 16 >> 16) / 32768
        normals[i] = (normals[i] << 8) + 128
        normals[i+1] = (normals[i+1] << 8) + 128
        const residual = normals[i+2] & 255
        const z = ((normalZ(normals[i], normals[i+1]) >> 8) + (residual >> 1)) & 127
        normals[i+2] = ((residual & 1 ? ~z : z) << 8) + 128
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3, true))
    function attribute(key, width, enabled, fallback) {
      const data = new Uint16Array(count * width)
      if (enabled) {
        for (let k = 0; k < width; k++) channel(data, k, width, 2)
      } else if (fallback) {
        data.fill(fallback)
      }
      geo.setAttribute(key, new THREE.BufferAttribute(data, width, true))
    }
    attribute('uv', 2, mask & 1)
    if (mask & 2) attribute('uv1', 2, true)
    attribute('color', 4, mask & 4, 65535)
    const indices = count > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount)
    channel(indices, 0, 1, indices.BYTES_PER_ELEMENT)
    geo.setIndex(new THREE.BufferAttribute(indices, 1))
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
    const mesh = new THREE.Mesh(geo, preview)
    mesh.name = name
    mesh.userData = { material, look, order }
    mesh.visible = look !== 'tied'
    group.add(mesh)
  }
  done()
  return group
}

export async function refinePortrait(group, url, onProgress) {
  if (group.userData.refined) return
  const { stage, entries, channel, take, done } = await fetchMesh(url, onProgress)
  if (group.userData.refined) return
  check(stage === 'detail')
  // Validate the complete stream and its targets before writing a single bit.
  const targets = entries.map(([name, , , count]) => {
    const part = group.getObjectByName(name)
    const geo = part?.userData.surface ?? part?.geometry
    check(geo?.attributes.position.count === count && geo.attributes.normal.count === count)
    return geo
  })
  for (const geo of targets) {
    const { position, normal } = geo.attributes
    const bits = new Int32Array(position.array.buffer)
    for (let k = 0; k < 3; k++) channel(bits, k, 3, 4, true)
    const n = normal.array, count = normal.count
    const low = take(3 * count)
    for (let i = 0, j = 0; i < count; i++, j += 3) {
      n[j] = (n[j] & -256) | low[i]
      n[j+1] = (n[j+1] & -256) | low[i + count]
      const z = normalZ(n[j], n[j+1]) * (n[j+2] < 0 ? -1 : 1)
      n[j+2] = (n[j+2] & -256) | ((low[i + 2 * count] + z) & 255)
    }
    position.needsUpdate = normal.needsUpdate = true
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
  }
  done()
  group.userData.refined = true
}
