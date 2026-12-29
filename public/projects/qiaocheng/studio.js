// The two texture planes share one orthographic projection. Position, light
// and bezel graphics are in screen space; all character motion is from the rig.
const vert=`attribute vec2 pos;
varying vec2 uv;
void main(){uv=pos*.5+.5;gl_Position=vec4(pos,0.,1.);}`
const frag=`precision highp float;
varying vec2 uv;
uniform sampler2D first,second;
uniform vec2 screen,center,mouse;
uniform float zoom,whole,side,azimuth,split,t,wide,dissolve;
float sat(float a){return clamp(a,0.,1.);}
float random(vec2 q){return fract(sin(dot(q,vec2(73.9,19.31)))*9137.24);}
float band(float x,float w){return 1.-smoothstep(w,w+1.1/side,abs(x));}
vec3 studio(vec2 p){
 vec2 q=p-(mouse-.5)*.03;
 vec2 o=q-vec2(.015,.038);
 float r=length(o),theta=atan(o.y,o.x);
 float a=theta+azimuth*.006;
 float light=sat(.5+.5*sin(a+.27+mouse.x*.42));
 vec3 copper=vec3(.79,.49,.33),ice=vec3(.30,.53,.85);
 vec3 tint=mix(ice,copper,light);
 vec3 ink=vec3(.025,.032,.061);
 vec3 b=ink+vec3(.067,.087,.148)*exp(-dot(q,q)*3.75);
 b+=tint*.145*exp(-abs(r-.311)*6.);
 float d=r-.356;
 float ripple=sin(a*3.+.6*t)*.005;
 float ray=pow(sat(.48+.52*cos(a*2.-1.45)),3.);
 b+=tint*(.045+ray*.21)*exp(-abs(d+ripple)*36.);
 b+=tint*(.11+.53*ray)*band(d,.00037);
 b+=tint*.18*band(d-.014,.00012);
 b+=tint*.12*band(d+.019,.00004);
 b+=tint*(.07+.15*ray)*band(d-.067,.00009)*smoothstep(.3,.97,sin(theta*6.+.24));
 float tick=abs(fract((theta+azimuth*.0174533)/6.2831853*180.+.5)-.5);
 b+=tint*.40*(1.-smoothstep(.005,.066,tick))*band(r-.379,.003);
 vec2 strand=q*vec2(.93,1.52);
 float arch=length(strand)-.465+.01*sin(4.*theta+.32*t);
 b+=mix(ice,copper,light)*.086*exp(-abs(arch)*20.);
 b+=tint*band(arch,.00024)*.15*sat(abs(q.x)*3.);
 for(int i=0;i<2;i++){
  float k=float(i)+1.;
  vec2 v=q*(9.+7.*k)+vec2(t*k*.044,-t*(.096+.06*k));
  vec2 g=floor(v);
  float rn=random(g);
  vec2 rp=fract(v)-vec2(.15+.7*rn,.15+.7*random(g+17.2));
  float vis=(.5+.5*sin(t*.68+rn*40.))*smoothstep(.79,.996,rn);
  b+=mix(vec3(.66,.82,1.),vec3(1.,.78,.51),rn)*vis*(.54*exp(-dot(rp,rp)*1800.)+.115*exp(-dot(rp,rp)*47.));
 }
 return b;
}
void main(){
 vec2 p=(uv-center)*screen/side;
 vec2 s=p/zoom+vec2(.5,.5+.127*(1.-1./zoom));
 if(whole>.5)s.x=(s.x-.5)*2.+.5;
 vec2 f=s;
 f.x=(s.x-.5)/wide+.5;
 vec3 ca=texture2D(first,f).rgb;
 vec3 cb=texture2D(second,s).rgb;
 float fade=smoothstep(split-1.2/screen.x,split+1.2/screen.x,uv.x);
 vec3 c=mix(ca,cb,dissolve>=0.?dissolve:fade);
 float edge=1.-smoothstep(.475,.5,abs(s.x-.5));
 edge*=smoothstep(.001,mix(.098,.029,whole),s.y)*(1.-smoothstep(.990,1.,s.y));
 float signal=length(c-vec3(.0392,.0471,.0784));
 float k=smoothstep(.024,.32,signal);
 k=mix(smoothstep(.018,.106,signal),k,smoothstep(.19,.50,s.y));
 vec3 b=studio(p);
 vec3 mixed=c+(1.-k)*(b-vec3(.0392,.0471,.0784));
 if(whole>.5){float foot=length((p-vec2(0,-.45))*vec2(1.,9.));b+=vec3(.12,.151,.21)*exp(-foot*6.2)+vec3(.22,.245,.30)*band(foot-.183,.00025);}
 vec3 col=mix(b,mix(b,mixed,smoothstep(.009,.052,signal)),edge);
 col*=1.0-.17*dot(uv-.5,uv-.5);
 col+=.009*(random(gl_FragCoord.xy*.716)-.5);
 gl_FragColor=vec4(col,1.);
}`
function makeGL(canvas) {
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true})
 if(!gl)return null
 const pg=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh))
  gl.attachShader(pg,sh)
 }
 gl.linkProgram(pg)
 if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pg))
 gl.useProgram(pg)
 const v=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const attr=gl.getAttribLocation(pg,'pos');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0)
 const loc={}
 for(const n of 'first second screen center mouse zoom whole side azimuth split t wide dissolve'.split(' '))loc[n]=gl.getUniformLocation(pg,n)
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
 const tex=[0,1].map(i=>{
  const obj=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,obj)
  for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE)
  for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  gl.uniform1i(i?loc.second:loc.first,i)
  return obj
 })
 const last=[null,null]
 return (cfg,inputs)=>{
  gl.viewport(0,0,canvas.width,canvas.height)
  for(const [k,x] of Object.entries(cfg))Array.isArray(x)?gl.uniform2f(loc[k],...x):gl.uniform1f(loc[k],x)
  inputs.forEach(({source,tag},i)=>{
   if(last[i]===tag)return
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i])
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
   last[i]=tag
  })
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
}
export function studio(canvas){
 try{
  const gl=makeGL(canvas)
  if(gl)return gl
 }catch(e){console.warn('Canvas fallback',e.message)}
 const mirror=canvas.cloneNode()
 canvas.replaceWith(mirror)
 const ctx=mirror.getContext('2d',{alpha:false})
 return ({screen:[w,h],side,wide,center,zoom,split,dissolve,whole},sources)=>{
  if(mirror.width!==w||mirror.height!==h){mirror.width=w;mirror.height=h}
  ctx.fillStyle='#0a0c14';ctx.fillRect(0,0,w,h)
  const x=w*center[0],y=h*(1-center[1])+.127*side*(zoom-1)
  sources.forEach(({source},i)=>{
   if(i>0&&dissolve===0)return
   const width=side*zoom*(i?1:wide)*(whole?.5:1)
   ctx.save()
   if(i&&dissolve<0){ctx.beginPath();ctx.rect(w*split,0,w,h);ctx.clip()}
   else if(i)ctx.globalAlpha=dissolve
   ctx.drawImage(source,x-width/2,y-side*zoom/2,width,side*zoom)
   ctx.restore()
  })
 }
}