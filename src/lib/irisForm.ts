import {
  BufferGeometry, DoubleSide, Euler, Float32BufferAttribute, Group,
  Mesh, Quaternion, ShaderMaterial, Vector2, Vector3,
} from 'three'
import type { Palette } from '../hooks/usePalette'

const tau = Math.PI * 2
const { sin, cos } = Math

// Each ply follows the same spatial lemniscate. Its tangent never parallels
// the Z axis, so the cross-section is periodic with no roll discontinuity.
function spine(t: number) {
  return new Vector3(1.95 * sin(t), .98 * sin(2 * t), 1.03 * cos(t))
}

function flutes() {
  const rows = 270, columns = 18, plies = 12
  const pos: number[] = [], uv: number[] = [], triangles: number[] = []
  const layers: number[] = [], offsets: number[] = []
  const axis = new Vector3(0, 0, 1)
  const turn = new Quaternion().setFromEuler(new Euler(-.22, .105, -.24))
    .multiply(new Quaternion().setFromEuler(new Euler(.38, .25, .52, 'ZYX')))
  const frames = Array.from({ length: rows + 1 }, (_, i) => {
    const t = i / rows * tau
    const tangent = spine(t + .001).sub(spine(t - .001)).normalize()
    const right = tangent.clone().cross(axis).normalize()
    const up = right.clone().cross(tangent).normalize()
    const roll = t + .8 * cos(t * 2 + .25)
    return {
      t, point: spine(t).applyQuaternion(turn),
      across: right.clone().multiplyScalar(cos(roll)).addScaledVector(up, sin(roll)).applyQuaternion(turn),
      normal: up.multiplyScalar(cos(roll)).addScaledVector(right, -sin(roll)).applyQuaternion(turn),
    }
  })

  for (let p = 0; p < plies; p++) {
    const layer = p / (plies - 1) * 2 - 1
    for (let i = 0; i <= rows; i++) {
      const { t, point, across, normal } = frames[i]
      const reach = .72 * (1 + .21 * cos(3 * t + .2)) * (1 - .23 * layer * layer)
      const separation = (.52 + .15 * cos(3 * t)) * layer
      for (let j = 0; j <= columns; j++) {
        const a = j / columns * tau
        const thickness = .024 * sin(a) + .126 * cos(2 * a + .1)
        const v = point.clone().addScaledVector(across, reach * cos(a)).addScaledVector(normal, thickness + separation)
        pos.push(v.x, v.y, v.z)
        offsets.push(normal.x * separation, normal.y * separation, normal.z * separation)
        uv.push(i / rows, j / columns)
        layers.push(layer)
        const k = (p * (rows + 1) + i) * (columns + 1) + j
        if (i < rows && j < columns) triangles.push(k, k + 1, k + columns + 1, k + 1, k + columns + 2, k + columns + 1)
      }
    }
  }
  const mesh = new BufferGeometry()
  mesh.setAttribute('position', new Float32BufferAttribute(pos, 3))
  mesh.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  mesh.setAttribute('ply', new Float32BufferAttribute(layers, 1))
  mesh.setIndex(triangles)
  mesh.center()
  const size = mesh.boundingBox!.getSize(new Vector3())
  const scale = Math.min(5.32 / size.x, 3.94 / size.y)
  mesh.scale(scale, scale, scale)
  mesh.setAttribute('gap', new Float32BufferAttribute(offsets.map(n => n * scale), 3))
  mesh.computeVertexNormals()
  const n = mesh.getAttribute('normal')
  // UVs are deliberately split on both seams. Average the adjoining normals
  // to keep the reflected strip lights continuous around the loop.
  function seam(a: number, b: number) {
    const norm = new Vector3().fromBufferAttribute(n, a).add(new Vector3().fromBufferAttribute(n, b)).normalize()
    n.setXYZ(a, norm.x, norm.y, norm.z)
    n.setXYZ(b, norm.x, norm.y, norm.z)
  }
  for (let p = 0; p < plies; p++) {
    const off = p * (rows + 1) * (columns + 1)
    for (let j = 0; j <= columns; j++) seam(off + j, off + rows * (columns + 1) + j)
    for (let i = 0; i <= rows; i++) seam(off + i * (columns + 1), off + i * (columns + 1) + columns)
  }
  return mesh
}

