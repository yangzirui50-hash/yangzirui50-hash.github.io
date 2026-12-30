import * as T from 'three'
import { loadPortrait, refinePortrait } from './mesh.js'
import { makeMaterials } from './materials.js'
import { paintStudio } from './studio.js'

const $=id=>document.getElementById(id)
const embed=document.documentElement.classList.contains('embed')
let solar=false
if(embed){
 // The first frame takes its light from the surrounding gallery. A palette
 // change relights this same scene, keeping the visitor's camera and pose.
 solar=window.frameElement?.ownerDocument.documentElement.dataset.palette==='solar'
 window.addEventListener('message',e=>{
   if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='qiao:theme')return
   solar=e.data.palette==='solar'
   setLight()
 })
}
const canvas=$('stage'), sheet=$('sheet'), eye=$('blink')
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const rad=T.MathUtils.degToRad
const wrap=x=>((x+180)%360+360)%360-180
const shots=[
 {x:0,y:1.562,z:.029,h:.426},
 {x:0,y:1.598,z:.058,h:.221},
 {x:0,y:.835,z:.025,h:2.02}
]
const tones=[
 {az:-25,el:24,power:100,warm:16,fill:2.0,rim:1.33,ambient:0xfffcf8,edge:0xfff3e2},
 {az:42,el:19,power:104,warm:-32,fill:1.87,rim:1.67,ambient:0xf1f8ff,edge:0xfffaf2},
 {az:-53,el:16,power:126,warm:56,fill:1.62,rim:1.95,ambient:0xfff9ee,edge:0xffe1b9},
 {az:12,el:37,power:90,warm:0,fill:2.24,rim:1.26,ambient:0xffffff,edge:0xfffffe}
]
// A large, high window and a reflected strip of light from the far wall.
const windowLight={az:-39,el:29,power:134,warm:12,fill:1.73,rim:2.28,ambient:0xfff8f2,edge:0xe4eaff}
const opts=['az','el','power','warm']
const startView={...shots[0],yaw:24,pitch:1.4}
const now={...startView},goal={...startView}
const notify=data=>{if(embed)parent.postMessage(data,location.origin)}
const modes=[...document.querySelectorAll('[data-mode]')]
const lenses=[...document.querySelectorAll('[data-shot]')]
const lamps=[...document.querySelectorAll('[data-tone]')]
const pressed=(el,on)=>el.setAttribute('aria-pressed',on)
const base='./r134-10/'
let camera,renderer,scene,model,materials,white,wire,tiedRequest
let selection=0
let light={...(embed?windowLight:tones[0])},tone=0,look='loose',compare=false,split=.55
let ultra=false,auto=false,visible=true,ready=false,lastFrame=0,queued=false,bgDirty=true,shot=0
let width,height,offsetX,offsetY,spanFactor,toastTimer,busy=false,settle,coarse=false
const key=new T.DirectionalLight(),sky=new T.HemisphereLight(),rim=new T.DirectionalLight(),bounce=new T.DirectionalLight()
function toast(text,important=false){
 if(embed&&!important)return
 $('toast').textContent=text
 $('toast').hidden=false
 clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>$('toast').hidden=true,1850)
}
function hintOff(){document.body.classList.add("operated");$("toast").hidden=true}
let lastPercent=-1
function progress(n,text){
 n=clamp(Math.round(n),0,100)
 if(text)$('status').textContent=text
 $('track').firstElementChild.style.width=n+'%'
 $('percent').textContent=n+'%'
 if(n!==lastPercent)notify({type:'qiao:progress',percent:n})
 lastPercent=n
}
function fail(reason){
 ready=false
 document.body.classList.remove('ready')
 $('track').hidden=true
 $('percent').hidden=true
 $('status').textContent=reason
 $('retry').hidden=false
 notify('qiao:error')
}
$('retry').onclick=()=>location.reload()
function resize(){
 width=canvas.clientWidth;height=canvas.clientHeight
 const mobile=matchMedia('(max-width:700px) and (orientation:portrait)').matches, narrow=matchMedia('(max-aspect-ratio:11/10)').matches
 offsetX=embed?.5:mobile?.516:narrow?.525:.594
 offsetY=embed?.530:mobile?.459:narrow?.529:.523
 spanFactor=embed?Math.max(.975,.68*height/width):mobile?Math.max(1.39,.71*height/width):narrow?1.18:1.00
 if(!compare)split=centerX()
 bgDirty=true
 requestFrame()
}
function resolution(){
 const screen=width*height
 // Recover full detail on release even on small, high-density displays.
 const budget=coarse?1450000:ultra?12500000:6450000
 const goal=coarse?1.15:ultra?Math.max(2.45,devicePixelRatio*1.35):Math.max(1.42,devicePixelRatio)
 const limit=renderer.capabilities.maxTextureSize
 const ratio=Math.min(goal,Math.sqrt(budget/screen),limit/Math.max(width,height))
 const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio))
 if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
}
function moving(){
 if(ultra||width*height*Math.max(1.42,devicePixelRatio)**2<=1750000)return
 coarse=true
 clearTimeout(settle)
 settle=setTimeout(()=>{coarse=false;requestFrame()},180)
}
function centerX(){
 const detail=clamp((shots[0].h-now.h)/.175,0,1)
 return offsetX+(.5-offsetX)*detail
}
function orient(){
 const rot=new T.Euler(-rad(now.pitch),rad(now.yaw),0,'YXZ')
 camera.quaternion.setFromEuler(rot)
 const d=now.h*spanFactor/(2*Math.tan(rad(camera.fov/2)))
 camera.position.set(0,0,d).applyQuaternion(camera.quaternion)
 camera.position.add(new T.Vector3(now.x,now.y,now.z))
 camera.setViewOffset(width,height,(.5-centerX())*width,(.5-offsetY)*height,width,height)
 camera.updateMatrixWorld()
 groundShadow()
}
const sole=new T.Vector3()
function groundShadow(){
 const ground=$('ground')
 const alpha=clamp((now.h-1.51)/.36,0,1)*clamp(1-Math.abs(now.pitch)/38,0,1)
 if(!alpha){ground.style.opacity=0;return}
 sole.set(0,0,.047).project(camera)
 const size=height/(now.h*spanFactor)
 ground.style.cssText='opacity:'+alpha+';left:'+(sole.x+1)*width/2+'px;top:'+(canvas.offsetTop+(1-sole.y)*height/2)+'px;width:'+size*.78+'px;height:'+size*.082+'px'
}
function illuminate(){
 const warmth=clamp(light.warm+(embed&&solar?21:0),-100,100)
 const warm=new T.Color(warmth>0?0xff9960:0x82baff)
 key.color.set(0xffffff).lerp(warm,Math.abs(warmth)*.01)
 key.intensity=1.85*light.power*.01
 const a=rad(light.az),e=rad(light.el)
 key.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).applyQuaternion(camera.quaternion)
 if(embed)key.position.add(key.target.position)
 sky.intensity=light.fill
 sky.color.set(light.ambient)
 sky.groundColor.set(0xe6dcd4).lerp(sky.color,.025)
 if(embed){
   sky.color.lerp(new T.Color(solar?0xfff4e2:0xd9e2ff),solar?.70:.24)
   sky.groundColor.set(solar?0xe4cbc0:0xe4dae2)
 }
 rim.color.set(embed&&solar?0xffdfb5:light.edge)
 rim.intensity=light.rim
 const side=embed?-Math.tanh(Math.sin(a)*3):light.az>0?-1:1
 rim.position.set(.86*side,.65,-.95).applyQuaternion(camera.quaternion)
 bounce.color.set(!embed?0xf0f4ff:solar?0xffe4d1:0xdedfff);bounce.intensity=embed?.61:.50
 bounce.position.set(.94*side,.18,.23).applyQuaternion(camera.quaternion)
 materials.update({look:look==='tied'?'tied':'loose',azimuth:light.az,altitude:light.el})
}

