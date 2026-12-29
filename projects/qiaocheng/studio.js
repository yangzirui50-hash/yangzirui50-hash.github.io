// Soft, broad skylight and angled window reveals, painted behind the WebGL scene.
const palette = [
  ['#faf9f5','#e6e4dd','#c3c3bb','#9a9688'],
  ['#fbfbfa','#e3e8e9','#bdc9ce','#788b94'],
  ['#fdf9f2','#ecdfcd','#cebcab','#94705c'],
  ['#fcfcfa','#e8e8e6','#cccdca','#888b89']
]
export function paintStudio(canvas,{width:w,height:h,offsetX,light,tone,embed}){
 const dpi=Math.min(2,2900/w,2250/h,Math.max(devicePixelRatio,1.2))
 if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)){
  canvas.width=Math.round(w*dpi)
  canvas.height=Math.round(h*dpi)
 }
 const c=canvas.getContext('2d'),[snow,paper,stone,smoke]=palette[tone]
 c.setTransform(dpi,0,0,dpi,0,0)
 const fill=(g,stops)=>{
   for(const [x,colour] of stops)g.addColorStop(x,colour)
   c.fillStyle=g;c.fillRect(0,0,w,h)
 }
 const a=light.az*Math.PI/180
 const east=w*(.675+.095*Math.sin(a)),s=Math.min(w,h*1.45)
 fill(c.createLinearGradient(.05*w,0,w,.14*h),[[0,snow],[.31,paper],[.73,stone],[1,paper]])
 const gradient=(x,y,rad,colour)=>{
   fill(c.createRadialGradient(x,y,0,x,y,rad),[[0,colour],[1,colour.slice(0,7)+'00']])
 }
 gradient(w*.22,h*.59,s*.69,snow+'d5')
 gradient(w*offsetX,h*.4,s*.51,stone+'a8')
 gradient(w*.97,h*.22,s*.42,snow+'9b')
 c.save()
 const lean=.57*Math.min(w,h),ux=w/(1+(lean/w)**2),uy=ux*lean/w
 // The long axis of each bright band follows the same window plane.
 fill(c.createLinearGradient(0,0,ux,uy),[
   [0,smoke+'15'],[.068,smoke+'11'],[.107,snow+'45'],
   [.119,snow+'bc'],[.229,snow+'90'],[.268,smoke+'00'],
   [.284,smoke+'10'],[.323,snow+'52'],[.602,snow+'05'],
   [.815,smoke+'0c'],[.833,snow+'4a'],[.921,snow+'7b'],[.944,smoke+'08'],[1.0,smoke+'00']
 ])
 gradient(east,h*.12,s*.35,snow+'80')
 gradient(w*.31,0,s*.67,snow+'65')
 const plane=h*.835
 fill(c.createLinearGradient(0,plane-h*.17,0,h),[[0,paper+'00'],[.48,smoke+'0d'],[.51,stone+'12'],[.64,snow+'22'],[1,snow+'77']])
 if(!embed&&w/h>1.26){
  // Fine vertical joints only at the edge of the plaster wall.
  const edge=w*.835
  fill(c.createLinearGradient(edge-w*.055,0,edge+w*.01,0),[[0,smoke+'00'],[.843,smoke+'07'],[.846,snow+'12'],[.861,snow+'0b'],[1,snow+'02']])
 }
 c.restore()
}