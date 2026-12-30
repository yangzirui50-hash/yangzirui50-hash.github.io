// Lighting follows the scene's Three.js lights. Pigment and strand coordinates
// live in the original mesh, so the two hairstyles use the very same face.
const files = 'dermis complexion contact auricle base iris crease fabric polish silk veil wisp'.split(' ')
const hairMips = { silk:'LooseLocks', veil:'LooseFlyaways', wisp:'LooseHairline' }
const tiedMaps = { crown:'TiedCrown', bun:'TiedBun', nape:'TiedNape', down:'TiedHairline', strand:'TiedVeil', split:'TiedFlyaways' }
const data = new Set(['complexion','contact','polish','crease','veil','wisp','split','down'])
const aliases = {
  Lids:'Eyelids', CuffInset:'Inset', LooseClips:'Barrette', TiedClips:'Barrette',
  Boots:'Outfit', Jacket:'Outfit', Trousers:'Outfit', Underlayer:'Outfit'
}
const order = {
  Neck:-1, LooseLocks:1, Brows:2, UpperLash:3, LowerLash:3, TiedVeil:4,
  LooseHairline:5, TiedHairline:5, LooseFlyaways:6, TiedFlyaways:6
}

export async function makeMaterials(T,baseUrl) {
  const root = new URL(String(baseUrl).replace(/\/?$/,'/'),document.baseURI)
  const maps = {}
  const loader = new T.TextureLoader()
  async function texture(key,first=false){
    const tex = await loader.loadAsync(new URL(key+(first?'-first':'')+'.webp',root).href)
    if(!data.has(key))tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=key==='dermis'||key==='silk'||key==='fabric'?8:4
    if(key==='crease'){
      tex.generateMipmaps=false
      tex.minFilter=T.LinearFilter
      tex.anisotropy=1
    }
    return tex
  }
  await Promise.all(files.map(async key=>{
    maps[key]=await texture(key,Object.hasOwn(hairMips,key))
  }))
  // Keep a map bound for the same shader variant while a finer mip arrives.
  async function install(group){
    await Promise.all(Object.entries(group).map(async ([key,tag])=>{
      if(maps[key]?.userData.full)return
      const tex=await texture(key)
      tex.userData.full=true
      const old=maps[key]
      maps[key]=collection[tag].map=tex
      if(!old)collection[tag].needsUpdate=true
      old?.dispose()
    }))
  }
  const uniforms = {
    styleMix:{value:1}, skinMap:{value:maps.dermis}, glossMap:{value:maps.complexion},
    contactMap:{value:maps.contact}, irisMap:{value:maps.iris}, foldMap:{value:maps.crease}
  }
  const collection={}
  const norm = {side:T.DoubleSide}
  const glass = {...norm,transparent:true,depthWrite:false,forceSinglePass:true}
  const standard = options => new T.MeshStandardMaterial({...norm,...options})
  const phong = options => new T.MeshPhongMaterial({...norm,specular:0x111111,...options})
  function shade(name,options,paint,light='',flags={}){
    const material=phong(options)
    material.defines={...material.defines,...flags}
    if(document.documentElement.classList.contains('embed'))material.defines.GALLERY_WINDOW=1
    material.customProgramCacheKey=()=> 'qc-gallery-2-'+name
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms)
      if(paint===skin||paint===edge){
        // Smooth the terminator of each lamp before combining the three light lobes.
        // A small angular spread keeps a narrow rim from creasing the chin.
        const lightChunk=T.ShaderChunk.lights_phong_pars_fragment.replace(
          'vec3 irradiance = dotNL * directLight.color;',
          `float d=dot( geometryNormal, directLight.direction );
           float soft=max(0.,.5*(d+sqrt(d*d+.092))-.021);
           vec3 irradiance=soft*directLight.color;`
        ).replace('irradiance * BRDF_BlinnPhong','(dotNL * directLight.color) * BRDF_BlinnPhong')
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_phong_pars_fragment>',lightChunk)
      }
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>', '#include <common>\n'+vertex)
        .replace('#include <project_vertex>', '#include <project_vertex>\n'+locate)
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>', '#include <common>\n'+common)
        .replace('#include <color_fragment>','')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n'+paint)
        .replace('#include <opaque_fragment>',light+'\n#include <opaque_fragment>')
    }
    collection[name]=material
  }
  for(const [id,map,slot] of [['Face',maps.dermis,0],['Neck',maps.base,1],['Ears',maps.auricle,2]]){
    shade(id,{map,shininess:32,specular:0x161616},skin,dermalLight,{SKIN_REGION:slot})
  }
  shade('Eyes',{shininess:164,specular:0x111118},optics,eyeLight,{IRIS_LAYER:1})
  shade('Sclera',{shininess:108,specular:0x0a090d},optics,eyeLight)
  shade('Eyelids',{vertexColors:true,shininess:72,specular:0x090809},edge,edgeLight,{SKIN_UV:1})
  shade('Waterline',{vertexColors:true,shininess:72,specular:0x090809},edge,edgeLight)
  for (const [name,tone,amount] of [['UpperLash',0x33232d,.59],['LowerLash',0x4f2a3a,.59]]){
    shade(name,{...glass,vertexColors:true,color:tone,shininess:30,opacity:amount},lash)
  }
  collection.Brows=phong({...glass,vertexColors:true,color:0x76535b,opacity:.365,shininess:9})
  collection.Hands=standard({color:0xe3b6ae,vertexColors:true,roughness:.79})
  collection.Outfit=standard({map:maps.fabric,roughness:1,metalness:1,roughnessMap:maps.polish,metalnessMap:maps.polish})
  collection.Barrette=standard({color:0x4c3d4a,roughness:.45,metalness:.32})
  collection.Cuff=standard({color:0xf8e5dc,roughness:.21,metalness:.59})
  collection.Inset=standard({color:0x96868b,roughness:.39,metalness:.65})
  for(const [name,key,amount] of [
    ['LooseLocks','silk',1],['LooseFlyaways','veil',1.13],['LooseHairline','wisp',1.07],
    ['TiedCrown','crown',1],['TiedBun','bun',1],['TiedNape','nape',1],
    ['TiedHairline','down',1],['TiedVeil','strand',1],['TiedFlyaways','split',1]
  ]){
    const packed=data.has(key),loose=name.startsWith('Loose'),veil=name==='TiedVeil'
    const params={
      ...(packed||veil?glass:norm),depthWrite:!packed,vertexColors:loose,
      map:maps[key]??null,opacity:amount,shininess:14,specular:0x08080a,
      alphaTest:key==='silk'?.36:veil?.013:0
    }
    const parts={}
    if(loose)parts.FREE_STYLE=1
    if(packed)parts.WISPS=1
    if(veil)parts.VEIL_LAYER=1
    shade(name,params,hair,hairLight,parts)
  }
  for(const [key,mat] of Object.entries(collection))mat.name='Studio '+key
  return {
    loadTied:()=>install(tiedMaps),
    refine:()=>install(hairMips),
    get(part){
      const id=typeof part==='string'?part:part.userData?.material||part.name
      const key=id.replace(/^(M_)?QC_/,'')
      const tag=aliases[key]||key
      if(typeof part!=='string')part.renderOrder=order[tag]||0
      return collection[tag]||collection.Outfit
    },
    update(arg){
      if(arg?.look)uniforms.styleMix.value=arg.look==='tied'?0:1
    },
    dispose(){
      Object.values(maps).forEach(t=>t.dispose())
      Object.values(collection).forEach(m=>m.dispose())
    }
  }
}
const vertex=`
  varying vec3 modelPoint,modelRay;
  #ifdef SKIN_UV
    #ifndef USE_UV1
      attribute vec2 uv1;
    #endif
    varying vec2 skinUv;
  #endif
`
const locate=`
  modelPoint=position;
  modelRay=transpose(mat3(modelViewMatrix))*(isOrthographic?vec3(0.,0.,1.):-mvPosition.xyz);
  #ifdef SKIN_UV
    skinUv=uv1;
  #endif
`
const common=`
  varying vec3 modelPoint,modelRay;
  #ifdef SKIN_UV
    varying vec2 skinUv;
  #endif
  uniform sampler2D skinMap,glossMap,contactMap,irisMap,foldMap;
  uniform float styleMix;
  float bell(float x,float width){return exp(-x*x/(width*width));}
  vec3 orbitCoord(){
    return (modelPoint-vec3(0.,1.60787165,.09335298))*vec3(1.,1.,-1.)/.00056378325;
  }
  // A soft shoulder protects the colour ratios in the brightest highlights.
  vec3 shoulder(vec3 c) {
    float peak=max(max(c.r,c.g),c.b);
    float above=max(0.,peak-.77);
    return c*(min(peak,.77)+.225*(1.-exp(-above/.225)))/max(.00001,peak);
  }
  vec3 warmOrbit(vec3 tint,vec3 p) {
    vec2 ellipse=(vec2(abs(p.x),p.y)-vec2(60.,0.))/vec2(30.,16.);
    float zone=exp(-dot(ellipse,ellipse)) * (1.-smoothstep(-8.,14.,p.z));
    float level=dot(tint,vec3(.22,.70,.08));
    float mask=smoothstep(.045,.148,level)*(1.-smoothstep(.34,.66,level));
    return tint+zone*mask*vec3(.145,.115,.093);
  }
  float softEdge(vec3 n,vec3 v){return pow(1.-saturate(abs(dot(n,v))),2.4);}
`
const skin=`
  vec3 response=vec3(.28,.02,.18);
  #if SKIN_REGION == 0
    vec3 localGloss=texture2D(glossMap,vMapUv).rgb;
    float bound=smoothstep(.05,.21,vMapUv.y)*(1.-smoothstep(.19,.34,abs(vMapUv.x-.5)));
    response=mix(response,localGloss,bound);
    diffuseColor.rgb=warmOrbit(diffuseColor.rgb,orbitCoord());
  #endif
  float contact=texture2D(contactMap,vMapUv)[SKIN_REGION];
  diffuseColor.rgb*=mix(1.,.50+.75*contact,styleMix);
  float rim=softEdge(normal,normalize(vViewPosition));
`
const dermalLight=`
  vec3 fill=reflectedLight.indirectDiffuse;
  vec3 sun=reflectedLight.directDiffuse;
  float wrap=mix(.36,.79,smoothstep(.08,.36,response.r));
  outgoingLight=fill*1.083+sun*wrap+reflectedLight.directSpecular*(.28+1.22*response.b);
  outgoingLight+=(fill+sun*.22)*rim*(.095+.51*response.g);
  #ifdef GALLERY_WINDOW
    outgoingLight*=vec3(.996,1.058,1.033);
  #endif
  outgoingLight=shoulder(outgoingLight*vec3(.992,1.038,1.047));
`
const lash=`
  float cosine=saturate(abs(dot(normal,normalize(vViewPosition))));
  diffuseColor.a*=vColor.a*(.36+.64*pow(cosine,1.24));
  diffuseColor.a*=1.14-.19*diffuseColor.a;
`
const optics=`
  vec3 local=orbitCoord();
  float side=sign(local.x), x=abs(local.x),y=249.26-local.y;
  vec2 crease=texture2D(foldMap,vec2((saturate((x-34.)/52.)*127.+.5)/128.,.5)).rg*23.+237.;
  float top=y-crease.x,base=crease.y-y;
  vec3 sclera=mix(vec3(.26,.173,.188),vec3(.377,.328,.346),smoothstep(36.,51.,x)*(1.-smoothstep(76.,86.,x)));
  float margin=(.47+.53*smoothstep(-.46,4.91,top))*(.77+.23*smoothstep(.03,2.53,base));
  sclera*=1.-.20*bell(x-42.,5.6)-.135*bell(x-76.,7.8);
  vec3 pigment=sclera;
  #ifdef IRIS_LAYER
    vec3 axis=normalize(vec3(.0104-side*.010859,.0848,-1.));
    vec3 eX=normalize(cross(axis,vec3(0.,1.,0.)));
    mat3 basis=mat3(eX,cross(eX,axis),-axis);
    vec3 p=transpose(basis)*(local-vec3(58.64*side,0.,0.));
    vec3 ray=transpose(basis)*normalize(modelRay*vec3(1.,1.,-1.));
    vec3 dome=normalize(vec3(p.xy,.452*(p.z+26.29)-15.29));
    vec3 transmitted=refract(-ray,dome,.746);
    vec2 irisUV=-(p.xy+transmitted.xy*(max(-20.49-p.z,0.)/max(.23,transmitted.z)))/9.71;
    float radial=length(irisUV),angle=atan(irisUV.y,irisUV.x);
    vec2 sampleUv=vec2(.496,.503)-irisUV*vec2(.181*side,.17);
    vec3 baseTone=texture2D(irisMap,sampleUv).rgb;
    float fiber=sin(angle*43.+radial*4.1)*.067+cos(angle*87.-radial*5.8)*.052;
    vec3 iris=mix(vec3(.032,.022,.034),vec3(.168,.132,.149),smoothstep(-.34,.97,irisUV.y));
    iris=mix(iris,baseTone,.52)+vec3(.021,.027,.038);
    iris*=1.+fiber*bell(radial-.65,.31)-.54*bell(radial-.90,.135);
    iris+=vec3(.047,.03,.016)*bell(radial-.48+fiber*.19,.084);
    iris+=vec3(.016,.041,.062)*smoothstep(.14,.61,irisUV.y)*bell(radial-.62,.26);
    iris=mix(vec3(.011,.007,.011),iris,smoothstep(.18,.37,radial));
    float limbus=max(smoothstep(.89,1.157,radial),smoothstep(11.62,13.31,length(p.xy)));
    pigment=mix(iris,sclera,limbus);
    vec3 bounce=basis*reflect(-ray,dome);
    float catchlight=pow(saturate(dot(bounce,normalize(vec3(.22,.27,-1.)))),269.);
    catchlight+=.34*pow(saturate(dot(vec3(abs(bounce.x),bounce.yz),normalize(vec3(.48,.27,-.88)))),518.);
  #endif
  pigment*=margin*(1.-.15*bell(top-.36,1.92));
  pigment=mix(vec3(.195,.086,.102),pigment,smoothstep(36.7,42.8,x));
  float nasal=bell(x-42.6,6.5);
  float temporal=bell(x-75.,7.6);
  pigment*=1.-.14*bell(top-1.1,2.83)-.085*bell(base-.36,1.52);
  pigment*=1.-.119*nasal-.127*temporal*bell(top-.75,4.);
  pigment+=vec3(.029,.022,.028)*bell(x-69.,6.2)*smoothstep(1.,3.9,top);
  pigment+=vec3(.033,.023,.021)*bell(x-49.,8.)*bell(base-.79,.9);
  pigment=mix(pigment,vec3(.204,.081,.099),.48*bell(x-39.,3.23)+.13*bell(base-.21,.67));
  diffuseColor.rgb=pigment;
`
const eyeLight=`
  outgoingLight=reflectedLight.indirectDiffuse*1.41+reflectedLight.directDiffuse*.72+reflectedLight.directSpecular*.72;
  #ifdef IRIS_LAYER
    outgoingLight+=catchlight*margin*.39*irradiance;
    #if NUM_DIR_LIGHTS > 0
      vec3 lens=reflect(-normalize(vViewPosition),normal);
      float lamp=pow(saturate(dot(lens,directionalLights[0].direction)),188.);
      outgoingLight+=directionalLights[0].color*lamp*.134*margin;
      #ifdef GALLERY_WINDOW
        // Broad catchlight from the upper half of the same window.
        vec3 source=normalize(directionalLights[0].direction+vec3(0.,.21,.44));
        outgoingLight+=directionalLights[0].color*pow(saturate(dot(lens,source)),91.)*.07*margin;
      #endif
    #endif
  #endif
  outgoingLight=shoulder(outgoingLight);
`
const edge=`
  vec3 local=orbitCoord();
  float upper=step(.5,vColor.r),x=abs(local.x),t=vColor.g;
  #ifndef SKIN_UV
    t+=1.;
  #endif
  vec3 lashBed=mix(vec3(.026,.012,.017),vec3(.084,.034,.047),smoothstep(.15,1.05,t));
  vec3 lowerRim=mix(vec3(.31,.153,.162),vec3(.186,.078,.091),smoothstep(.17,1.12,t));
  lowerRim+=vec3(.045,.038,.044)*bell(t-.42,.20);
  vec3 tissue=mix(lowerRim,lashBed,upper);
  tissue=mix(tissue,vec3(.199,.077,.082),1.-smoothstep(35.,48.,x));
  tissue=mix(tissue,vec3(.101,.038,.054),smoothstep(76.,84.,x));
  float lower=1.-upper;
  tissue*=1.-.15*smoothstep(.83,1.84,t);
  tissue*=1.-.18*bell(x-39.,5.12)-.11*bell(t-.12,.19)*lower;
  float wet=bell(t-.39,.16)*bell(x-61.,11.44);
  float peak=bell(t-.52,.14)*bell(x-40.2,1.71);
  tissue+=vec3(.089,.073,.082)*lower*(wet+.82*peak);
  tissue+=vec3(.025,.017,.013)*upper*bell(t-.25,.26)*bell(x-61.,6.22);
  #ifdef SKIN_UV
    vec3 boundary=warmOrbit(texture2D(skinMap,skinUv).rgb,local);
    boundary*=mix(1.,.5+.75*texture2D(contactMap,skinUv).r,styleMix);
    float joint=.72*(1.-smoothstep(0.,.315+.07*upper,t))*step(.15,skinUv.x);
    tissue=mix(tissue,boundary,joint);
  #endif
  diffuseColor.rgb=tissue;
`
const edgeLight=`
  outgoingLight=reflectedLight.indirectDiffuse*1.37+reflectedLight.directDiffuse*.71+reflectedLight.directSpecular*.52;
`
const hair=`
  vec2 st=vMapUv;
  vec3 dye=diffuseColor.rgb;
  #ifdef WISPS
    float tone=clamp((dye.r+dye.b)*.54,.28,1.);
    diffuseColor.a=clamp(dye.g-.012,0.,1.)*opacity;
    dye=pow(vec3(tone),vec3(2.18))*vec3(1.08,.978,.957);
    if(diffuseColor.a<.006)discard;
  #endif
  vec2 d=vec2(dFdx(st.x),dFdy(st.x));
  vec3 flow=d.x*dFdy(vViewPosition)-d.y*dFdx(vViewPosition);
  vec3 axis=flow*inversesqrt(max(dot(flow,flow),1.e-26));
  vec3 view=normalize(vViewPosition);
  float halo=softEdge(normal,view);
  float highlight=0.;
  #if NUM_DIR_LIGHTS > 0
    vec3 bisector=normalize(view+directionalLights[0].direction);
    float projection=abs(dot(axis,bisector));
    highlight=.143*bell(projection,.272)+.174*bell(projection-.108,.068);
  #endif
  #ifdef FREE_STYLE
    float across=vColor.r,s=vColor.g,seed=vColor.b;
    float back=smoothstep(.04,.91,fract(vColor.a*6.));
    float height=mix(.79,1.19,.5+.5*cos(seed*77.));
    float warp=across+.022*sin(6.*s+4.*seed)+.014*sin(11.*across+4.*s+17.*seed);
    float fine=(warp*height*16.1+.08*sin(s*8.5+seed*31.));
    float strand=cos(fine*6.283)*(1.-smoothstep(.24,.60,fwidth(fine)));
    float coarse=cos(warp*height*26.8)*(1.-smoothstep(.81,2.4,fwidth(fine)));
    float root=(1.-smoothstep(.024,.34,s))*(.8+.2*seed);
    dye=mix(dye,vec3(.704,.677,.603),.205+.061*back);
    dye*=vec3(1.,.99,.98)-root*vec3(.242,.312,.276);
    dye*=1.-.118*back+.115*strand+.080*coarse;
    #ifdef WISPS
      float edge=smoothstep(.0,.24,min(across,1.-across));
      diffuseColor.a*=.816+.184*edge;
      dye=mix(dye,vec3(.734,.687,.622),.187);
    #endif
  #else
    dye*=vec3(.932,.957,.903);
    #ifdef VEIL_LAYER
      float track=st.x*430.+.16*sin(174.*st.x+22.*st.y)+.24*sin(72.*st.y);
      dye*=1.+.104*cos(track*6.28)*(1.-smoothstep(.13,.57,fwidth(track)));
    #endif
  #endif
  diffuseColor.rgb=dye;
`
const hairLight=`
  outgoingLight=reflectedLight.indirectDiffuse*1.22+reflectedLight.directDiffuse*.462;
  outgoingLight+=reflectedLight.indirectDiffuse*halo*.092;
  outgoingLight+=reflectedLight.directDiffuse*highlight;
  #if defined(GALLERY_WINDOW) && NUM_DIR_LIGHTS >= 2
    // Pick up the large softbox along the strand and the opposing bounce
    // at grazing angles. Backlit wisps keep their authored transmission.
    vec3 keyDir=directionalLights[0].direction;
    vec3 edgeDir=directionalLights[1].direction;
    float lit=smoothstep(-.18,.85,dot(normal,keyDir));
    float backlit=smoothstep(-.19,.77,dot(normal,edgeDir));
    vec3 spec=directionalLights[0].color*lit*(.026+.20*highlight+.135*halo);
    spec+=directionalLights[1].color*backlit*(.035+.23*halo);
    outgoingLight+=spec*mix(vec3(.42),sqrt(max(diffuseColor.rgb,vec3(.0))),.75);
  #endif
  outgoingLight=shoulder(outgoingLight*vec3(1.022,1.058,1.073));
`
