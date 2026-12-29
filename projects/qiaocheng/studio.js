// A quiet photographic backdrop. Repaint only on resize or when the lights move.
export function paintStudio(canvas,{width:w,height:h,offsetX,offsetY,light,tone,embed,full}){
 const ratio=Math.min(devicePixelRatio,2,2500/Math.max(w,h))
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
  canvas.width=Math.round(w*ratio)
  canvas.height=Math.round(h*ratio)
 }
 const c=canvas.getContext('2d')
 c.setTransform(ratio,0,0,ratio,0,0)
 c.fillStyle=['#090b14','#05091a','#110b14','#151719'][tone]
 c.fillRect(0,0,w,h)
 const x=w*offsetX,y=h*(offsetY-.023),s=Math.min(h,w*1.20)
 const a=light.az*Math.PI/180,b=light.el*Math.PI/180
 const glow=(u,v,r,color)=>{
  const grad=c.createRadialGradient(u,v,0,u,v,r)
  grad.addColorStop(0,color);grad.addColorStop(1,'transparent')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
 }
 const l=x+s*.36*Math.sin(a),t=y-s*.4*Math.sin(b)
 const tint=light.warm>40?'#df865e':light.warm<0?'#76afff':'#f8c9aa'
 c.globalCompositeOperation='lighter'
 glow(x,y,s*.81,['#22314c','#162849','#3b202b','#394149'][tone])
 glow(2*x-l,y+s*.16,s*.51,'#295eff2c')
 c.globalAlpha=.11+.20*light.power*.01
 glow(l,t,s*.47,tint);c.globalAlpha=1
 const gradient=c.createLinearGradient(x-s*.33,y+s*.35,x+s*.37,y-s*.31)
 gradient.addColorStop(0,'#8ac8ff')
 gradient.addColorStop(.54,'#e7e0fd0a')
 gradient.addColorStop(1,tint)
 c.lineWidth=.72;c.strokeStyle=gradient
 const r=s*(full?.344:.385)
 c.translate(x,y)
 if(!embed){
  for (const [radius,alpha,start,end] of [[r,.34,0,Math.PI*2],[r-16,.15,0,Math.PI*2],[r+8,.27,4.98,6.98],[r+8,.22,2,3.6]]){
   c.globalAlpha=alpha;c.beginPath();c.arc(0,0,radius,start,end);c.stroke()
  }
  c.globalAlpha=.22;c.beginPath()
  for(let j=0;j<200;j++){
   const z=j*Math.PI/100
   const len=j%5===0?9:3
   c.moveTo((r+14)*Math.cos(z),(r+14)*Math.sin(z))
   c.lineTo((r+14+len)*Math.cos(z),(r+14+len)*Math.sin(z))
  }
  c.stroke()
  c.globalAlpha=.32;c.beginPath();c.ellipse(0,0,r*1.29,r*.77,-.38,2.8,6.5);c.stroke()
  let salt=1571
  const rng=()=>{salt=salt*16807%2147483647;return salt/2147483647}
  for(let i=0;i<105;i++){
   c.globalAlpha=.08+rng()*.46
   c.fillStyle=rng()<.54?tint:'#acc7fe'
   const radius=.35+rng()**4*1.14
   c.beginPath();c.arc((rng()-.5)*s*1.9,(rng()-.5)*s*1.15,radius,0,Math.PI*2);c.fill()
  }
 }
 c.globalCompositeOperation='source-over';c.globalAlpha=1
}