// Static render data only. No source rig, editor objects, animation or textures.
const check = ok => { if (!ok) throw new Error('Invalid portrait geometry') }

async function fetchMesh(url, progress) {
  const file = await fetch(url)
  if (!file.ok) throw new Error('Portrait request failed (' + file.status + ')')
  if (!file.body || !globalThis.DecompressionStream) throw new Error('需要支持解压缩数据流的浏览器')
  const total = Number(file.headers.get('content-length')) || 8067552
  let count = 0
  const source = file.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      count += chunk.byteLength
      progress?.(count, total)
      controller.enqueue(chunk)
    }
  })).pipeThrough(new DecompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(source).arrayBuffer())
  check(bytes.length < 20000000 && bytes.length > 256)
  return bytes
}

export async function loadPortrait(THREE, url, onProgress) {
  const bytes = await fetchMesh(url, onProgress)
  const end = bytes.indexOf(10)
  const decode = new TextDecoder()
  check(end > 4 && end < 16384 && decode.decode(bytes.subarray(0, 4)) === 'QCM2')
  const manifest = JSON.parse(decode.decode(bytes.subarray(4, end)))
  check(manifest.length === 28)
  let cursor = end + 1
  // Each component has a separate signed difference stream in vertex order.
  function channel(dst, component, width, scale) {
    let value = 0
    for (let i = component; i < dst.length; i += width) {
      let u = 0, shift = 0, part
      do {
        part = bytes[cursor++]
        u |= (part & 127) << shift
        shift += 7
      } while (part >= 128 && shift < 35)
      value = (value + ((u >>> 1) ^ -(u & 1))) | 0
      dst[i] = value * scale
    }
    check(cursor <= bytes.length)
  }
  const group = new THREE.Group()
  group.name = 'QiaoCheng'
  const preview = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
  for (const [name, material, look, count, indexCount, mask] of manifest) {
    check(count > 0 && count < 200000 && indexCount > 0 && indexCount < 500000 && indexCount % 3 === 0)
    const geo = new THREE.BufferGeometry()
    function attribute(key, width, factor, Attribute, enabled, fallback) {
      const data = new Attribute(count * width)
      if (enabled) {
        const target = key === 'position' ? new Int32Array(data.buffer) : data
        for (let k = 0; k < width; k++) channel(target, k, width, factor)
      } else if (fallback) {
        data.fill(fallback)
      }
      geo.setAttribute(key, new THREE.BufferAttribute(data, width, Attribute !== Float32Array))
    }
    attribute('position', 3, 1, Float32Array, true)
    attribute('normal', 3, 1, Int16Array, true)
    attribute('uv', 2, 1, Uint16Array, mask & 1)
    if (mask & 2) attribute('uv1', 2, 1, Uint16Array, true)
    attribute('color', 4, 1, Uint16Array, mask & 4, 65535)
    const indices = count > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount)
    channel(indices, 0, 1, 1)
    geo.setIndex(new THREE.BufferAttribute(indices, 1))
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
    const mesh = new THREE.Mesh(geo, preview)
    mesh.name = name
    mesh.userData = { material, look }
    mesh.visible = look !== 'tied'
    group.add(mesh)
  }
  check(cursor === bytes.length)
  return group
}