// Edge coverage in pixel space keeps a dense mesh legible at portrait scale.
// Derive the barycentric corners once on first use, without a second model.
function wireGeometry(indexed){
 const geo=new T.BufferGeometry()
 for(const name of ['position','normal'])geo.setAttribute(name,indexed.getAttribute(name))
 geo.setIndex(indexed.getIndex())
 const grid=geo.toNonIndexed(),corner=new Uint8Array(grid.getAttribute('position').count*3)
 for(let i=0;i<corner.length;i+=9)corner[i]=corner[i+4]=corner[i+8]=1
 grid.setAttribute('corner',new T.BufferAttribute(corner,3))
 return grid
}
function gridMaterial(){
 const m=new T.MeshPhongMaterial({color:0x645d51,side:T.DoubleSide,specular:0x39362f})
 m.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 corner; varying vec3 gridPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngridPoint=corner;')
  shader.fragmentShader='varying vec3 gridPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 footprint=max(fwidth(gridPoint),vec3(0.00001));
   vec3 dst=gridPoint/footprint;
   float d=min(dst.x,min(dst.y,dst.z));
   float pixels=1.0/max(max(footprint.x,footprint.y),footprint.z);
   float response=smoothstep(.25,4.5,pixels);
   float edge=1.0-smoothstep(.005,mix(.27,.79,response),d);
   float edgeLight=mix(.07,.62,response);
   outgoingLight+=vec3(.76,.69,.58)*edgeLight*edge;
   #include <opaque_fragment>`)
 }
 return m
}

