import {Orbit} from './orbit.js'
import {studio} from './studio.js'
const $=id=>document.getElementById(id)
const art=$('art'), scene=studio(art),live=$('live'),poster=$('poster'),eye=$('blink'),sheet=$('sheet')
const angle=$('angle'),ruler=$('ruler'),tick=ruler.getContext('2d')
const mod=(v,n)=>(v%n+n)%n,clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),signed=n=>mod(n+180,360)-180
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let cine=true, playing=!reduced, auto=false, compare=false, whole=false,fine=false
let selected=0, deg=0, zoom=1, split=.5, spin=0, panning=null
let last=0, dirty=true, pointer=[.37,.47], mouse=[.4,.45], drawn=null, transition=null, showTime=0, lastRuler=null
const issue=msg=>{$('pending').textContent=msg;$('pending').hidden=false}
const tracks=[0,1,2,3,4,5,6,7].map(n=>new Orbit(n,()=>{dirty=true},issue))
const looks=[...document.querySelectorAll('[data-mode]')]
const artName=['散发','扎发','白模','网格']
const frame=track=>({source:track.canvas,tag:track.id+'.'+track.current})
const icon=(el,name)=>el.querySelector('use').setAttribute('href','#i-'+name)
function activate(){
 document.body.classList.add('operated')
}
function size(){
 const scale=Math.min(devicePixelRatio,1.75,1850/Math.max(innerWidth,innerHeight))
 art.width=Math.ceil($('stage').clientWidth*scale)
 art.height=Math.ceil($('stage').clientHeight*scale)
 ruler.width=Math.ceil(ruler.clientWidth*2)
 ruler.height=Math.ceil(ruler.clientHeight*2)
 lastRuler=null
 dirty=true
}
function sync(){
 const on=cine?playing:auto
 const label=on?'暂停':'播放转面'
 $('play').setAttribute('aria-label',label)
 $('play').title=label
 icon($('play'),on?'pause':'play')
 $('bodyView').setAttribute('aria-pressed',whole)
 $('bodyView').querySelector('span').textContent=whole?'半身':'全身'
 document.body.classList.toggle('whole',whole)
 $('turn').setAttribute('aria-pressed',auto)
 $('compare').setAttribute('aria-pressed',compare)
 $('zoom').setAttribute('aria-pressed',fine)
 $('divide').hidden=!compare
 $('divide').style.left=split*100+'%'
 document.body.classList.toggle('comparing',compare)
 document.body.classList.toggle('fine',fine)
 looks.forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
 dirty=true
}
function stop(){
 if(cine){live.pause();cine=false;playing=false}
 spin=0;auto=false;activate();sync()
}
function resume(){
 whole=false;selected=0;cine=true;playing=true;auto=false;compare=false;spin=0;transition=null
 if(!live.getAttribute('src'))live.src='./r134-10/exhibit.mp4'
 live.play().catch(()=>{if(cine){playing=false;sync()}})
 sync()
}
function look(n){
 const orbit=auto
 stop()
 auto=orbit
 selected=n
 if(!compare&&drawn&&!reduced)transition={source:drawn[0],start:0}
 sync()
}
function dial(w){
 if(w===lastRuler)return
 const x=ruler.width,y=ruler.height
 tick.clearRect(0,0,x,y)
 for(let i=-45;i<=45;i++){
  const at=x/2+(i-mod(w/3,1))*x/64
  const strong=(i+Math.floor(w/3))%5===0
  tick.fillStyle=strong?'#dce2edbb':'#acbfd66b'
  tick.fillRect(at,y*.18,strong?2:1.6,y*(strong?.60:.28))
 }
 lastRuler=w
}
function paint(now){
 requestAnimationFrame(paint)
 if(document.hidden||sheet.open)return
 const dt=Math.min(.058,(now-last)/1000)
 if(now-last<((playing||auto||spin||panning||dirty)?13:34))return
 last=now
 if(cine&&live.readyState>=2)deg=70*Math.sin(live.currentTime*Math.PI/6)
 if(!cine&&auto)deg+=dt*17
 if(!panning&&spin){deg+=spin*dt;spin*=Math.exp(-dt*5);if(Math.abs(spin)<.65)spin=0}
 zoom+=((fine?1.68:1)-zoom)*(reduced?1:Math.min(1,dt*7.4))
 mouse=mouse.map((v,i)=>v+(pointer[i]-v)*Math.min(1,dt*5))
 const w=art.width,h=art.height,aspect=w/h,small=innerWidth<=690&&aspect<1,tablet=aspect<1.2
 let side=whole?(small?h*.629:h*.851):small?Math.min(h*.735,w*1.24):Math.min(h*1.045,w*.955)
 const center=[small?.5:tablet?.51:.55,whole?(small?.554:.541):small?.542:.487]
 const cfg={whole:whole?1:0,screen:[w,h],side,center,mouse,zoom,azimuth:deg,split,t:reduced?0:now/1000,wide:1,dissolve:0}
 let next=[]
 if(cine){
  if(live.readyState>=2){next=[{source:live,tag:'v'+live.currentTime}];cfg.wide=live.videoWidth/live.videoHeight}
  else if(poster.naturalWidth){next=[{source:poster,tag:'poster'}];cfg.wide=16/9}
 }else{
  const offset=whole?4:0
  const l=tracks[selected+offset],r=tracks[(selected===2?3:2)+offset]
  if(dirty)tracks.forEach(o=>{if(o!==l&&o!==r&&o.cache.size)o.release()})
  l.show(deg)
  if(compare)r.show(deg)
  if(l.current>=0&&(!compare||r.current>=0)){
    next=[frame(l)]
    if(compare){
     next.push(frame(r))
     cfg.dissolve=-1
    }else if(transition){
     if(!transition.start)transition.start=now
     const progress=clamp((now-transition.start)/410,0,1)
     if(progress===1)transition=null
     else{
      next.unshift(transition.source)
      cfg.dissolve=progress*progress*(3-2*progress)
      cfg.wide=next[0].tag.startsWith('v')||next[0].tag==='poster'?16/9:1
     }
    }
  }
 }
 if(!next.length){
  if(!showTime)showTime=now
  if(now-showTime>300)issue('正在加载'+artName[selected]+'环绕')
  return
 }
 showTime=0;$('pending').hidden=true
 const v=Math.round(signed(deg)*10)/10
 if(!$('angle').matches(':active'))angle.value=v
 $('stage').setAttribute('aria-valuenow',v)
 $('stage').setAttribute('aria-valuetext',artName[selected]+' '+v+' 度')
 $('degree').textContent=(v>0?'+':'')+Math.round(v)+'°'
 dial(deg)
 if(reduced&&!dirty&&!spin&&!auto&&!playing&&drawn?.[0].tag===next[0].tag)return
 scene(cfg,next)
 drawn=next;dirty=false
 document.body.classList.add('ready')
}
function changeSplit(x){split=clamp(x,.09,.91);$('divide').style.left=100*split+'%';dirty=true}
function comparing(){stop();compare=!compare;transition=null;changeSplit(innerWidth/innerHeight>1.2?.55:.5);sync()}
function closeup(){if(whole){whole=false;transition=null}fine=!fine;activate();sync()}
function bodyView(){const was=auto;stop();whole=!whole;fine=false;auto=was;transition=null;sync()}
$('bodyView').onclick=bodyView
function turn(){const was=auto;stop();auto=!was;sync()}
$('play').onclick=()=>{
 activate()
 if(cine&&playing){live.pause();playing=false;sync()}
 else if(auto){auto=false;sync()}
 else if(!cine&&(selected!==0||compare||whole))turn()
 else resume()
}
$('turn').onclick=turn;$('compare').onclick=comparing;$('zoom').onclick=closeup
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('room').requestFullscreen()
looks.forEach((b,i)=>b.onclick=()=>look(i))
angle.oninput=()=>{stop();deg=Number(angle.value);dirty=true}
$('stage').onkeydown=e=>{
 if(['ArrowLeft','ArrowRight','Home','End',' '].includes(e.key)){
  e.preventDefault()
  if(e.key===' '){$('play').click();return}
  stop()
  if(e.key==='Home'||e.key==='End')deg=e.key==='Home'?0:180
  else deg+=(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?15:1.5)
 }
}
const stage=$('stage')
stage.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 stop();transition=null
 panning={x:e.clientX,t:e.timeStamp,id:e.pointerId}
 stage.setPointerCapture(e.pointerId)
}
stage.onpointermove=e=>{
 if(!panning||panning.id!==e.pointerId)return
 const dx=e.clientX-panning.x, delta=-dx*230/Math.min(680,innerWidth*.97)
 deg+=delta
 spin=clamp(.48*spin+.52*delta*1000/Math.max(7,e.timeStamp-panning.t),-270,270)
 panning.x=e.clientX;panning.t=e.timeStamp;dirty=true
}
stage.onpointerup=stage.onpointercancel=e=>{
 if(panning&&panning.id===e.pointerId){
  if(reduced||e.timeStamp-panning.t>90||e.type==='pointercancel')spin=0
  panning=null
 }
}
stage.ondblclick=closeup
stage.addEventListener('wheel',e=>{
 if(!e.ctrlKey){e.preventDefault();if(whole&&e.deltaY<0)bodyView();else if(!whole){fine=e.deltaY<0;activate();sync()}}
},{passive:false})
const seam=$('divide')
seam.onpointerdown=e=>{seam.setPointerCapture(e.pointerId);changeSplit(e.clientX/innerWidth)}
seam.onpointermove=e=>{if(seam.hasPointerCapture(e.pointerId))changeSplit(e.clientX/innerWidth)}
$('grip').onkeydown=e=>{if(e.key.startsWith('Arrow'))changeSplit(split+(e.key==='ArrowLeft'?-.03:.03))}
addEventListener('pointermove',e=>{if(!reduced)pointer=[e.clientX/innerWidth,1-e.clientY/innerHeight]})
addEventListener('resize',size)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){live.pause();eye.pause()}
 else if(!sheet.open&&playing)live.play().catch(()=>{})
})
$('notes').onclick=()=>{
 live.pause();sheet.showModal();sheet.scrollTop=0
 if(!eye.getAttribute('src'))eye.src='./r134-10/blink.mp4'
 if(!reduced)eye.play().catch(()=>{})
}
$('close').onclick=()=>sheet.close()
sheet.addEventListener('click',e=>{if(e.target===sheet&&(e.clientX<sheet.getBoundingClientRect().left||e.clientX>sheet.getBoundingClientRect().right))sheet.close()})
sheet.onclose=()=>{eye.pause();if(playing)live.play().catch(()=>{});dirty=true}
$('compareNow').onclick=()=>{stop();whole=false;selected=1;compare=false;fine=true;deg=-36;comparing();sheet.close()}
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
live.addEventListener('error',()=>{playing=false;sync()})
size();sync()
if(!reduced)resume()
if(!navigator.connection?.saveData&&!reduced){
 let warmed=false
 live.addEventListener('playing',()=>{
  if(warmed)return
  warmed=true
  setTimeout(()=>tracks[0].ensure(),1100)
 })
}
requestAnimationFrame(paint)
