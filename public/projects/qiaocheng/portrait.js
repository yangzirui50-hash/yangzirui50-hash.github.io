'use strict'
const el = id => document.getElementById(id)
const img = el('portrait'), slider = el('pose'), film = el('film'), video = film.querySelector('video')
const items = [...document.querySelectorAll('[data-mode]')]
const labels = {loose:'散发',tied:'扎发',clay:'白模'}
const angles = [-90,-75,-60,-46,0,50.1,60,75,90]
let mode='loose', index=4, request=0, start=null
if(location.protocol === 'file:') el('back').href='https://yangzirui50-hash.github.io/'
function change(style,position){
  const i=Math.max(0,Math.min(angles.length-1,position)), next=new Image(), ticket=++request
  const text=labels[style]+'　/　'+(angles[i]>0?'+':'')+angles[i]+'°'
  const original='左右拖动画面，切换 9 个实机机位。'
  next.onload=()=>{
    if(ticket!==request) return
    img.src=next.src
    img.alt='乔澄 '+text
    el('caption').textContent=text
    el('hint').textContent=original
    index=i
    mode=style
    slider.value=i
    slider.setAttribute('aria-valuetext',text)
    items.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===style)))
    el('prev').disabled=i===0
    el('next').disabled=i===angles.length-1
  }
  next.onerror=()=>{
    if(ticket!==request) return
    slider.value=index
    el('hint').textContent='这个机位加载失败，请再选一次。'
  }
  next.src='./r134-10/'+style+'-'+i+'.webp'
}
items.forEach(b=>b.onclick=()=>change(b.dataset.mode,index))
el('prev').onclick=()=>change(mode,index-1)
el('next').onclick=()=>change(mode,index+1)
slider.oninput=()=>change(mode,Number(slider.value))
const viewport=el('picture')
viewport.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  start={x:e.clientX,i:index,id:e.pointerId,last:index}
  viewport.setPointerCapture(e.pointerId)
}
viewport.onpointermove=e=>{
  if(!start||e.pointerId!==start.id)return
  const i=Math.max(0,Math.min(8,start.i+Math.round((start.x-e.clientX)*8/viewport.clientWidth)))
  if(i!==start.last){ start.last=i;change(mode,i) }
}
viewport.onlostpointercapture=viewport.onpointercancel=()=>{start=null}
el('play').onclick=()=>{
  film.showModal()
  video.src='./r134-10/motion.mp4'
  video.play().catch(()=>{})
}
el('close').onclick=()=>film.close()
film.onclose=()=>{
  video.pause()
  video.removeAttribute('src')
  video.load()
  el('play').focus()
}