function appearance(mode){
 const neutral=mode==='clay'||mode==='wire'
 for(const part of model.children){
  const d=part.userData
  part.visible=neutral?d.sculpt:d.look==='common'||d.look===mode
  part.material=neutral?(mode==='wire'?d.wireBase:d.white):d.original
  if(mode==='wire'&&d.sculpt&&!d.lines)d.lines=wireGeometry(d.surface)
  part.geometry=mode==='wire'&&d.sculpt?d.lines:d.surface
 }
}
function render(){
 resolution();orient();illuminate()
 if(bgDirty&&!embed){
  paintStudio($('sky'),{width,height,offsetX,offsetY,light,tone,embed,full:shot===2})
  bgDirty=false
 }
 renderer.clear()
 appearance(look)
 if(compare){
  const x=Math.round(canvas.width*split)
  renderer.setScissorTest(true)
  renderer.setScissor(0,0,x,canvas.height)
  renderer.render(scene,camera)
  appearance(look==='clay'?'wire':'clay')
  renderer.setScissor(x,0,canvas.width-x,canvas.height)
  renderer.render(scene,camera)
  renderer.setScissorTest(false)
 }else renderer.render(scene,camera)
}
function requestFrame(){
 if(!ready||!visible||document.hidden||sheet.open||queued)return
 queued=true
 requestAnimationFrame(draw)
}
function draw(t){
 queued=false
 if(!ready||!visible||document.hidden||sheet.open)return
 const dt=clamp((t-lastFrame)/1000,.003,.055)
 lastFrame=t
 if(auto)goal.yaw+=dt*15
 const factor=reduce||busy?1:1-Math.exp(-dt*16)
 let more=false
 for(const k in now){
  const delta=goal[k]-now[k]
  if(Math.abs(delta)<(k==='pitch'||k==='yaw'?.009:.000025))now[k]=goal[k]
  else{now[k]+=delta*factor;more=true}
 }
 render()
 if(more||auto)requestFrame()
}
function cameraShot(n){
 shot=n
 document.body.classList.remove("panned")
 Object.assign(goal,shots[n])
 if(n===2)goal.pitch=0
 lenses.forEach((node,i)=>pressed(node,i===n))
 document.body.classList.toggle('whole',n===2)
 bgDirty=true;updateInterface()
}
function rotate(on){
 auto=on;pressed($('turn'),on)
 requestFrame()
}
function reset(){
 selection++
 rotate(false);chooseTone(0)
 compare=false;look='loose';split=offsetX
 goal.yaw+=wrap(startView.yaw-goal.yaw)
 goal.pitch=startView.pitch
 cameraShot(0)
}
function updateInterface(){
 document.body.classList.toggle('fine',goal.h<.31)
 document.body.classList.toggle('comparing',compare)
 pressed($('compare'),compare)
 $('divide').hidden=!compare
 $('divide').style.left=split*100+'%'
 modes.forEach(b=>pressed(b,b.dataset.mode===look))
 requestFrame()
}
function setLight(){
 for(const k of opts){
  const el=$(k)
  el.value=light[k]
  el.nextElementSibling.textContent=Math.round(light[k])+(k==='power'?'%':k==='warm'?'':'°')
 }
 const a=rad(light.az),e=rad(light.el)
 const u=50+50*Math.sin(a)*Math.cos(e),v=50-50*Math.sin(e)
 const col=new T.Color(0xffffff).lerp(new T.Color(light.warm>0?0xff9960:0x82baff),Math.abs(light.warm)*.01)
 if(embed){
   // A broad shadow follows the silhouette on the wall opposite the key.
   canvas.style.filter='drop-shadow('+(50-u)*.46+'vh '+(50-v)*.34+'vh 14vh '+(solar?'#66422e32':'#352a5532')+')'
   notify({type:'qiao:window',x:u,y:v,tone})
   bgDirty=true;requestFrame()
   return
 }
 const disk=$('orbit')
 disk.firstElementChild.style.background='radial-gradient(circle at '+u+'% '+v+'%,#'+col.getHexString()+' 0%,#'+col.getHexString()+'b3 34%,#aeaa9e 62%,#645f53 87%)'
 disk.firstElementChild.style.filter='brightness('+(.22+light.power*.008*(Math.cos(a)>0?1:.43))+')'
 disk.lastElementChild.style.left=u+'%';disk.lastElementChild.style.top=v+'%'
 bgDirty=true;requestFrame()
}
function chooseTone(n){
 tone=n;light={...(embed&&n===0?windowLight:tones[n])}
 lamps.forEach((b,i)=>pressed(b,i===tone))
 setLight()
}
function panel(show){
 $('desk').hidden=!show
 $('lights').setAttribute('aria-expanded',show)
 hintOff()
}
$('lights').onclick=()=>panel($('desk').hidden)
$('hide').onclick=()=>panel(false)
$('relight').onclick=()=>chooseTone(0)
$('inlineLight').onclick=()=>chooseTone((tone+1)%tones.length)
for(const k of opts)$(k).oninput=e=>{light[k]=e.target.valueAsNumber;setLight()}
lamps.forEach((el,i)=>el.onclick=()=>chooseTone(i))
function dragLight(e){
 const r=$('orbit').getBoundingClientRect()
 const x=2*(e.clientX-r.left)/r.width-1,y=1-2*(e.clientY-r.top)/r.height
 const l=Math.max(1,Math.hypot(x,y))
 light.el=clamp(Math.asin(y/l)*180/Math.PI,-75,90)
 light.az=Math.atan2(x/l,Math.sqrt(Math.max(0,1-(x*x+y*y)/(l*l))))*180/Math.PI
 setLight()
}
function dragOn(el,fn){
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);fn(e)}
 el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))fn(e)}
}
dragOn($('orbit'),dragLight)
function seam(value){split=clamp(value,.07,.93);updateInterface()}
dragOn($('divide'),e=>seam(e.clientX/width))
$('grip').onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key))seam(split+(e.key==='ArrowLeft'?-.035:.035))}
$('turn').onclick=()=>{rotate(!auto);hintOff()}
$('home').onclick=$('inlineHome').onclick=()=>{reset();hintOff()}
$('hd').onclick=()=>{
 ultra=!ultra;coarse=false;pressed($('hd'),ultra);hintOff();requestFrame()
 requestAnimationFrame(()=>toast((ultra?'超清采样':'屏幕分辨率')+'　'+canvas.width+' × '+canvas.height))
}
// Loading the second hairstyle must not displace a later choice or camera reset.
function bindParts(group){
 const temp=group.children[0].material
 for(const mesh of group.children){
  const d=mesh.userData
  d.original=mesh.material=materials.get(mesh)
  d.sculpt=d.look==='common'&&!/Lash|Waterline|Brows/.test(mesh.name)
  d.white=white;d.wireBase=wire;d.surface=mesh.geometry
  mesh.castShadow=embed&&!mesh.material.transparent&&!/Eyes|Sclera|Lids|Waterline/.test(mesh.name)
  mesh.receiveShadow=embed
 }
 temp.dispose()
}
async function attachTied(){
 const button=document.querySelector('[data-mode="tied"]')
 const label=button.querySelector('span')
 button.setAttribute('aria-busy','true')
 label.textContent='载入中'
 try{
   const [group]=await Promise.all([loadPortrait(base+'portrait-tied.bin'),materials.loadTied()])
   bindParts(group)
   model.add(...group.children)
 }finally{
   button.removeAttribute('aria-busy')
   label.textContent='扎发'
 }
}
async function selectLook(mode,study=false){
 const id=++selection
 if(mode==='tied'){
  try{
   tiedRequest??=attachTied().catch(error=>{tiedRequest=null;throw error})
   await tiedRequest
  }catch{
   if(id===selection)toast('扎发未载入，点按扎发重试',true)
   return
  }
 }
 if(id!==selection)return
 look=mode
 hintOff();panel(false)
 if(study){
   rotate(false);compare=true;split=.5;goal.yaw+=wrap(-36-goal.yaw);goal.pitch=1;cameraShot(1)
 }else updateInterface()
}
modes.forEach(b=>b.onclick=()=>selectLook(b.dataset.mode))
lenses.forEach((b,i)=>b.onclick=()=>{hintOff();panel(false);cameraShot(i)})
$('compare').onclick=()=>{compare=!compare;split=centerX();hintOff();panel(false);updateInterface()}