const vertexShader = `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vP;
varying float vPly;
attribute float ply;
attribute vec3 gap;
uniform float aperture;
void main() {
  vPly = ply;
  vUv = uv;
  vN = normalMatrix * normal;
  vec4 p = modelViewMatrix * vec4(position + gap * aperture, 1.);
  vP = p.xyz;
  gl_Position = projectionMatrix * p;
}
`

// An analytic studio keeps the fine diffraction bands legible at small sizes.
// The grooves fade out as they approach the pixel footprint.
const fragmentShader = `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vP;
uniform float solar;
varying float vPly;
uniform vec2 light;


float sq(float x){ return x*x; }
float band(float x,float span){return exp(-sq(x/span));}

void main() {
  vec3 V=vec3(0.,0.,1.);
  vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.);
  if(N.z<0.) N*=-1.;
  float f=pow(1.-clamp(N.z,0.,1.),3.);
  vec2 uv=vUv*6.283185;
  float line=uv.y*62.+sin(uv.x*3.)*1.3;
  float aa=1.-smoothstep(.8,3.4,fwidth(line));
  vec3 T=normalize(dFdx(vP)*dFdy(vUv.x)-dFdy(vP)*dFdx(vUv.x));
  float wave=sin(line)*aa;
  vec3 R=reflect(-V,normalize(N + T*wave*.018));
  R=normalize(R+vec3(.24*light.x,-.2*light.y,0.));
  vec3 cyan=mix(vec3(.13,.65,1.),vec3(1.,.77,.15),solar);
  vec3 blue=mix(vec3(.12,.19,1.),vec3(.99,.25,.04),solar);
  vec3 pink=mix(vec3(1.,.19,.61),vec3(1.,.1,.16),solar);
  vec3 tint=mix(vec3(.51,.23,1.),vec3(1.,.44,.13),solar);
  vec3 pearl=mix(vec3(.86,.91,1.),vec3(1.,.94,.82),solar);
  float w=clamp(.44-.16*vP.x+.16*vP.y+.1*sin(uv.x*2.+.6)+.16*vPly,0.,1.);
  vec3 a=mix(cyan,blue,smoothstep(.05,.36,w));
  a=mix(a,tint,smoothstep(.29,.62,w));
  a=mix(a,pink,smoothstep(.58,.98,w));
  vec3 base=mix(.13*blue,.09*pink,w)+vec3(.018,.01,.035);
  float sl=R.y-.32*R.x+.12*R.z;
  float side=.72*R.x+.17*R.y+.9*R.z;
  vec3 col=base*(.86+.54*sin(uv.y*3.))+.056*a;
  col+=pearl*(.25*band(sl-.62,.22)+.09*band(sl+.46,.13));
  col+=a*(.76*band(sl-.39,.25)+.84*band(sl+.79,.18)+.33*band(side-.7,.36));
  col+=mix(blue,pink,w)*.31*band(R.x+.58,.29);
  col+=pearl*(.74*band(sl-.66,.065)+.47*band(sl+.58,.018)+.46*band(side+.64,.047));
  col+=cyan*.7*band(side+1.08,.103);
  col+=pink*.41*band(sl+.36,.108);
  col+=f*(.57*pearl+.58*a);
  col+=.14*pearl*band(sl-.83,.09);
  col*=.4+.66*smoothstep(-16.55,-13.65,vP.z);
  col+=aa*(.28*a+.135)*pow(.5+.5*cos(line),5.);
  col*=.94+.13*wave;
  col*=.49+.51*pow(abs(vPly),6.);
  col+=mix(a,pearl,.25)*(.5+.22*cos(uv.x*3.+uv.y))*band(sin(uv.y),.48);
  col+=pearl*.34*band(sin(uv.y),.23);
  col=col/(1.+max(vec3(0.),col-.75)*.88);
  vec2 offset = vP.xy - vec2(2.8,-2.25)*light;
  col+=pearl*.21*exp(-1.9*dot(offset,offset))*length(light);
  gl_FragColor=vec4(col,1.);
}
`


// The two views have independent uniforms but exactly the same immutable mesh.
let pattern: BufferGeometry | undefined
let instances = 0
export function createIris(palette: Palette) {
  const uniforms = {
    solar: { value: palette === 'solar' ? 1 : 0 },
    light: { value: new Vector2() },
    aperture: { value: 0 },
  }
  const group = new Group()
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: DoubleSide })
  pattern ??= flutes()
  group.add(new Mesh(pattern, material))
  instances++
  function dispose() {
    material.dispose()
    if (--instances === 0) {
      pattern?.dispose()
      pattern = undefined
    }
  }
  return { group, uniforms, dispose }
}
