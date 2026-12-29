// Four silent H.264 streams rendered by Unity. Each has 240 samples at 30 fps,
// closed eight-frame GOPs, no B frames and one contiguous media data box.
const names = ['loose', 'tied', 'clay', 'wire','body-loose','body-tied','body-clay','body-wire']
const N = 240
const wrap = n => ((n % N) + N) % N
export class Orbit {
  constructor(id, redraw, issue) {
    this.url = './r134-10/' + names[id] + '.mp4'
    this.redraw = redraw
    this.issue = issue
    this.id = id
    this.want = 0
    this.current = -1
    this.cache = new Map()
    this.canvas = document.createElement('canvas')
    this.ctx = this.canvas.getContext('2d',{alpha:false})
    this.busy = false
  }
  release(){
    if(this.busy)return
    for (const f of this.cache.values())f.close()
    this.cache.clear()
  }
  ensure(){
    if(this.promise)return this.promise
    this.promise=this.open().catch(()=>this.native())
    return this.promise
  }
  async open(){
    if(!window.VideoDecoder || !window.EncodedVideoChunk)return this.native()
    const res=await fetch(this.url)
    if(!res.ok)throw new Error('No recording')
    const data=await res.arrayBuffer()
    const view=new DataView(data)
    const int=i=>view.getUint32(i)
    const marker=text=>{
      const tag=[...text].reduce((s,c)=>s*256+c.charCodeAt(0),0)
      for(let i=4;i<Math.min(data.byteLength-4,32768);i++)if(int(i)===tag)return i-4
      throw new Error('Unsupported stream')
    }
    const config=marker('avcC')
    const desc=new Uint8Array(data,config+8,int(config)-8)
    const codec='avc1.'+[...desc.slice(1,4)].map(n=>n.toString(16).padStart(2,'0')).join('')
    const options={codec,description:desc,optimizeForLatency:true,hardwareAcceleration:'no-preference'}
    if(!(await VideoDecoder.isConfigSupported(options)).supported)throw new Error('Use platform video')
    const sizes=marker('stsz'),keys=marker('stss'),mdat=marker('mdat')
    if(int(sizes+16)!==N || int(sizes+12)!==0||int(keys+12)!==30)throw new Error('Frame count')
    const starts=[mdat+8]
    for(let i=0;i<N;i++)starts.push(starts[i]+int(sizes+20+4*i))
    if(starts[N]!==mdat+int(mdat))throw new Error('Frame offsets')
    for(let i=0;i<30;i++)if(int(keys+16+i*4)!==1+8*i)throw new Error('Keyframe interval')
    this.blocks=starts.slice(0,N).map((offset,i)=>new EncodedVideoChunk({type:i%8?'delta':'key',timestamp:i*33333,data:new Uint8Array(data,offset,starts[i+1]-offset)}))
    this.decoder=new VideoDecoder({output:f=>{
      if(this.video){f.close();return}
      const index=Math.round(f.timestamp/33333)
      if(this.cache.has(index))this.cache.get(index).close()
      this.cache.delete(index)
      this.cache.set(index,f)
      while(this.cache.size>18){
        const first=this.cache.keys().next().value
        this.cache.get(first).close()
        this.cache.delete(first)
      }
      if(index===this.want)this.present(f,index)
    },error:()=>this.native()})
    this.decoder.configure(options)
    this.pump()
  }
  native(){
    if(this.video)return
    if(this.decoder && this.decoder.state!=='closed')this.decoder.close()
    this.decoder=null
    this.cache.forEach(f=>f.close())
    this.cache.clear()
    const v=document.createElement('video')
    this.video=v
    v.muted=true;v.playsInline=true
    const seek=()=>{
      if(v.readyState<1||v.seeking)return
      const idx=Math.round(v.currentTime*30)
      if(idx!==this.want){v.currentTime=this.want/30;return}
      if(v.readyState>=2)this.present(v,idx)
    }
    this.seek=seek
    v.addEventListener('loadeddata',seek)
    v.addEventListener('seeked',seek)
    v.onerror=()=>this.issue('未能加载该机位，请重试')
    v.preload='auto'
    v.src=this.url
  }
  show(deg){
    const n=wrap(Math.round(deg/1.5))
    this.want=n
    this.ensure()
    if(this.current===n)return true
    if(this.video)this.seek()
    else if(this.cache.has(n))this.present(this.cache.get(n),n)
    else this.pump()
    return this.current===n
  }
  present(frame,n){
    if(this.current===n)return
    const w=frame.displayWidth||frame.videoWidth,h=frame.displayHeight||frame.videoHeight
    if(!w||!h)return
    if(this.canvas.width!==w){this.canvas.width=w;this.canvas.height=h}
    this.ctx.drawImage(frame,0,0,w,h)
    this.current=n;this.redraw()
  }
  pump(){
    if(this.busy||!this.decoder||this.current===this.want||this.cache.has(this.want))return
    const start=this.want-(this.want%8)
    this.busy=true
    try {
      for(let i=start;i<start+8;i++)this.decoder.decode(this.blocks[i])
      this.decoder.flush().then(()=>{this.busy=false;this.pump()}).catch(()=>this.native())
    } catch {this.native()}
  }
}