// Track the camera around the selected point. The mesh stays in model space.
const pointers=new Map()
let gesture=''
function pan(x,y){
 if(Math.abs(x)+Math.abs(y)>2)document.body.classList.add('panned')
 const step=goal.h*spanFactor/height
 const delta=new T.Vector3(-x*step,y*step,0).applyEuler(new T.Euler(-rad(goal.pitch),rad(goal.yaw),0,'YXZ'))
 goal.x=clamp(goal.x+delta.x,-.39,.39)
 goal.y=clamp(goal.y+delta.y,-.06,1.815)
 goal.z=clamp(goal.z+delta.z,-.29,.30)
}
function zoom(mult,x=width*offsetX,y=height*offsetY){
 const next=clamp(goal.h*mult,.068,3.35)
 const change=next/goal.h-1
 pan((x-width*centerX())*change,(y-height*offsetY)*change)
 goal.h=next
 if(goal.h<.31&&shot!==1||goal.h>1.52&&shot!==2||goal.h>=.31&&goal.h<=1.52&&shot!==0){
  shot=goal.h<.31?1:goal.h>1.52?2:0
  document.body.classList.toggle('whole',shot===2)
  lenses.forEach((b,i)=>pressed(b,i===shot))
  bgDirty=true
 }
 updateInterface()
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(!ready)return
 if(embed)canvas.focus({preventScroll:true})
 canvas.setPointerCapture(e.pointerId)
 pointers.set(e.pointerId,[e.clientX,e.clientY])
 gesture=e.altKey?'light':e.button||e.shiftKey?'pan':'rotate'
 busy=true;hintOff();rotate(false)
}
canvas.onpointermove=e=>{
 const prev=pointers.get(e.pointerId)
 if(!prev)return
 const dx=e.clientX-prev[0],dy=e.clientY-prev[1]
 const other=[...pointers.values()].find(p=>p!==prev)
 if(other){
  const before=Math.hypot(prev[0]-other[0],prev[1]-other[1])
  const after=Math.hypot(e.clientX-other[0],e.clientY-other[1])
  if(before>4&&after>4)zoom(before/after,(e.clientX+other[0])/2,(e.clientY+other[1])/2-canvas.offsetTop)
  pan(dx*.5,dy*.5)
 }else if(gesture==='light'||e.altKey){
  light.az=wrap(light.az+dx*.6);light.el=clamp(light.el-dy*.42,-75,90);setLight()
 }else if(gesture==='pan')pan(dx,dy)
 else{
  const rate=210/Math.min(height,Math.max(420,width),830)
  goal.yaw-=dx*rate
  goal.pitch=clamp(goal.pitch+dy*rate,-89.8,89.8)
 }
 prev[0]=e.clientX;prev[1]=e.clientY
 moving();requestFrame()
}
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
 pointers.delete(e.pointerId);busy=pointers.size>0
}
canvas.addEventListener('wheel',e=>{
 // Leave normal page scrolling alone until the visitor engages the portrait.
 if(!ready||embed&&document.activeElement!==canvas&&!e.ctrlKey)return
 e.preventDefault();hintOff();rotate(false)
 zoom(Math.exp(clamp(e.deltaY*(e.deltaMode? .048:e.ctrlKey?.009:.00115),-.44,.44)),e.clientX,e.clientY-canvas.offsetTop)
 moving()
},{passive:false})
canvas.ondblclick=e=>{
 if(!ready)return
 if(goal.h<.3)cameraShot(0)
 else{
   camera.updateMatrixWorld()
   const ray=new T.Raycaster()
   ray.setFromCamera({x:2*e.clientX/width-1,y:1-2*(e.clientY-canvas.offsetTop)/height},camera)
   const hit=ray.intersectObjects(model.children.filter(p=>p.visible&&p.userData.look==='common'),false)[0]
   cameraShot(1)
   if(hit){const p=hit.point;goal.x=p.x;goal.y=p.y;goal.z=p.z}
 }
}
canvas.onkeydown=e=>{
 const key=e.key
 if(!ready||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','+','-','=','Home','0'].includes(key))return
 e.preventDefault();hintOff()
 const step=e.shiftKey?15:4
 if(key===' ')return rotate(!auto)
 rotate(false)
 if(key==='Home'||key==='0')reset()
 if(key==='ArrowLeft')goal.yaw-=step
 if(key==='ArrowRight')goal.yaw+=step
 if(key==='ArrowUp')goal.pitch=clamp(goal.pitch+step,-89.8,89.8)
 if(key==='ArrowDown')goal.pitch=clamp(goal.pitch-step,-89.8,89.8)
 if(key==='+'||key==='=')zoom(.8)
 if(key==='-')zoom(1.25)
 requestFrame()
}
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('room').requestFullscreen()
window.addEventListener('keydown',e=>{if(e.key==='Escape')panel(false)})
const icon=(el,name)=>el.querySelector('use').setAttribute('href','#i-'+name)
$('notes').onclick=()=>{
 panel(false)
 sheet.showModal();sheet.scrollTop=0
 if(!eye.getAttribute('src')){
  eye.preload='auto'
  eye.src='./r134-10/blink.mp4'
  eye.load()
 }
 if(!reduce)eye.play().catch(()=>{})
}
$('close').onclick=()=>sheet.close()
sheet.addEventListener('click',e=>{if(e.target===sheet&&(e.clientX<sheet.getBoundingClientRect().left||e.clientX>sheet.getBoundingClientRect().right))sheet.close()})
sheet.onclose=()=>{eye.pause();requestFrame()}
$('compareNow').onclick=()=>{sheet.close();selectLook('tied',true)}
eye.addEventListener('loadedmetadata',()=>{
 if(reduce&&eye.paused){eye.currentTime=1.20;icon($('blinkToggle'),'play');$('blinkToggle').setAttribute('aria-label','播放特写')}
})
$('blinkToggle').onclick=()=>eye.paused?eye.play():eye.pause()
eye.onpause=eye.onplay=()=>{
 icon($('blinkToggle'),eye.paused?'play':'pause')
 $('blinkToggle').setAttribute('aria-label',eye.paused?'播放特写':'暂停特写')
}
eye.ontimeupdate=()=>{
 if(!eye.paused){
  const t=eye.currentTime/4
  $('closure').value=100*clamp(1-Math.abs(t-.46)/(t<.46?.16:.24),0,1)
 }
}
$('closure').oninput=e=>{eye.pause();eye.currentTime=1.2+.64*Number(e.target.value)/100}
new ResizeObserver(resize).observe(canvas)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)requestFrame()}).observe(canvas)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)eye.pause()
 else requestFrame()
})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('图形上下文中断，请重新加载。')})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
// The first pass already has every strand. Restore exact positions and normals
// on the same buffers, without losing a gesture, view, light or a split comparison.
async function finishGeometry(){
 await refinePortrait(model,base+'portrait-detail.bin')
 for(const {userData:d} of model.children){
   if(d.lines){d.lines.dispose();d.lines=null}
 }
 requestFrame()
}
async function finishPortrait(attempt=0){
 const done=await Promise.allSettled([finishGeometry(),materials.refine()])
 requestFrame()
 if(done.every(result=>result.status==='fulfilled')){
   document.body.dataset.detail='full'
   notify('qiao:detail')
 }else if(!attempt){
   setTimeout(()=>finishPortrait(1),2500)
 }else{
   toast('当前为轻量预览，网络恢复后将重试',true)
   window.addEventListener('online',()=>finishPortrait(),{once:true})
 }
}
async function setup(){
 if(!window.WebGL2RenderingContext)return fail('请使用支持 WebGL 2 的浏览器。')
 progress(2,'正在读取网格')
 resize()
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 renderer.setClearColor(0x000000,0)
 renderer.autoClear=false
 renderer.outputColorSpace=T.SRGBColorSpace
 camera=new T.PerspectiveCamera(19,width/height,.003,30)
 scene=new T.Scene()
 scene.add(sky,key,rim,bounce)
 if(embed){
  // Frame the head, shoulders and collar in light space. Keep stray, translucent
  // strands out of depth writes so a fine wisp cannot draw an opaque shadow.
  key.target.position.set(0,1.5,.02)
  scene.add(key.target)
  key.castShadow=true
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-.355,right:.355,top:.355,bottom:-.355,near:.3,far:1.7})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias=-.00019
  key.shadow.normalBias=.00072
  key.shadow.intensity=.30
 }
 let textureDone=false,fraction=0
 const report=()=>progress(3+fraction*64+(textureDone?24:0),fraction<1?'正在读取网格':'正在准备材质')
 ;[model,materials]=await Promise.all([
  loadPortrait(base+'portrait-core.bin',(used,total)=>{fraction=Math.min(1,used/total);report()}),
  makeMaterials(T,base).then(value=>{textureDone=true;report();return value})
 ])
 white=new T.MeshStandardMaterial({color:0xb7b7b3,roughness:.58,side:T.DoubleSide})
 wire=gridMaterial()
 bindParts(model)
 scene.add(model)
 chooseTone(0);resize()
 progress(94,'正在准备灯光')
 if(renderer.compileAsync)await renderer.compileAsync(scene,camera)
 render()
 progress(100,'已就绪')
 ready=true
 document.body.classList.add('ready')
 notify('qiao:ready')
 requestFrame()
 requestAnimationFrame(()=>finishPortrait())
}
setup().catch(error=>{
 console.error(error)
 fail(/WebGL/i.test(error.message)?'当前设备无法启动 WebGL 2，请开启硬件加速。':'模型加载未完成，请检查网络后重试。')
})
