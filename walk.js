import {collection} from './collection.js?v=rooms2'
import * as T from './vendor/three.module.min.js'
import {trueSize,WALL} from './truesize.js?v=levels1'
import {grain as surfaceGrain} from './grain.js'
const $=s=>document.getElementById(s),{sin,cos,abs,PI,min,max,sqrt,hypot}=Math,clamp=(x,a,b)=>min(max(a,x),b)
let seed=855
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function canvas(w,h,fn){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h)
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
function texture(type){
 return canvas(512,512,(c,w,h)=>{
 const fill=(color,x=0,y=0,a=w,b=h)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
 fill('#fff')
 if(type==='plaster'||type==='sandstone'){
 c.globalAlpha=type==='plaster'?.095:.22
 c.drawImage(assets.finishes,6,634,607,606,0,0,w,h)
 c.globalAlpha=1
 if(type==='sandstone'){
 for(let i=0;i<4;i++){
 fill('#85796566',0,i*128,w,1.28)
 fill('#e6decfde',0,i*128+1.2,w,.83)
 fill('#50453451',i%2?238:0,i*128,1.2,128)
 }
 }
 }else if(type==='ripples'){
 // The submerged finish contains no fixed scenery or baked reflections.
 const wash=c.createRadialGradient(256,256,10,256,256,262)
 wash.addColorStop(0,'#638c87');wash.addColorStop(.77,'#85afa9');wash.addColorStop(1,'#61817a')
 c.fillStyle=wash;c.fillRect(0,0,w,h)
 for(let k=0;k<4200;k++){
 let x=rnd()*512,y=rnd()*512
 c.strokeStyle=k%3===0?'#dde9e917':'#21414009';c.lineWidth=.6+2*rnd()
 c.beginPath();c.ellipse(x,y,rnd()*18+4,2,0,0,PI);c.stroke()
 }
 }else if(type==='linen'){
 fill('#f9f8f6')
 for(let k=0;k<512;k+=3){
 fill('rgba(73,52,33,'+(.04+rnd()*.14)+')',k,0,.77,512)
 fill('rgba(73,52,33,'+(.04+rnd()*.13)+')',0,k,512,.8)
 }
 for(let j=0;j<55;j++){
 let g=c.createRadialGradient(rnd()*512,rnd()*512,0,256,256,360)
 g.addColorStop(0,'#52321909');g.addColorStop(1,'#f3e8dc00');fill(g)
 }
 }else if(type==='oak'||type==='wood'){
 fill('#827158')
 for(let y=0;y<512;y+=48-(type==='oak'?16:16)){
 let off=Math.floor(rnd()*200)
 for(let x=-off;x<512;x+=256){
 fill('hsl(31,24%,'+(67+rnd()*13)+'%)',x,y,255,31.3)
 for(let i=0;i<70;i++)fill(rnd()<.5?'#ffdfac40':'#64422923',x+200*rnd(),y+31*rnd(),10+45*rnd(),.3+rnd()*.45)
 }
 }
 }else if(type==='tile'||type==='stone'||type==='pave'||type==='base'){
 let size=type==='pave'?64:128
 fill(type==='base'?'#77736d':'#aba59e')
 for(let y=0;y<512;y+=size)for(let x=0;x<512;x+=size){
 let l=type==='pave'?74+14*rnd():85+10*rnd()
 let u=type==='pave'&&y%128?(x+32)%512:x
 fill('hsl(36,12%,'+l+'%)',u+.55,y+.55,size-.8,size-.8)
 if(u+size>512)fill('hsl(36,12%,'+l+'%)',0,y+.55,31.7,size-.8)
 if(type==='tile'){
 c.fillStyle='#988d80';c.beginPath();c.moveTo(x,y);c.lineTo(x+size*.45,y);c.lineTo(x,y+size*.45);c.fill();c.beginPath();c.moveTo(x+size,y+size);c.lineTo(x+size*.55,y+size);c.lineTo(x+size,y+size*.55);c.fill()
 }
 }
 }else if(type==='grass'){
 fill('#849953');for(let i=0;i<72000;i++){let x=rnd()*512,y=rnd()*512;fill(rnd()<.55?'#25441a4a':'#dfdb7f6b',x,y,1,1+5*rnd())}
 }
 if(['pave','tile','base','stone','linen','wood','oak'].includes(type)){
 let timber=type==='wood'||type==='oak'
 c.save()
 c.globalCompositeOperation='soft-light'
 c.globalAlpha=timber?.53:.34
 c.drawImage(assets.finishes,type==='linen'?633:5,timber?4:632,612,612,0,0,w,h)
 c.globalCompositeOperation='source-over'
 c.globalAlpha=timber?.38:type==='linen'?.29:.22
 c.drawImage(assets.finishes,type==='linen'?633:5,timber?4:632,612,612,0,0,w,h)
 c.restore()
 }
 const pixels=c.getImageData(0,0,512,512),d=pixels.data
 for(let i=0;i<d.length;i+=4){let f=(rnd()-.5)*(type==='grass'?42:type==='linen'?6:10);for(let j=0;j<3;j++)d[i+j]+=f}
 c.putImageData(pixels,0,0)
 })
}
const assets={}
const printFiles=[2,10,12,15,'golden-house']
async function loadPrint(k,full=false){
 const cover=k===10?$('view'):null
 const preview=!full&&cover?.currentSrc?.endsWith('/golden/s10.webp')
 const reuse=cover?.complete&&cover.naturalWidth>0&&(preview||cover.currentSrc?.endsWith('/golden/10.jpg'))
 if(k===10)assets.coverFull=full||(reuse&&!preview)
 const im=reuse?cover:new Image()
 if(!reuse){
  im.src=typeof k!=='number'?'golden/'+k+'.svg':full?'golden/'+k+'.jpg':'golden/s'+k+'.webp'
  await im.decode()
 }
 if(typeof k==='number'){
  const longest=matchMedia('(pointer:coarse)').matches?1280:2048
  const scale=min(1,longest/max(im.naturalWidth,im.naturalHeight))
  if(scale<1||reuse){
   const cv=document.createElement('canvas')
   cv.width=Math.round(scale*im.naturalWidth);cv.height=Math.round(scale*im.naturalHeight)
   const c=cv.getContext('2d')
   c.imageSmoothingQuality='high'
   c.drawImage(im,0,0,cv.width,cv.height)
   assets['gh'+k]=cv
   return
  }
 }
 assets['gh'+k]=im
}
async function atlas(key,preview){
 const image=new Image()
 image.src=key==='panel'?'panel.png':key+(preview?'-preview':'')+'.webp'
 await image.decode()
 if(preview){
  const cv=document.createElement('canvas')
  cv.width=cv.height=1254
  cv.getContext('2d').drawImage(image,0,0,1254,1254)
  return cv
 }
 return image
}
async function materials(gpu,preview){
 if(typeof Image==='undefined')return
 // Canvas source images and the software rasterizer's diffuse fallbacks.
 const scans=(gpu?['veneer']:['pave','veneer','trunk']).map(async name=>{
  const image=new Image();image.src=name+'.webp';await image.decode();assets[name]=image
 })
 const pending=printFiles.slice()
 const batch=async()=>{while(pending.length)await loadPrint(pending.shift())}
 await Promise.all([...scans,batch(),batch(),batch(),...['fenestration','sprigs','clouds','botanical','finishes','panel'].map(async k=>{
  assets[k]=await atlas(k,preview&&(k==='sprigs'||k==='botanical'))
 })])
}
const crops={
 twig:['sprigs',2,35,622,574],sakura:['sprigs',642,0,608,612],reed:['sprigs',2,640,612,606],sage:['sprigs',636,662,611,590],
 tree:['botanical',0,0,625,476],blossom:['botanical',630,0,624,458],farTree:['botanical',0,0,625,626],bark:['botanical',304,518,19,77],
 flower:['botanical',0,628,625,625],ficus:['botanical',633,631,621,397],
 panel:['panel',0,0,54,58],marble:['finishes',632,3,612,614],
 storefront:['fenestration',631,631,619,619],cafe:['fenestration',3,631,619,619],
 glass:['fenestration',3,3,619,619],glass2:['fenestration',631,3,619,619],
 shopglass:['fenestration',167,635,327,611]
}
function surface(id){
 let [img,x,y,w,h]=crops[id]
 return canvas(w,h,(ctx)=>{
 ctx.drawImage(assets[img],x,y,w,h,0,0,w,h)
 if(id==='marble'){ctx.fillStyle='rgba(255,252,249,.47)';ctx.fillRect(0,0,w,h)}
 if(id==='tree'||id==='blossom'){
 ctx.globalCompositeOperation='destination-in'
 let g=ctx.createRadialGradient(w/2,h/2,w*.235,w/2,h/2,w*.468)
 g.addColorStop(0,'#fff');g.addColorStop(1,'#ffffff00')
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 // Leave dappled sky between the small branch systems of adjacent clusters.
 ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#fff'
 let j=93,rand=()=>((j=(Math.imul(1664525,j)+1013904223)>>>0)/4294967296)
 for(let k=0;k<640;k++){
 const X=w*rand(),Y=h*rand(),d=.4+.7*rand()
 ctx.beginPath()
 for(let i=0;i<6;i++){
 const a=X+(rand()-.5)*24,b=Y+(rand()-.5)*21
 ctx.moveTo(a+7*d,b);ctx.ellipse(a,b,7*d,3.4*d,6.28*rand(),0,PI*2)
 }
 ctx.fill()
 }
 }
 if(id==='glass'||id==='glass2'){
 let shade=ctx.createLinearGradient(0,0,0,h)
 shade.addColorStop(0,'#1b1a1975');shade.addColorStop(.15,'#1b1a1915');shade.addColorStop(.58,'#27364408');shade.addColorStop(1,'#1a292b50')
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
 }
 })
}
export async function create({blocks,layouts,spots,captions=[],arrival}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.078,340),canvas3=document.createElement('canvas'),gl=canvas3.getContext('webgl2',{powerPreference:'high-performance'}),renderer=gl?new T.WebGLRenderer({canvas:canvas3,context:gl}):await (await import('./soft.js?v=13')).software()
 // Flats are drawn at their real plan size while you are in them (see
 // truesize.js). ?true=off restores the squeezed rooms, ?true=2,6 limits it.
 // Every front door faces the landing, including on the software renderer.
 // Keep the earlier shared passages available for plan comparisons only.
 const passages=typeof location!=='undefined'&&new URLSearchParams(location.search).get('passages')==='keep'
 const hallDoors=passages&&new URLSearchParams(location.search).get('doors')!=='landing'
 // Lit strips and bulbs are drawn at least a pixel wide (see the 'light'
 // material). ?lines=plain restores their exact size, to compare.
 const steadyLines=typeof location==='undefined'||new URLSearchParams(location.search).get('lines')!=='plain'
 const thinLine={value:2.8/768}
 const real=(()=>{
  const pick=typeof location==='undefined'?null:new URLSearchParams(location.search).get('true')
  const all=layouts.map((q,i)=>i),chosen=!pick||pick==='all'?all:pick.split(',').map(Number).filter(n=>n>=1&&n<=8).map(n=>n-1)
  return trueSize(T,{blocks,layouts,collapse:!passages,flats:new Set(renderer.isWebGLRenderer&&typeof location!=='undefined'?chosen:[])})
 })()
 // Browser and offline builds share a single module graph. A headless
 // reader may also open a local dist/ build with an in-memory entry module.
 const modules=typeof Image==='undefined'
  ?await import(import.meta.url.startsWith('data:')?(await import('node:url')).pathToFileURL(process.cwd()+'/dist/stream.js').href:new URL('stream.js',import.meta.url))
  :await import('./stream.js?v=trace23p7')
 let previewTrees=!!(renderer.isWebGLRenderer&&arrival?.a>=0&&arrival.f>1)
 const mobile=matchMedia('(pointer:coarse)').matches
 const [store,probe]=await Promise.all([modules.assetsFor(renderer),environment(),materials(renderer.isWebGLRenderer,previewTrees)])
 const view=renderer.domElement;view.setAttribute?.('aria-label','Трёхмерная прогулка');$('scene').append(view)
 // Both profiles use the registered Kloppenheim 06 half-float radiance.
 // The inherited LDR probe remains a fallback for an unavailable file.
 async function environment(){
  if(!renderer.isWebGLRenderer||typeof Image==='undefined')return null
  {
   const net=typeof tourFile==='undefined'
   const probe=net?'./finishes/radiance.bin.range':'./finishes/radiance.bin?v=2'
   const data=await fetch(probe).then(r=>r.ok?r.arrayBuffer():null).then(async bytes=>
    net&&bytes?(await import('./radiance.js')).unpackSky(new Uint8Array(bytes)):bytes).catch(()=>null)
   if(data?.byteLength===786432){
    // Reassemble the exact half-float words from the three delta planes.
    const bytes=new Uint8Array(data),size=512*256
    const words=new Uint16Array(size*4),prev=[0,0,0]
    for(let i=0;i<size;i++){
     for(let c=0;c<3;c++){
      const d=bytes[i+c*size]+256*bytes[i+(c+3)*size]
      prev[c]=(prev[c]+((d>>1)^-(d&1)))&65535
     }
     words[4*i]=prev[0]+prev[1];words[4*i+1]=prev[1]
     words[4*i+2]=prev[2]+prev[1];words[4*i+3]=0x3c00
    }
    const t=new T.DataTexture(words,512,256,T.RGBAFormat,T.HalfFloatType)
    t.colorSpace=T.LinearSRGBColorSpace;t.minFilter=t.magFilter=T.LinearFilter
    return t
   }
  }
  assets.garden=await atlas('garden',false)
  const t=new T.Texture(assets.garden);t.colorSpace=T.SRGBColorSpace
  return t
 }
 if(probe){
  probe.mapping=T.EquirectangularReflectionMapping;probe.needsUpdate=true
  const pmrem=new T.PMREMGenerator(renderer)
  scene.environment=pmrem.fromEquirectangular(probe).texture
  scene.environment.name='Poly Haven · Kloppenheim 06'
  scene.environmentIntensity=.194
  pmrem.dispose();probe.dispose()
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.NoToneMapping
  renderer.toneMappingExposure=1.32
 }
 const lowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
 const cfg=globalThis.tourCamera?.state||{quality:'auto',lens:0,body:lowMotion?0:86,bob:lowMotion?0:87,inertia:lowMotion?0:78,blur:lowMotion?0:54,ev:0,sharp:48,fov:lowMotion?80:86,sensitivity:100}
 globalThis.tourCamera?.ready(!!renderer.isWebGLRenderer)
 // Start small on limited hardware, including laptops. A missing hint
 // leaves the decision to the measured frame times.
 const limited=typeof navigator!=='undefined'&&
  ((navigator.deviceMemory>0&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency>0&&navigator.hardwareConcurrency<=4))
 const constrained=mobile&&limited
 const lowQuality=()=>cfg.quality==='eco'||(cfg.quality==='auto'&&constrained)
 const scales=[1,.85,.70,.57,.46]
 let tier=0,autoScale=1,slow=0,fastTime=0,cooldown=0,lastQuality,lastFov
 const distortion=()=>renderer.isWebGLRenderer?cfg.lens*.00102:0
 function projection(){
  camera.aspect=innerWidth/innerHeight
  // Keep the presets inside 55–65 degrees vertically on narrow and wide
  // screens. The slider still permits an explicit wider or tighter lens.
  const a=clamp(camera.aspect,1.48,1.61)
  camera.fov=2*Math.atan(Math.tan(cfg.fov*PI/360)/a)*180/PI
  camera.updateProjectionMatrix();lastFov=cfg.fov
 }
 function resize(){
  const q=cfg.quality
  if(lastQuality!==q){
   tier=q==='auto'&&limited?2:0
   autoScale=scales[tier];cooldown=.45;slow=fastTime=0
  }
  lastQuality=q
  const level=q==='eco'?.72:q==='balanced'?.93:q==='ultra'?1.54:q==='high'?1.14:autoScale
  // Reserve space for the depth history and rays on high-DPI displays.
  const budget=mobile?1380000:q==='auto'?2073600:2870000
  renderer.setPixelRatio(min(devicePixelRatio*level,mobile?1.7:2,Math.sqrt(budget/(innerWidth*innerHeight))*level))
  renderer.setSize(innerWidth,innerHeight);projection()
 }
 function monitor(dt){
  if(lastQuality!==cfg.quality)resize()
  if(lastFov!==cfg.fov)projection()
  if(!renderer.isWebGLRenderer||cfg.quality!=='auto'||dt<=0)return
  if((cooldown-=dt)>0)return
  // Require a run of misses, never resize for a single upload. Above
  // 40 ms respond within eight frames. Recover slowly to avoid pumping.
  slow=max(0,slow+(dt>.04?2:dt>.024?1:-1.5))
  fastTime=max(0,fastTime+(dt<.018?dt:-dt*4))
  const down=slow>=16
  if(down&&tier<scales.length-1||fastTime>6&&tier>(limited?2:0)){
   tier+=down?1:-1;autoScale=scales[tier]
   slow=fastTime=0;cooldown=down?1.2:3;resize()
  }
 }
 function lensPoint(e){
  const r=view.getBoundingClientRect(),x=2*(e.clientX-r.left)/r.width-1,y=1-2*(e.clientY-r.top)/r.height
  const aspect=camera.aspect**2,k=1+distortion()*((x*x*aspect+y*y)/(1+aspect)-1)
  return new T.Vector2(x*k,y*k)
 }
 resize();addEventListener('resize',resize)
 scene.fog=new T.FogExp2(0xefece4,.0062)
 let climate=0
 const nightLights=new T.Group();scene.add(nightLights)
 const clock={value:0},gust={value:1}
 const coords=[[.508,.641,1],[-.246,.335,1],[.31,.88,1],[.31,.88,1],[.87,.48,-.38],[-.4,1,.31]]
 const sunDir=new T.Vector3(),weatherMode={value:0},dome=canvas(1024,1024,()=>{})
 const solarRig=store.gpu?await (await import('./skylight.js?v=render1')).daylight(scene,camera,renderer,mobile,clock,weatherMode,dome,sunDir):null
 const sky=solarRig?.sky||new T.Mesh(new T.SphereGeometry(240,42,26),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{skyMap:{value:dome},clock},
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform sampler2D skyMap;uniform float clock;
 void main(){
 vec3 d=normalize(v);vec2 q=d.xz/(1.+max(0.,d.y));
 vec2 drift=vec2(.018,.007)*sin(.059*clock)*smoothstep(.06,.4,d.y)*smoothstep(-.3,.74,-d.z);
 gl_FragColor=texture2D(skyMap,vec2(.5)+vec2(.497,-.497)*(q+drift));}`}))
 if(!solarRig)scene.add(sky)
 const ambient=new T.HemisphereLight(),sun=solarRig?.sun||new T.DirectionalLight()
 const airInfo=scene.userData.air={dome,sunDir,mode:0,time:0}
 function atmosphere(){
 if(!dome)return
 const c=dome.image.getContext('2d'),pixels=c.createImageData(1024,1024),data=pixels.data
 c.drawImage(assets.clouds,0,0)
 const noises=c.getImageData(0,0,1024,1024).data
 const low=climate===1,grey=climate===2||climate===3||climate===5,wet=climate===3
 const upper=[[50,128,197],[78,127,181],[123,152,176],[73,94,118],[86,148,199],[9,18,42]][climate]
 const lower=[[243,237,221],[255,188,117],[236,237,232],[180,192,201],[246,223,198],[56,76,106]][climate]
 const solar=low?[255,162,70]:[255,237,200],rim=low?[255,211,166]:[253,251,247]
 for(let j=0,m=0;j<1024;j++)for(let i=0;i<1024;i++,m+=4){
 let x=(i-512)/509,z=(j-512)/509,r2=x*x+z*z,y=max(0,(1-r2)/(1+r2))
 x*=1+y;z*=1+y
 let cosine=clamp(x*sunDir.x+y*sunDir.y+z*sunDir.z,-1,1)
 let a=1-cosine,light=grey?0:(.069/(1+7*a)+.21/(1+38*a)+.46/(1+530*a)+1.32/(1+a*23000))
 let depth=Math.pow(y,.53),k=158/(y+.14)
 let idx=4*(((Math.floor(480+k*z)&1023)*1024)+(Math.floor(530+k*x)&1023))
 let vapor=noises[idx]/255
 let cover=clamp((vapor-(grey?.22:.50))*4.42,0,1)
 cover=cover*cover*(3-2*cover)*min(1,y*6)
 let cloud=(.60+.362*noises[idx+1]/255+.036*noises[idx+2]/255-(wet?.25:grey?.112:0))
 for(let ch=0;ch<3;ch++){
 let base=lower[ch]+(upper[ch]-lower[ch])*depth
 data[m+ch]=base*(1-cover)+(grey?lower[ch]:rim[ch])*cloud*cover+solar[ch]*light*(1-.39*cover)
 }
 data[m+3]=255
 }
 c.putImageData(pixels,0,0);dome.needsUpdate=true
 }
 let solarGain=1,reflectionGain=1
 function weather(i){
 climate=airInfo.mode=weatherMode.value=i
 nightLights.visible=i===5||i===1
 gust.value=[.92,1.05,1.5,2.1,.63,.53][i]
 sunDir.set(...coords[i]).normalize()
 if(!solarRig)sun.position.copy(sunDir).multiplyScalar(111)
 sun.color.set([0xffe5bf,0xffbb71,0xfff9ec,0xc9d4e3,0xffdaa1,0xafcafa][i])
 sun.intensity=solarGain=[6.19,3.88,.54,.25,3.51,.15][i]
 ambient.color.set([0xd3e9ff,0xb9d5ff,0xe2edff,0xd2e6ff,0xc6e3ff,0x90bcff][i])
 ambient.groundColor.set([0xffecd6,0xffc7a3,0xe7e0d9,0xbec6c9,0xffdcbc,0xe4c6b2][i])
 scene.fog.color.set([0xf4ecdf,0xffd6a1,0xc3ced9,0x9cacc1,0xffedd9,0x213046][i])
 scene.fog.density=[.00412,.0059,.0101,.0164,.0116,.0105][i]
 scene.environmentIntensity=reflectionGain=[.194,.159,.177,.13,.197,.037][i]
 atmosphere();renderer.shadowMap.needsUpdate=true
 }
 weather(0)
 scene.add(ambient)
 if(!solarRig)scene.add(sun,sun.target)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 if(!solarRig){sun.castShadow=true;sun.shadow.mapSize.setScalar(min(renderer.capabilities?.maxTextureSize||4096,mobile?2048:4096));Object.assign(sun.shadow.camera,{left:-57,right:57,bottom:-57,top:57,near:1,far:195});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=mobile?.036:.017;sun.shadow.bias=mobile?-.000085:-.000052}
 const geo={limb:new T.CylinderGeometry(.26,.55,1,7),basin:new T.CylinderGeometry(.5,.5,1,72),box:new T.BoxGeometry(),tube:new T.CylinderGeometry(.5,.5,1,18),oval:new T.SphereGeometry(.5,14,10),plane:new T.PlaneGeometry(),ring:new T.TorusGeometry(.5,.032,8,64)}
 // Rounded edges on stitched upholstery
 const soft=geo.soft=new T.BoxGeometry(1,1,1,6,6,6)
 const pv=soft.attributes.position,nv=soft.attributes.normal
 for(let i=0;i<pv.count;i++){
 let p=new T.Vector3().fromBufferAttribute(pv,i),q=p.clone().clampScalar(-.34,.34)
 let n=p.clone().sub(q).normalize();q.addScaledVector(n,.16)
 pv.setXYZ(i,q.x,q.y,q.z);nv.setXYZ(i,n.x,n.y,n.z)
 }
 // Use a fine chamfer on the loose interior fittings. Preserve the original
 // corner bounds used for navigation and the architectural lightmap topology.
 function easedBox(r){
  const g=new T.BoxGeometry(1,1,1,3,3,3),{position:p,normal:n,uv}=g.attributes
  const inner=.5-r,edge=v=>Math.sign(v)*(abs(v)>.4?.5:inner)
  for(let i=0;i<p.count;i++){
   const v=new T.Vector3(edge(p.getX(i)),edge(p.getY(i)),edge(p.getZ(i)))
   const q=v.clone().clampScalar(-inner,inner),dir=v.sub(q).normalize()
   q.addScaledVector(dir,r)
   p.setXYZ(i,q.x,q.y,q.z);n.setXYZ(i,dir.x,dir.y,dir.z)
   uv.setXY(i,.5+edge(uv.getX(i)-.5),.5+edge(uv.getY(i)-.5))
  }
  g.computeBoundingBox();g.computeBoundingSphere();return g
 }
 geo.boundBook=easedBox(.038);geo.eased=easedBox(.008)
 const mats={},maps={}
 const artSites=[],printSurfaces=new Map(),detailed=new Set(assets.coverFull?[10]:[])
 // Keep a single request per photograph even when several walls share it.
 function resolvePrint(k){
  if(detailed.has(k))return
  detailed.add(k)
  loadPrint(k,true).then(()=>{
   for(const paint of printSurfaces.get(k))paint()
  }).catch(()=>{detailed.delete(k)})
 }
 let artX=Infinity,artZ=Infinity,artFloor=-1
 function nearbyArt(){
  if(focus<0||parked||typeof Image==='undefined')return
  const [x,z]=local(pos.x,pos.z,focus)
  if(artFloor===floorIndex&&abs(x-artX)+abs(z-artZ)<.36)return
  artX=x;artZ=z;artFloor=floorIndex
  for(const site of artSites){
   if(site.key&&(!requested||site.key!==activeRoom))continue
   if(!detailed.has(site.k)&&hypot(x-site.x,z-site.z)<3.05)resolvePrint(site.k)
  }
 }
 // Preserve the original photographic proportions, with a printed mat and credit.
 function print(k,ratio){
  const id='print'+k+'_'+Math.round(ratio*100)
  if(!mats[id]){
   const side=mobile?1024:renderer.isWebGLRenderer?1920:1280
   const width=Math.round(min(1,ratio)*side)
   const draw=(c,w,h)=>{
    c.save()
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
    c.scale(w/512,w/512)
    h=h*512/w;w=512
    const photo=assets['gh'+k],logo=assets['ghgolden-house']
    const strip=max(42,Math.round(h*.112)),viewH=h-strip
    c.fillStyle='#f6f0e4';c.fillRect(0,0,w,h)
    const scale=max(w/photo.width,viewH/photo.height)
    const sw=w/scale,sh=viewH/scale
    c.drawImage(photo,(photo.width-sw)*.5,(photo.height-sh)*.5,sw,sh,0,0,w,viewH)
    c.drawImage(logo,14,h-strip/2-11,181,22)
    c.fillStyle='#554736';c.font='18px Arial';c.textAlign='right';c.textBaseline='middle'
    c.fillText(captions[k]||'Assalom Bog’lar',w-14,h-strip*.5,278)
    c.restore()
   }
   const map=canvas(width,Math.round(width/ratio),draw)
   if(map){
    if(!printSurfaces.has(k))printSurfaces.set(k,[])
    printSurfaces.get(k).push(()=>{
     const cv=map.image
     draw(cv.getContext('2d'),cv.width,cv.height)
     map.needsUpdate=true
    })
    map.anisotropy=8
    map.wrapS=map.wrapT=T.ClampToEdgeWrapping
   }
   mats[id]=new T.MeshLambertMaterial({map})
   mats[id].userData.photo=k
  }
  return id
 }
 // The reflection probe sees the same court and sky as the visitor. Sample it
 // with box projection for the opposite block, leaving sky rays uncorrected.
 const reflection={value:null}
 const elevations=solarRig?(await import('./frontages.js?v=render1')).frontages(reflection,weatherMode,real):null
 function glazing(mat,id){
  // Real shop windows look through to the fitted interior.
  mat.map=null
  {mat.transparent=true;mat.depthWrite=false;mat.side=T.DoubleSide;mat.forceSinglePass=true}
  mat.customProgramCacheKey=()=>'reflective-glass'
  mat.onBeforeCompile=program=>{
   program.uniforms.courtMap=reflection
   program.uniforms.weather=weatherMode
   const shared='varying vec3 panePos,paneNormal; varying vec2 paneUv,paneSize; varying float resident;\n'
   program.vertexShader=shared+program.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    mat4 paneModel=modelMatrix*instanceMatrix;
    panePos=(paneModel*vec4(position,1.)).xyz;
    paneNormal=normalize(mat3(paneModel)*normal);
    paneUv=uv;
    paneSize=vec2(length(paneModel[0].xyz),length(paneModel[1].xyz));
    resident=fract(sin(dot(paneModel[3].xyz,vec3(8.6,73.3,17.1)))*4317.3);
   `)
   program.fragmentShader=shared+'uniform samplerCube courtMap; uniform float weather;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 eyeRay=normalize(panePos-cameraPosition);
    vec3 ray=reflect(eyeRay,paneNormal);
    // Only project the probe inside the court. Passing the outermost bay
    // should not fold the cubemap back over the pane at oblique angles.
    vec2 bounds=vec2(27.5,22.8);
    vec2 wall=(bounds-sign(ray.xz)*clamp(panePos.xz,-bounds+.01,bounds-.01))/max(abs(ray.xz),vec2(.00001));
    float hit=min(wall.x,wall.y);
    vec3 target=panePos+ray*clamp(hit,0.,120.);
    float outside=smoothstep(-.18,.44,max(abs(panePos.x)-bounds.x,abs(panePos.z)-bounds.y));
    vec3 sampleRay=mix(normalize(target-vec3(0.,5.,4.)),ray,max(outside,smoothstep(42.,56.,target.y)));
    float viewCos=clamp(abs(dot(eyeRay,paneNormal)),0.,1.);
    float grazing=pow(1.-viewCos,4.);
    vec2 edges=min(paneUv,1.-paneUv)*paneSize;
    float edge=min(edges.x,edges.y);
    vec3 reflected=textureLod(courtMap,sampleRay,.42+.52*resident).rgb*vec3(.83,.952,1.);
    float night=step(4.5,weather);
    float amber=1.-step(.49,abs(weather-1.));
    // Low-iron double glazing. Keep the reverse face almost transparent.
    float front=gl_FrontFacing?1.:0.;
    float edgeDark=1.-smoothstep(.002,.018,edge);
    float shop=step(2.34,paneSize.y);
    float fresnel=mix(.034,.257+.19*shop-.116*night,front)+.48*grazing+.055*edgeDark;
    diffuseColor.a=min(.77,fresnel);
    outgoingLight=(reflected*(1.-.31*shop)+.005)*(1.-.43*edgeDark);
    #include <opaque_fragment>`)
  }
 }
 function scanned(name){
  if(store.gpu)return null
  const size=renderer.isWebGLRenderer&&!mobile?2048:1024
  const t=canvas(size,size,c=>c.drawImage(assets[name],0,0,size,size))
  if(!t)return new T.Texture()
  t.anisotropy=min(8,renderer.capabilities?.getMaxAnisotropy()||4)
  return t
 }


 function material(id){
 if(mats[id])return mats[id]
 if(elevations&&id==='railPane')return mats[id]=elevations.rail
 if(elevations&&(id==='glass'||id==='glass2'||id==='bayPanel'))return mats[id]=elevations.room
 let leaf=['twig','sakura','reed','sage','tree','farTree','blossom','bush','flower','ficus'].includes(id)
 if(id in crops || id==='bush')maps[id]=surface(id==='bush'?'flower':id)
 else if(id==='glow')maps[id]=canvas(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#ffe2af8a');g.addColorStop(.2,'#ffdaa347');g.addColorStop(.5,'#ffca8021');g.addColorStop(1,'#ffb46a00');c.fillStyle=g;c.fillRect(0,0,128,128)})
 else if(id==='ao')maps[id]=canvas(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#21180495');g.addColorStop(.55,'#25190145');g.addColorStop(1,'#25190100');c.fillStyle=g;c.fillRect(0,0,128,128)})
 else if(['bitumen','parquet','concrete'].includes(id))maps[id]=texture(id==='parquet'?'oak':'stone')
 else if(!['plain','inlay','light','water','porcelain','brass','chrome'].includes(id))maps[id]=texture(id)
 if(id==='pave')maps[id]=scanned('pave')
 if(id==='bark')maps[id]=scanned('trunk')
 if((id==='wood'||id==='oak')&&maps[id]){
  const under=maps[id].image
  maps[id]=canvas(1024,1024,(c,w,h)=>{
   c.drawImage(under,0,0,w,h)
   c.translate(w,0);c.rotate(PI/2)
   c.globalAlpha=id==='oak'?.53:.85
   c.drawImage(assets.veneer,0,0,w,h)
  })
 }
 const config={map:maps[id]||null,side:leaf?T.DoubleSide:T.FrontSide,alphaTest:leaf?.43:0}
 let mat=['glow','light','ao','glass','glass2','cafe','storefront','shopglass','skyline'].includes(id)?new T.MeshBasicMaterial(config):new T.MeshLambertMaterial(config)
 if(id==='inlay'&&renderer.isWebGLRenderer&&steadyLines){
  // Brass lines and joints set in the stone floor. Down a long corridor they
  // are a fraction of a pixel across and would flicker between metal and
  // stone, like a light flashing along the wall. Where a line is thinner
  // than a pixel it takes the stone's tone in proportion.
  mat.onBeforeCompile=program=>{
   program.vertexShader='varying vec2 inlayAcross;\n'+program.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    inlayAcross=vec2(0.,1.);
    #ifdef USE_INSTANCING
    {
     float wide=length(instanceMatrix[0].xyz),deep=length(instanceMatrix[2].xyz);
     inlayAcross=wide<deep?vec2(position.x*wide,wide):vec2(position.z*deep,deep);
    }
    #endif`)
   program.fragmentShader='varying vec2 inlayAcross;\n'+program.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float inlaySeen=clamp(inlayAcross.y/max(1e-6,fwidth(inlayAcross.x)),0.,1.);
    diffuseColor.rgb=mix(vec3(.63,.645,.66),diffuseColor.rgb,inlaySeen);`)
  }
  mat.customProgramCacheKey=()=>'inlay-steady'
 }
 if(renderer.isWebGLRenderer&&['glass','glass2','shopglass','storefront','cafe'].includes(id))glazing(mat,id)
 if(renderer.isWebGLRenderer&&id==='bark'){
  mat=new T.MeshStandardMaterial({...config,color:0xb9babd,roughness:.87,normalScale:new T.Vector2(.69,.69)})
 }
 if(['porcelain','chrome','brass'].includes(id)){
 const finish={porcelain:[.234,.025,8],brass:[.34,.68,9],chrome:[.218,.79,10]}[id]
 if(renderer.isWebGLRenderer)mat=new T.MeshStandardMaterial({roughness:finish[0],metalness:finish[1],envMapIntensity:1.19})
 mat.userData.surface=finish[2]
 }
 if(id==='glow'){mat.transparent=true;mat.depthWrite=false;mat.blending=T.AdditiveBlending;mat.userData.glow=true}
 if(id==='light'&&renderer.isWebGLRenderer&&steadyLines){
  // A lit strip narrower than a pixel lands on different samples from one
  // frame to the next: it sparkles, and so do its bloom and its reflection
  // in the floor. Draw every lit piece at least 1.4 pixels across and dim it
  // by as much as it grew, so the light it gives stays about the same.
  mat.onBeforeCompile=program=>{
   program.uniforms.thinLine=thinLine
   program.vertexShader='uniform float thinLine;\nvarying float thinFade;\n'+program.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    thinFade=1.;
    #ifdef USE_INSTANCING
    {
     vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     float depth=max(0.,-(modelViewMatrix*instanceMatrix*vec4(transformed,1.)).z);
     float least=thinLine*depth/projectionMatrix[1][1];
     vec3 grow=clamp(least/max(size,vec3(1e-5)),vec3(1.),vec3(6.));
     transformed*=grow;
     thinFade=1./max(grow.x,max(grow.y,grow.z));
    }
    #endif`)
   program.fragmentShader='varying float thinFade;\n'+program.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=thinFade;')
  }
  mat.customProgramCacheKey=()=>'light-steady'
 }
 if(id==='ao'){mat.transparent=true;mat.depthWrite=false}
 // Pool colour is diffuse. Its reflected view and surface normal are composed once below.
 if(id==='water'){mat=new T.MeshPhongMaterial({shininess:72,specular:0xeeeeee})}
 if(renderer.isWebGLRenderer&&['marble','pave','stone','tile','wood','oak','linen','panel','plaster','sandstone','parquet','bitumen','concrete'].includes(id)){
 const rough={parquet:.58,bitumen:.93,concrete:.82,sandstone:.76,plaster:.86,marble:.49,pave:.89,stone:.63,tile:.46,wood:.52,oak:.54,linen:.94,panel:.45}[id]
 mat=new T.MeshStandardMaterial({...config,roughness:rough,metalness:id==='panel'?.25:0})
 if(!mobile&&['oak','linen'].includes(id)){
 mat.bumpMap=maps[id];mat.bumpScale=id==='linen'?.00064:.0017
 }
 }
 if(['oak','stone','pave','grass','marble','tile','wood','base','panel','plaster','sandstone','parquet','bitumen','concrete'].includes(id)){
 let scale={parquet:3.19,bitumen:4,concrete:3.1,oak:2.8,stone:2.4,pave:2.4,grass:4,marble:1.95,tile:1.85,wood:4,base:3,panel:.79,plaster:2.3,sandstone:2.75}[id]
 mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vMapUv=uv*(abs(normal.y)>.5?sz.xz:(abs(normal.x)>.5?sz.zy:sz.xy))/'+scale.toFixed(2)+';\n#ifdef USE_BUMPMAP\nvBumpMapUv=vMapUv;\n#endif\n')}
 const uvHook=mat.onBeforeCompile
 mat.onBeforeCompile=shader=>{
  uvHook(shader)
  // Timber reflects direct light through a broad fibre lobe with a narrower
  // satin glint. Both lobes use the scanned normals and roughness variation.
  if(id==='wood')shader.fragmentShader=shader.fragmentShader.replace(
   '#include <lights_physical_pars_fragment>',
   T.ShaderChunk.lights_physical_pars_fragment.replace(
    'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );',
    `PhysicalMaterial satin=material;
     satin.roughness=sqrt(min(1.,material.roughness*material.roughness+.34));
     reflectedLight.directSpecular += irradiance * mix(
      BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, satin ),
      BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material ),.072);`))
  const k=id==='plaster'?2.14:id==='sandstone'?1.51:id==='bitumen'?2.18:id==='parquet'?1.27:id==='concrete'?1.89:1
  const grain=['plaster','sandstone','parquet','concrete','wood','marble','stone'].includes(id)
  const broad=id==='pave'||id==='plaster'||id==='stone'||id==='bitumen'
  shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
   ${grain?'vMapUv+=fract(instanceMatrix[3].xz*vec2(.309,.423)+instanceMatrix[3].y*.569);':''}
   #ifdef USE_NORMALMAP
    vNormalMapUv=vMapUv;
   #endif
   #ifdef USE_AOMAP
    vAoMapUv=vMapUv;
   #endif
   #ifdef USE_ROUGHNESSMAP
    vRoughnessMapUv=vMapUv;
   #endif
   #ifdef USE_BUMPMAP
    vBumpMapUv=vMapUv;
   #endif
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   diffuseColor.rgb*= ${k.toFixed(3)};
   ${id==='parquet'?'diffuseColor.rgb*=vec3(1.174,1.019,.869);':''}
   ${broad?'diffuseColor.rgb*=.995+.045*sin(dot(vMapUv,vec2(.713,1.13))+.59*sin(vMapUv.x*2.7))+.04*sin(dot(vMapUv,vec2(2.81,-.88)));':''}
   ${id==='plaster'?'diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb,.894);':''}
   ${id==='concrete'?'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.32,.55,.13))),vColor.rgb,.29);':''}
  `)
  // Fine crystal and fibre below the resolution of the streamed scans, in metres.
  const fine={marble:['crystal',.4,.4,.00012],stone:['crystal',.4,.3,.00014],tile:['crystal',.4,.16,.00006]}[id]
  if(fine&&store.gpu)surfaceGrain(shader,{kind:fine[0],tiles:[scale/fine[1],scale/fine[1]],tint:fine[2],depth:fine[3]})
  // Inverse of the neutral-axis range packing in build/surfaces.cjs.
  if(id==='pave'&&store.gpu)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;',`
   vec4 pigment=sRGBTransferOETF(sampledDiffuseColor);
   pigment.rb=mix(pigment.gg,pigment.rb,1./3.)+vec2(12.,-13.)/255.;
   diffuseColor*=sRGBTransferEOTF(pigment);
   vec2 slabs=vMapUv*vec2(3.,6.);
   slabs.x+=.5*mod(floor(slabs.y),2.);
   vec2 cell=floor(slabs);
   float oxide=fract(52.982*fract(dot(cell,vec2(.06711,.00584))))-.5;
   float patina=smoothstep(.34,.57,pigment.g)-.5;
   diffuseColor.rgb*=1.+vec3(.23,.192,.155)*oxide+.13*patina;
  `)).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor*(.88+oxide*.18)-.13*patina,.49,1.);
  `)
 }
 mat.userData.scale=scale;mat.customProgramCacheKey=()=>id
 }
 if(leaf){
 mat.userData.foliage=true
 mat.alphaTest=id==='tree'||id==='blossom'?.416:.35
 if(maps[id])maps[id].anisotropy=4
 mat.onBeforeCompile=program=>{
 program.uniforms.breeze=clock
 program.uniforms.leafSun={value:sunDir}
 program.uniforms.leafWeather=weatherMode
 program.uniforms.gust=gust
 program.vertexShader='uniform float breeze,gust;\n'+program.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec3 trunk=instanceMatrix[3].xyz;
 float phase=trunk.x*.68+trunk.z*.53+breeze*1.34;
 float bend=sin(phase)+.46*sin(phase*1.85+uv.x*2.7);
 transformed.x+=gust*bend*.023*uv.y*uv.y;
 transformed.z+=gust*bend*.012*uv.y;`)
 program.fragmentShader=program.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float leafEdge=smoothstep(.06,.59,length(vMapUv-.5));
 diffuseColor.rgb*=(.65+.56*vMapUv.y+.085*leafEdge)*vec3(.956,1.012,.931);`)
 // Backlit leaf tissue scatters skylight toward an observer under the canopy.
 program.fragmentShader='uniform vec3 leafSun; uniform float leafWeather;\n'+program.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 vec3 rays=(viewMatrix*vec4(leafSun,0.)).xyz;
 float rim=pow(max(0.,dot(-rays,normalize(vViewPosition))),2.);
 float day=leafWeather>4.5?.11:(leafWeather<1.5||leafWeather>3.5?1.:.46);
 reflectedLight.indirectDiffuse+=diffuseColor.rgb*day*(.052+.24*rim)*vec3(1.,1.04,.66);`)
 }
 mat.customProgramCacheKey=()=>id
 }
 if(id==='ripples')mat.userData.pool=true
 if(id==='pave')mat.userData.street=true
 if(id==='marble')mat.userData.polish=true
 return mats[id]=mat
 }
 const bedsForEye=[]
 const obj=new T.Object3D(),tmp=new T.Color()
 let legacy=false,batch={},colliders=[],parent=scene,localZ=1,offsetX=0,offsetZ=0,turn=0
 const cosQ=[1,0,-1,0],sinQ=[0,1,0,-1]
 function mapped(x,z){return [offsetX+cosQ[turn]*x-sinQ[turn]*z,offsetZ+sinQ[turn]*x+cosQ[turn]*z*localZ]}
 function part(shape,x,y,z,w,h,d,color,id='plain',ry=0,rx=0,rz=0){
 obj.position.set(offsetX+cosQ[turn]*x-sinQ[turn]*z,y,offsetZ+sinQ[turn]*x+cosQ[turn]*z*localZ);obj.scale.set(w,h,d);obj.rotation.set(rx*localZ,ry-turn*PI/2,rz,'YXZ');obj.updateMatrix()
 if(id.startsWith('print')){
  const [u,v]=mapped(x,z)
  artSites.push({x:u,z:v,k:mats[id].userData.photo})
 }
 let k=shape+':'+id+(legacy?':classic':'')
 // Keep close-range tree detail in spatial batches. A glimpse through one
 // window should never submit every folded leaf in all four streets.
 if(shape==='crownSprig'||shape==='leaflet')k+='::'+Math.floor(x/14)+'/'+Math.floor(z/14)
 ;(batch[k]??=[]).push([obj.matrix.clone(),color])
 }
 function box(x,y,z,w,h,d,c,m,r=0,rx=0,rz=0){part('box',x,y,z,w,h,d,c,m,r,rx,rz)}
 function cyl(x,y,z,w,h,c,m='plain',d=w,rx=0,rz=0){part('tube',x,y,z,w,h,d,c,m,0,rx,rz)}
 function ball(x,y,z,w,h,d,c,r=0){part('oval',x,y,z,w,h,d,c,'plain',r)}
 function shadow(x,z,w,d,y=.016){part('plane',x,y,z,w,d,1,0xffffff,'ao',0,-PI/2*localZ)}
 function glow(x,y,z,w,h,rot=0,rx=0,tint=0xc68745){part('plane',x,y,z,w,h,1,tint,'glow',rot,rx*localZ)}
 function hit(x,z,w,d,soft=false){colliders.push([...mapped(x,z),(turn%2?d:w)*.5,(turn%2?w:d)*.5,soft])}
 function flush(cast=true){
 for(let [key,all] of Object.entries(batch)){
 let [shape,id,variant]=key.split(':'),mesh=new T.InstancedMesh(geo[shape],material(id),all.length)
 if(variant)mesh.userData.classic=true
 if(id==='herbage'){
  const total=mesh.count
  if(parent===scene)bedsForEye.push({mesh,range:shape==='leaflet'||shape==='crownSprig'?32:21})
  mesh.onBeforeRender=(r,s,c)=>{
   const bounds=mesh.boundingSphere
   const remote=bounds&&c.position.distanceTo(bounds.center)>bounds.radius+(shape==='leaflet'||shape==='crownSprig'?32:21)
   const fraction=lowQuality()?.29:cfg.quality==='balanced'?.72:1
   mesh.count=remote?0:Math.ceil(total*fraction)
  }
  mesh.onAfterRender=()=>mesh.count=total
 }
 all.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tmp.set(c))})
 if(elevations&&mesh.material===elevations.room)elevations.attach(mesh,parent,id==='bayPanel')
 // Tighter bounds are critical for the tall facades and long corridors.
 if(all.length>1){
  mesh.computeBoundingBox()
  mesh.boundingSphere=mesh.boundingBox.getBoundingSphere(new T.Sphere())
  if(mesh.material.userData.foliage)mesh.boundingSphere.radius+=.12
 }
 mesh.receiveShadow=true;mesh.castShadow=cast&&id!=='herbage'&&!['ripples','glow','ao','light','lampLinen','glass','glass2','bayPanel','railPane','water','storefront','cafe','shopglass'].includes(id);parent.add(mesh)
 }
 batch={}
 }
 const signMats={}
 function sign(text,x,y,z,w,h,rot=0,bg='#223831',fg='#fff1cb'){
 const k=text+bg+fg
 if(text==='GOLDEN HOUSE'&&!signMats[k]){
  signMats[k]=new T.MeshBasicMaterial({map:canvas(768,136,c=>{
   c.fillStyle='#fbf6e8';c.fillRect(0,0,768,136)
   c.drawImage(assets['ghgolden-house'],42,26,684,83)
  })})
 }
 if(!signMats[k])signMats[k]=new T.MeshBasicMaterial({map:canvas(512,128,(c)=>{c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='bold '+Math.min(92,760/text.length,100*h/w*4)+'px Arial';c.fillText(text,256,67,482)})})
 let m=new T.Mesh(geo.plane,signMats[k]);m.position.set(x,y,z);m.rotation.y=rot;m.scale.set(w,h,1);parent.add(m)
 }
 const metal=0x393834,gold=0xb38b50,ivory=0xfffaee,oak=0xc1946d,white=0xffffff,wall=0xf4f1eb,soil=0x544737
 const H=3.25,top=15
 // Fluted bark with a buttressed foot and open-ended tapering limbs
 geo.bough=new T.CylinderGeometry(.238,.536,1,6,1,true)
 geo.shoot=new T.CylinderGeometry(.148,.51,1,4,1,true)
 geo.bole=new T.CylinderGeometry(.305,.47,1,13,5,true)
 {
 let v=geo.bole.attributes.position,uv=geo.bole.attributes.uv
 for(let i=0;i<v.count;i++){
 const x=v.getX(i),z=v.getZ(i),t=v.getY(i)+.5,a=Math.atan2(x,z)
 const b=1+.063*sin(5*a+t*1.6)+.04*cos(a*4-.5*t)+(.68+.28*sin(5*a))*Math.exp(-t*10)
 v.setXYZ(i,x*b+.13*sin(t*PI),t-.5,z*b+.056*sin(t*PI*2))
 uv.setXY(i,uv.getX(i),2*uv.getY(i))
 }
 geo.bole.computeVertexNormals()
 }
 // Bend leaf sprays around their branch. Upward normals soften cross-plane seams.
 for(let [name,bend] of [['sprayLeaf',.17],['canopy',.25]]){
 const g=geo[name]=new T.PlaneGeometry(1,1,2,name==='canopy'?2:1),p=g.attributes.position
 for(let i=0;i<p.count;i++){
 let x=p.getX(i),y=p.getY(i)
 p.setXYZ(i,x,y-.14*x*x, bend*(1-4*x*x-2*y*y)+.12*x*y)
 }
 g.computeVertexNormals()
 }
 function limb(x,y,z,X,Y,Z,r,type='bough',tone=0xdedce1){
 const dx=X-x,dy=Y-y,dz=Z-z
 part(type,(x+X)/2,(y+Y)/2,(z+Z)/2,r,hypot(dx,dy,dz),r,tone,'bark',Math.atan2(dx,dz),Math.atan2(hypot(dx,dz),dy))
 }
 // Additional leaves and stems are anchored in real space, with darker lower faces.
// Keep their random stream separate from layout, interiors and the fountain.
let plantSeed=4831
const prand=()=>((plantSeed=(Math.imul(1664525,plantSeed)+1013904223)>>>0)/4294967296)
function rosette(kind,count){
 const p=[],uv=[],ids=[],v=[]
 function add(x,y,z,width,a,shade,t,w){
  let i=p.length/3
  for(let u of [-1,1]){
   p.push(x+u*width*cos(a),y,z-u*width*sin(a))
   uv.push((u+1)*.5,t)
   v.push(shade.r*w,shade.g*w,shade.b*w)
  }
  if(t)ids.push(i-2,i,i-1,i-1,i,i+1)
 }
 const shade=new T.Color()
 for(let i=0;i<count;i++){
  const a=i*2.399+.63*prand(),fib=kind==='sward',foliage=kind==='leaflet',sedge=kind==='sedge'
  let R=prand(),x=0,z=0
  if(foliage){
   const r=.056+.137*R,u=.37*prand()
   shade.set(i%4?0x8fa846:0xadc366)
   x=sin(a)*u;z=cos(a)*u
   const y=prand()*.43-.12,h=(.43-prand())*r
   add(x,y,z,.002,a,shade,0,.46)
   add(x+.52*r*sin(a),y+h*.69+.024,z+.52*r*cos(a),r*.264,a+.19,shade,.55,.79)
   add(x+r*sin(a),y+h,z+r*cos(a),.001,a+.48,shade,1,1.15)
  }else if(fib){
   shade.set(i%5?0x93ad55:0xb0ba73)
   x=(prand()-.5)*.216;z=(prand()-.5)*.216
   let j=p.length/3,w=.006+.003*prand()
   p.push(x-w*cos(a),0,z+w*sin(a),x+w*cos(a),0,z-w*sin(a),x+.037*sin(a),.026+R*.066,z+.037*cos(a))
   uv.push(0,0,1,0,.5,1)
   for(const k of [.28,.36,1.13])v.push(k*shade.r,k*shade.g,k*shade.b)
   ids.push(j,j+1,j+2)
  }else{
   shade.set(sedge?[0x8ca45c,0xb7b763,0x768c4d,0x8da059][i%4]:i%3?0x8da15f:0xb9b46e)
   const h=(.76+.43*prand())*(1-.53*R),r=.09+.58*R,w=.005+.013*prand()
   add(.11*sin(a),0,.11*cos(a),w*.66,a,shade,0,.28)
   add(r*.36*sin(a),h*.54,r*.36*cos(a),w,a-.26,shade,.42,.78)
   add(r*.7*sin(a),h*.89,r*.7*cos(a),w*.64,a+.23,shade,.8,1.02)
   add(r*sin(a),h-.17*R,r*cos(a),.001,a+.42,shade,1,1.24)
   if(!sedge&&i%3===0){
    shade.set(i%2?0xe5d7ad:0xf4eace)
    add(r*sin(a),h-.17*R,r*cos(a),.014,a+.42,shade,.92,.89)
    add((r+.06)*sin(a),h-.17*R+.18,(r+.06)*cos(a),.005,a+.27,shade,1,1.11)
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [k,data,size] of [['position',p,3],['uv',uv,2],['color',v,3]])g.setAttribute(k,new T.Float32BufferAttribute(data,size))
 g.setIndex(ids);g.computeVertexNormals()
 geo[kind]=g
}
if(renderer.isWebGLRenderer){
 rosette('sedge',mobile?10:19);rosette('plume',mobile?17:35)
 rosette('leaflet',mobile?9:17);rosette('sward',mobile?9:17)
 const leaves=mats.herbage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 leaves.userData.foliage=true
 leaves.onBeforeCompile=p=>{
  p.uniforms.gardenTime=clock;p.uniforms.gardenSway=gust
  p.vertexShader='uniform float gardenTime,gardenSway;\n'+p.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 pivot=instanceMatrix[3].xyz;
   float dist=distance(cameraPosition,pivot);
   float wind=sin(pivot.x*.69+pivot.z*.5+gardenTime*1.34)+.28*sin(pivot.x+gardenTime*2.9+uv.y);
   transformed.x+=wind*gardenSway*uv.y*.022;
   transformed.z+=wind*gardenSway*uv.y*.013;
   float farFade=pivot.y>1.?32.:21.;
   transformed*=1.-smoothstep(farFade*.45,farFade,dist);`)
 }
}
function bushTussock(x,z,h,yaw){
 if(renderer.isWebGLRenderer)part('plume',x,.042,z,h,h,h,0xddeacf,'herbage',yaw)
}
function sideSpray(x,y,z,X,Y,Z,a,r,pink){
 for(const d of [-1,1]){
  const b=a+d*(1+.72*prand()),u=.4+.58*prand()
  const x1=x+(X-x)*.38,y1=y+(Y-y)*.38,z1=z+(Z-z)*.38
  const x2=x1+u*sin(b),y2=y1-.15+.59*prand(),z2=z1+u*cos(b)
  limb(x1,y1,z1,x2,y2,z2,r*.097,'shoot')
  for(let k=0;k<2;k++){
   const angle=b+(k?1.57:.013),w=prand()*.31+.25
   const xx=x2+w*sin(angle),yy=y2+prand()*.47-.12,zz=z2+w*cos(angle)
   limb(x2,y2,z2,xx,yy,zz,r*.041,'shoot')
   part('sprayLeaf',xx,yy+w*.46,zz,w*1.39,w*1.31,.59,pink?0xf4e9dd:0xbfd3b4,pink?'sakura':'twig',angle,.43+prand()*.65,prand()-.5)
   part('leaflet',xx,yy,zz,.7,.8,.71,pink?0xc8ae8b:0xaed0b8,'herbage',angle,.42)
  }
 }
}
function finishBeds(){
 if(!renderer.isWebGLRenderer)return

 // Separate batches let frustum culling and distance remove the fine grass.
 const carry=batch;batch={}
 for(const [x,z,w,d] of beds){
  const arc=min(1.83,min(w,d)*.48)
  const tx=w/2-arc,tz=d/2-arc
  const density=mobile?2.64:8.15
  for(let i=0;i<w*d*density;i++){
   const u=(prand()-.5)*w,v=(prand()-.5)*d
   if(hypot(max(0,abs(u)-tx),max(0,abs(v)-tz))>arc-.312)continue
   const t=.59+.51*prand(),g=.62+.26*cos(u*.76)+.29*prand()
   if(i%13===0)part('leaflet',x+u,.051,z+v,.58,.21,.58,0x99b474,'herbage',u*2,.16)
   part('sward',x+u,.045,z+v,t,g,t,i%4?0xccdfab:0xe2dfbf,'herbage',prand()*PI)
  }
  for(let i=0;i<(w+d)*1.18;i++){
   const side=prand()<.5?-1:1
   const X=x+(prand()-.5)*2*tx,Z=z+side*(d/2-.68-prand()*.19)
   const h=.31+prand()*.49
   part('plume',X,.04,Z,h*.89,h,h*.89,i%3?0xe7eccf:0xf4dec6,'herbage',prand()*PI)
  }
  flush(false)
 }
 batch=carry
 for(let d of [-1,1]){
  for(let i=0;i<42;i++){
   const a=1.34*prand()-.67,r=4.18+.38*prand(),h=.29+.33*prand()
   part('plume',d*r*cos(a),.015,1+r*sin(a),h*.65,h,h*.65,0xb0ce9a,'herbage',prand()*PI)
  }
 }
}

 // Twigs built from tapered segments and folded leaf blades. A branch is
// instanced at the end of a real limb. Tints and bend vary with its height.
function twigMesh(){
 const p=[],v=[],uv=[],ix=[]
 const pos=(x,y,z,w,c,t,u)=>{
  p.push(x,y,z);v.push(c.r*w,c.g*w,c.b*w);uv.push(u,t)
 }
 const brown=new T.Color(0x786343)
 for(let j=-1;j<2;j++){
  const f=j===0?0:.16,end=j===0?.62:.51
  const point=t=>[j*(t-f)*.86,.29*t+.07*sin(t*5)+.14*j*t,t]
  let prev
  for(let k=0;k<6;k++){
   const t=f+(end-f)*k/5,[x,y,z]=point(t),w=.0075-.0012*k,base=p.length/3
   for(let m=0;m<3;m++){
    pos(x+w*cos(m*2.094),y+w*sin(m*2.094),z,1,brown,t,.5)
    if(k){const next=(m+1)%3;ix.push(prev+m,prev+next,base+m,base+m,prev+next,base+next)}
   }
   prev=base
  }
  for(let k=0;k<(mobile?7:12);k++){
   const t=f+(end-f)*(.13+.865*(k+.16)/(mobile?7:12))
   const [x,y,z]=point(t),base=p.length/3
   const a=(k%2?1:-1)*(1.07+.39*sin(13*k+j*7))+.51*j
   const r=.105+.032*sin(k*4.33+j),dx=sin(a)*r,dz=cos(a)*r
   const dy=.037*cos(41*t+j*7)-.016,sw=.022*sin(25*t)
   const c=new T.Color([0x779746,0x99b857,0x689047,0x91ae5a,0x73943f][(k+2+j)%5])
   pos(x,y,z,.43,c,t,0)
   pos(x+.43*dx+.258*dz,y+.51*dy+sw,z+.43*dz-.258*dx,.74,c,t+.04,.5)
   pos(x+.51*dx,y+.5*dy+.022,z+.51*dz,.96,c,t+.06,.5)
   pos(x+.43*dx-.258*dz,y+.51*dy-sw,z+.43*dz+.258*dx,.83,c,t+.04,.5)
   pos(x+dx,y+dy,z+dz,1.24,c,t+.15,1)
   ix.push(base,base+1,base+2,base+2,base+1,base+4,base,base+2,base+3,base+3,base+2,base+4)
  }
 }
 const g=geo.crownSprig=new T.BufferGeometry()
 for(const [name,a,n] of [['position',p,3],['color',v,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,n))
 g.setIndex(ix);g.computeVertexNormals()
}
if(renderer.isWebGLRenderer)twigMesh()
 // Street trees have a three-dimensional trunk and staggered branch clusters.
// Keep the street-side crowns distinct even when seen along the avenue.
function avenue(x,z,h,a){
 const dx=.22*cos(a),dz=.21*sin(a),trunk=h*.036
 limb(x,.01,z,x+dx,h*.493,z+dz,trunk,'bole',0xb8aea2)
 limb(x+dx,h*.48,z+dz,x-dx,h*.817,z-dz,trunk*.52)
 const accent=sin(3*a)>.82
 const k=accent?'blossom':'tree',shade=accent?0xe6cfc3:sin(a)<-.14?0xa8c192:0xbac589
 const radius=.181+.032*sin(1.7*a)
 for(let i=0;i<8;i++){
  const turn=a+2.401*i,level=i/7,ds=h*radius*(1-.82*level*level)
  const X=x+sin(turn)*ds,Z=z+cos(turn)*ds,Y=h*(.413+.46*level+.028*sin(a*2+turn))
  const t=Math.max(0,level-.3)
  limb(x+dx*(1-2*t),h*(.278+.44*level),z+dz*(1-2*t),X,Y,Z,trunk*(.42-.24*level))
  const w=h*(.323+.045*cos(2*turn))
  for(let j=0;j<2;j++)
   part('canopy',X,Y,Z,w,w*(.96+.18*cos(a)),.65,i>4?accent?0xffe3cd:0xd9dfb1:shade,k,turn+j*1.58,j?.51:-.46,.23*sin(turn))
  if(!mobile)part('sprayLeaf',X+.12*h*sin(turn),Y+.041*h,Z+.12*h*cos(turn),.19*h,.189*h,1,shade,accent?'sakura':'twig',turn,.27,.51)
 }
 shadow(x,z,h*.56,h*.56,.107)
}
 const treeSites=[],grove=[]
 function tree(x,z,h=6,pink=false,perimeter=false){
 treeSites.push([x,z])
 let r=rnd()*PI*2
 h*=pink?1.09:1.36
 const inCourt=abs(x)<22.9&&z> -17.9&&z<36
 const close=perimeter||abs(x)<41&&abs(z)<39
 if(solarRig&&close){
  // Preserve the layout's deterministic sequence and the original collision
  // locations, even though the new tree generator owns its own RNG.
  const rad=h*(.029+rnd()*.014)
  rnd()
  for(let j=0;j<6;j++){
   let a=j*1.047+r+.51*rnd(),R=rad*(.64+.84*rnd())
   limb(x,.185+rnd()*.22,z,x+R*sin(a),.003,z+R*cos(a),rad*.42)
  }
  const n=8+Math.floor(5*rnd())
  for(let j=0;j<1+n*29;j++)rnd()
  const canopy=x>7&&x<22&&z< -3&&z> -20
  // A mature shade tree in the long southern bed overlaps the path
  // with leaf shadows. The crown starts well above walking height.
  const mature=x>0&&x<8&&z>20&&z<27
  const westBed=x< -5&&x> -8&&z>3&&z<11
  const species=westBed?(z<6?0:1):mature?1:x===-33.7?3:pink?(sin(x*3.79+z*1.27)>.0?4:2):canopy||sin(x*4.9+z)>.23?1:0
  const breadth=westBed?(z<6?1.21:.88):mature?.90:x===-33.7?.916:canopy?1.265:.78+.152*sin(x*4.83+z)
  const crown=westBed?(z<6?8.23/h:1.01):mature?14.7/h:canopy?1.23:species===3?1.066:species===4?.887:.986+.143*sin(x*7.33+z*2.81)+.054*cos(z*3.77)
  grove.push({x,z,a:r,h:h*crown,breadth,species})
  shadow(x,z,1.12,1.04,.071)
 }else if(close){
 const rad=h*(.029+rnd()*.014),X=x+sin(5*r)*.24,Z=z+.19*cos(r),Y=h*(.26+.079*rnd())
 const tint=pink?0xddd6d3:0xe1dfea
 limb(x,-.018,z,X,Y,Z,rad*1.24,'bole',tint)
 let x2=X+.26*cos(r),z2=Z-.26*sin(r)
 limb(X,Y-rad*.32,Z,x2,h*.55,z2,rad*.82)
 limb(x2,h*.532,z2,x2+sin(r)*.41,h*.77,z2+.24*cos(r),rad*.39)
 for(let j=0;j<6;j++){
 let a=j*1.047+r+.51*rnd(),R=rad*(.64+.84*rnd())
 limb(x+(X-x)*.08,.185+rnd()*.22,z+(Z-z)*.08,x+R*sin(a),.003,z+R*cos(a),rad*.49)
 }
 const k=pink?'blossom':'tree',twig=pink?'sakura':'twig'
 const count=8+Math.floor(5*rnd()),breadth=(.82+.31*rnd())*(pink?1.26:1)
 let tone=pink?[0xd7bcaa,0xe1cebc,0xffeadc,0xfffaf8]:r<3?[0x829176,0x9fba93,0xc9d7b0,0xe7eccf]:[0x939a71,0xbabe94,0xf5edbe,0xfff9d9]
 for(let i=0;i<count;i++){
 let f=i/(count-1),a=i*2.4+r+rnd()*.77,spread=(.154+rnd()*.087)*breadth*(1-.7*f*f)
 let dx=sin(a)*spread*h,dz=cos(a)*spread*h,y=(.424+.39*f+rnd()*.071)*h
 let cx=X+dx,cz=Z+dz,bx=X+dx*.52+cos(a)*.26,bz=Z+dz*.52-sin(a)*.26,by=y-(.08+.063*rnd())*h
 let u=Math.max(0,(f-.27)/.73)
 limb(X+(x2-X)*u,Y-.16+(h*.54-Y)*u,Z+(z2-Z)*u,bx,by,bz,rad*(.46-.27*f))
 limb(bx,by,bz,cx,y,cz,rad*.235)
 if((inCourt||perimeter&&!mobile)&&renderer.isWebGLRenderer)sideSpray(bx,by,bz,cx,y,cz,a,rad,pink)
 let size=h*(.208+.117*rnd()+.035*sin(i))*(pink?1.06:1),col=tone[Math.floor(3*f+.85*rnd())]
 for(let j=0;j<3;j++)part('canopy',cx,y+.031*h,cz,size,size*(.78+.19*rnd()),1,col,k,a+j*PI/3,(j-1)*.72,.31*sin(a+j))
 for(let j=0;j<4;j++){
 let b=a+1.57*j+.48*rnd(),tx=cx+sin(b)*size*.402,tz=cz+cos(b)*size*.402,ty=y+(rnd()-.31)*size*.65
 let l=(.29+.29*rnd())*size
 limb(cx,y,cz,tx,ty,tz,rad*.103,'shoot')
 if(renderer.isWebGLRenderer&&(!mobile||j===1||j===3)){
  const t=.74+.39*(.5+.5*cos(3*b+y))
  const leafTint=pink?0xf1d9a9:f<.28?0x95a888:r<3?0xc6daad:0xd5d89a
  part('crownSprig',tx,ty,tz,t,t,t,leafTint,'herbage',b,.35*sin(b+y),.29*cos(3*b))
  if(!mobile&&(perimeter||inCourt)&&j%2===0)
   part('crownSprig',tx,ty,tz,.86,.86,.86,leafTint,'herbage',b-.93,-.59,.37*sin(y))
 }
 if((inCourt||perimeter)&&renderer.isWebGLRenderer&&(!mobile||j===1))
  part('leaflet',tx,ty,tz,.7+.14*sin(b),.57+.13*cos(b),.71,pink?0xddbc94:0xc7dba9,'herbage',b,.76*sin(b))
 part('sprayLeaf',tx,ty+l*.265,tz,l,l*.86,1,col,twig,b+.9,.27+rnd()*.7,(rnd()-.52)*1.12)
 if(j===1||j===3){
 let sx=tx+.26*l*cos(b),sz=tz-.26*l*sin(b),sy=ty+.12*l
 limb(tx,ty,tz,sx,sy,sz,rad*.039,'shoot')
 part('sprayLeaf',sx,sy+.16*l,sz,.73*l,.655*l,1,tone[min(3,1+Math.floor(3*f))],twig,b-.3,.76,-.56)
 }
 }
 }
 }else{
 if(renderer.isWebGLRenderer)avenue(x,z,h,r)
 else for(let j=0;j<3;j++)part('plane',x,h*.5,z,h*.85,h,1,0xc3ccb4,'farTree',r+j*PI/3)
 }
 shadow(x,z,h*.72,h*.72,.053);shadow(x,z,1.77,1.77,.063);hit(x,z,.33,.33)
 }
 function bush(x,z,h,pink=false,kind){
 // Project edge plantings into the true rounded outline, not its bounding box.
 for(const [u,v,w,d] of beds){
  const dx=x-u,dz=z-v
  if(abs(dx)>w/2+.34||abs(dz)>d/2+.34)continue
  const r=min(1.83,min(w,d)*.48)
  const ox=dx-clamp(dx,r-w/2,w/2-r),oz=dz-clamp(dz,r-d/2,d/2-r)
  const trim=r-.176-h*.15,length=hypot(ox,oz)
  if(length>trim){x-=ox*(1-trim/length);z-=oz*(1-trim/length)}
  break
 }

 let r=rnd()*PI,k=kind||(r<.77?'sage':r<1.53?'reed':'flower')
 if(renderer.isWebGLRenderer&&abs(x)<25.6&&abs(z)<32&&(!mobile||r<1.4)){
   let pad=0
   for(const [a,b,w,d] of beds)if(abs(x-a)<w/2&&abs(z-b)<d/2)pad=.036
   part('sedge',x,pad,z,h*.72,h*(k==='reed'?.9:.7),h*.72,pink?0xbca67d:0xd1cfac,'herbage',r*2)
 }
 const tone=k==='reed'?(r<1.2?0xb7c1a5:0xd2c4a9):k==='sage'?(pink?0xf7eaff:0xe6ecfb):pink?0xc79cab:0xd4e7dd
 for(let j=0;j<3;j++){
 let a=r+j*PI/3,sz=h*(.88+.2*rnd())
 part('sprayLeaf',x+.055*h*cos(a),sz*.47+.022,z-.055*h*sin(a),h*(k==='flower'?1.4:1.11),sz,1,tone,k,a,.1*sin(r*13+j),.068*cos(j*2+r))
 }
 shadow(x,z,h*1.79,h*1.79,.055)
 }
 function plant(x,z,h=1.4){
 box(x,h*.174,z,h*.286,h*.34,h*.286,0xf8e3cd,'stone')
 box(x,h*.336,z,h*.263,.015,h*.263,soil)
 for(let j=0;j<3;j++)part('plane',x,h*.676,z,h*.66,h*.656,1,white,'ficus',.21+j*PI/3,0,.04*sin(j*3))
 shadow(x,z,h*.8,h*.8,.03);shadow(x,z,h*.54,h*.54,.026)
 }

 // Give the trees outside windows real branches and clear trunks. Preserve
 // the courtyard's random sequence when adding detail on the perimeter.
 const borderTrees=[]
 seed=855
 function borderTree(x,z,variation){
  const phase=rnd()
  borderTrees.push([x,z,variation,phase])
 }
 // Courtyard, orchard and pedestrian streets
 box(0,-.27,0,330,.36,330,0x747472)
 box(0,-.115,0,108,.22,94,0xfffdf9,'pave')
 for(let side of [-1,1]){
 for(let i=-9;i<=9;i++){
 if(i!==1)box(i*6,-.08,side*52,3,.01,.15,white)
 if(i!==1)box(side*59,-.08,i*6,.15,.01,3,white)
 }
 for(let i=-5;i<=5;i++){
 if(side<0)borderTree(i*10,-45.65,rnd())
 else tree(i*10,side*44,6+rnd()*5)
 if(abs(i)<=3)borderTree(side*51.4,i*8,rnd())
 else tree(side*51,i*8,6+rnd()*4)
 }
 }
 flush(false)
 // Planted setbacks across the street soften the skyline seen between the towers.
 for(let side of [-1,1]){
 for(let j=0;j<33;j++){
 let a=j*4.7-74
 for(let [x,z] of [[a,side*(61+2*sin(j))],[side*(65+cos(j*2)),a]]){
 const h=6.9+1.6*cos(j*2.33)+1.35*sin(j*1.42)
 if(renderer.isWebGLRenderer){
  const phase=j*2.4+side*3.7+(a===x?.17:.71)
  avenue(x,z,h,phase)
  // Underplant along the median and leave the crossing clear.
  for(let n=-2;n<=2;n++){
   const offset=n*.93,dx=a===x?offset:.62*sin(phase+n),dz=a===x?.61*cos(phase+n):offset
   const scale=.78+.28*sin(phase*4+n)
   for(let k=0;k<2;k++)part('sprayLeaf',x+dx,.46*scale+.084,z+dz,1.63*scale,scale,1,0xcad6ad,n%2?'sage':'flower',phase+1.57*k,.051)
  }
 }else for(let k=0;k<2;k++)part('plane',x,h*.49,z,h*.98,h,1,0xacc19f,'farTree',j*2.4+k*1.57)
 }
 }
 if(renderer.isWebGLRenderer){
  box(0,.056,side*61,154,.082,5.31,0xb1b98b,'grass')
  box(side*65,.051,0,4.11,.079,154,0xb3c691,'grass')
  box(0,.021,side*58.28,154,.127,.166,0xdfdace,'stone')
  box(side*62.86,.021,0,.168,.127,154,0xdfdace,'stone')
 }
 box(0,-.023,side*61,150,.11,5.25,0xa19989,renderer.isWebGLRenderer?'bitumen':'stone')
 box(side*65,-.023,0,4,.11,125,0xa19989,renderer.isWebGLRenderer?'bitumen':'stone')
 flush(false)
 }
 // Six bays per face. Keep only the masonry, slab returns and rails
 // on the elevation sheet. Each opening gets its own far room and glass.
 const district=[]
 if(renderer.isWebGLRenderer){
  const sheet=canvas(1536,1152,c=>{
   const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
   for(let type=0;type<3;type++)for(let row=0;row<12;row++)for(let col=0;col<6;col++){
    c.save();c.translate(type*512+col*85.333,row*96)
    const shop=row===11,bay=type===0?(col===1||col===4):type===1?(col===2||col===3):col%5===0
    fill(shop?'#817972':bay?['#887363','#59636b','#89766c'][type]:['#e6e0d5','#d8d3ca','#e2d7c4'][type],0,0,86,96)
    for(let j=0;j<4;j++)fill('#30231920',0,j*24,86,.8)
    fill('#46372e23',0,0,1,96)
    const x=shop?4:bay?8:type===1?12:18,y=shop?9:14,w=85-2*x,h=shop?83:bay?78:type===2?55:63
    fill('#eee4d4',x-3,y-2,w+6,h+5)
    fill('#776e65',x-1,y-1,w+2,h+1.6)
    fill('#262727',x,y,w,h)
    fill('#1a19195e',x,y,w,6);fill('#16151555',x,y,5,h)
    if(!shop)fill('#51463665',x-4,y+h+3,w+8,2)
    if(bay&&!shop){
     fill('#201e2263',0,0,86,37);fill('#24242468',0,0,7,96)
     fill('#415055db',0,60,86,34);fill('#a7b8bc52',0,61,86,12)
     for(let j=0;j<=4;j++)fill('#212025',j*21.2,60,1.6,35)
     fill('#352e2d',0,59,86,2)
    }
    fill('#22191338',0,0,86,4);fill('#fffaf32b',0,94,86,2)
    c.restore()
   }
  })
  sheet.wrapS=sheet.wrapT=T.ClampToEdgeWrapping
  mats.district=new T.MeshLambertMaterial({map:sheet})
  mats.district.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv.y=uv.y*length(instanceMatrix[1].xyz)/36.;')
  }
  for(let j=0;j<3;j++){
   const g=geo['frontage'+j]=new T.PlaneGeometry(),uv=g.attributes.uv
   for(let k=0;k<uv.count;k++)uv.setX(k,(j+uv.getX(k))/3)
  }
 }
 function highrise(i,x,z,levels){
  const tint=[0xe9ddca,0xbfc4c8,0xeed6c3,0xf7f1e4,0xd5cabe][i%5]
  const h=levels*3,style=i%3,w=[18.9,21.2,17.3][style],d=16.6
  box(x,h/2,z,w,h,d,0xb1a69b)
  box(x,h+.07,z,w+.54,.31,d+.54,0x696562)
  box(x,h+.34,z,w+.19,.32,d+.19,tint)
  box(x+2,h+1.39,z,7.5,2.19,6.2,0x94897e)
  box(x+2,h+2.54,z,7.91,.18,6.61,0x756f68)
  if(i%2)box(x-4,h+1.07,z+2,3,1.53,3.4,0x88827b)
  for(let j=0;j<4;j++){
   const ax=[0,1,0,-1][j],az=[1,0,-1,0][j],span=ax?d:w,depth=(ax?w:d)*.5
   const side=(off,y,reach,width,height,thickness,color)=>box(x+ax*(depth+reach)+az*off,y,z+az*(depth+reach)-ax*off,ax?thickness:width,height,ax?width:thickness,color)
   if(renderer.isWebGLRenderer)part('frontage'+style,x+ax*(depth+.037),h/2,z+az*(depth+.037),span,h,1,tint,'district',j*PI/2)
   if(elevations)district.push({x,z,j,ax,az,depth,span,levels,style})
   if(ax*x+az*z>10)continue
   side(0,3.06,.36,span+.2,.26,1.12,0x504940)
   for(const k of (style===1?[0]:[-1,1])){
    const off=k*span*(style===0?.25:.411),bw=span*(style===1?.335:.166)
    for(const s of [-1,1])side(off+s*bw*.5,(h+3)*.5,.34,.22,h-3,.78,tint)
    for(let y=3.1;y<h;y+=3){
     side(off,y,.415,bw+.22,.215,.98,tint)
     side(off,y+.56,.792,bw,.86,.084,0x53636a)
     side(off,y+1.02,.792,bw,.071,.13,0x282627)
    }
    side(off,h+.12,.4,bw+.35,.26,1.04,tint)
   }
  }
 }
 flush(false)
 for(let j=0;j<4;j++){
  const side=j%2?1:-1
  for(let k=-3;k<=3;k++){
   const i=j*7+k+3,u=24*k+sin(i*2)*1.31,v=side*((j<2?92:96)+4*cos(i*5))
   highrise(i,j<2?u:v,j<2?v:u,5+(i*7+Math.floor(i/5))%8)
  }
  for(let k=0;k<4;k++){
   const i=j*4+k+28,u=42*(k-1.5),v=side*124
   highrise(i,j<2?u:v,j<2?v:u,9+(i*5)%4)
  }
  for(let k=-10;k<=10;k++){
   const u=k*8.3,v=side*(j<2?74:78)
   if(renderer.isWebGLRenderer&&k%5!==1)avenue(j<2?u:v,j<2?v:u,7.7+1.44*sin(k+j),k*2.17+j)
  }
  box(j<2?0:side*82,.008,j<2?side*78:0,j<2?174:16,.125,j<2?15:172,0xb5a999,'pave')
  flush(false)
 }


 flush(false)
 elevations?.neighbourhood(scene,district)
 // Rounded stone kerbs, flush turf and planted islands
 // Resume the original courtyard sequence even when material textures
 // are cached or skipped by the headless geometry checks.
 seed=2217023619
 const beds=[]
 function courtPad(x,y,z,w,h,d,r,color,mat){
 const key='island'+[w,d,r].join('-')
 if(!geo[key]){
 let g=geo[key]=new T.CylinderGeometry(.5,.5,1,36),p=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<p.count;i++){
 const xx=p.getX(i),zz=p.getZ(i)
 if(xx*xx+zz*zz<.01)continue
 let a=Math.atan2(xx,zz),j=Math.round(a*36/(PI*2)+36)%36,b=(Math.floor(j/9)+(j%9)/8)*PI/2
 let X=((j<18?1:-1)*(w/2-r)+r*sin(b))/w,Z=((j<9||j>=27?1:-1)*(d/2-r)+r*cos(b))/d
 p.setXYZ(i,X,p.getY(i),Z);uv.setXY(i,X+.5,Z+.5)
 }
 }
 part(key,x,y,z,w,h,d,color,mat)
 }
 function bed(x,z,w,d,plants=true){
 beds.push([x,z,w,d])
 const radius=min(1.83,min(w,d)*.48)
 courtPad(x,.008,z,w,.068,d,radius,0xc1b5a1,'stone')
 courtPad(x,.034,z,w-.24,.026,d-.24,radius-.12,0xb5bbb2,'grass')
 if(plants)for(let i=0;i<w*d*.084;i++){
 let px=x+(rnd()-.5)*(w-1),pz=z+(rnd()-.5)*(d-1),sz=.55+rnd()*.78
 bush(px,pz,sz,i%4===0)
 for(let j=0;j<3;j++){
 let a=rnd()*PI*2
 bush(px+.51*sz*cos(a),pz+.47*sz*sin(a),sz*(.23+.29*rnd()),false,j===1?'sage':'reed')
 }
 }
 for(let i=0;i<4;i++){
 let a=i*PI/2
 for(let j=0;j<=7;j++){
 const b=a+j*(PI/14),R=radius-.27-.2*rnd()
 let px=x+Math.sign(sin(a+.7))*(w/2-radius)+sin(b)*R,pz=z+Math.sign(cos(a+.7))*(d/2-radius)+cos(b)*R
 bush(px,pz,.25+.32*rnd(),i===1,j%5?'sage':'reed')
 }
 }
 }
 // Fine grain in the poured playground rubber and the cobbled orchard path.
// The orchard uses roughly 10 cm setts with warm and cool granite mixed by course.
function yardSurface(id,scale,bump){
 const map=canvas(1024,1024,(c,w,h)=>{
  c.fillStyle=id==='mosaic'?'#796f65':id==='chips'?'#846d53':'#efe5d8'
  c.fillRect(0,0,w,h)
  if(id==='mosaic'){
   let a=w/24
   for(let i=0;i<24;i++)for(let j=0;j<24;j++){
    const s=abs(i-11.5)+abs(j-11.5)
    const tone=s<5||s>=9&&s<15||s>=19?117:174
    const l=Math.floor(tone+prand()*24)
    c.fillStyle='rgb('+(l+6)+','+l+','+(l-12)+')'
    c.fillRect(i*a+.8,j*a+.8,a-1.5,a-1.5)
    c.fillStyle='#fff9ed70';c.fillRect(i*a+1,j*a+1,a-2,1.52)
    c.fillStyle='#332e2a44';c.fillRect(i*a+1,j*a+a-2.5,a-2,1.51)
   }
  }else if(id==='chips'){
   for(let j=0;j<10200;j++){
    c.save();c.translate(w*prand(),h*prand());c.rotate(PI*prand())
    c.fillStyle=prand()<.43?'#38261988':'#ad865866'
    c.fillRect(-8,-3,7+21*prand(),2+7*prand())
    c.restore()
   }
  }else{
   for(let i=0;i<57000;i++){
    c.fillStyle=prand()<.53?'#77615772':'#fffbe7a3'
    c.fillRect(w*prand(),h*prand(),1+3*prand(),1+prand()*2.3)
   }
  }
  const grain=c.getImageData(0,0,w,h),v=grain.data
  for(let k=0;k<v.length;k+=4){
   let n=(prand()-.5)*(id==='mosaic'?26:46)
   v[k]+=n;v[k+1]+=n;v[k+2]+=n
  }
  c.putImageData(grain,0,0)
 })
 let m=mats[id]=renderer.isWebGLRenderer?new T.MeshStandardMaterial({map,roughness:id==='mosaic'?.79:.93}):new T.MeshLambertMaterial({map})
 if(!mobile&&renderer.isWebGLRenderer){m.bumpMap=map;m.bumpScale=bump}
 m.userData.scale=scale
 m.onBeforeCompile=p=>{p.vertexShader=p.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
 vec3 yardPoint=(instanceMatrix*vec4(position,1.)).xyz;
 vMapUv=(yardPoint.xz+vec2(0.,-18.4))/`+scale.toFixed(3)+`;
 #ifdef USE_BUMPMAP
 vBumpMapUv=vMapUv;
 #endif
 `)}
 m.customProgramCacheKey=()=>id
}
yardSurface('mosaic',2.34,.0038)
yardSurface('chips',1.27,.0052)
yardSurface('rubber',1.85,.0026)
function detailPaths(){
 // A sawn limestone apron and two concentric bronze slot drains around the pool.
 const n=104,angle=2*PI/n
 function course(key,r,depth,tone,m,level){
  const g=geo[key]=new T.BoxGeometry(),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const z=r+p.getZ(i)*depth
   p.setX(i,p.getX(i)*(2*z*Math.tan(PI/n)-.003)/.216)
  }
  g.computeVertexNormals()
  for(let i=0;i<n;i++){
   const a=i*angle
   part(key,r*sin(a),level,1+r*cos(a),.216,.019,depth,tone[i%tone.length],m,a)
  }
 }
 course('apron',3.43,.69,[0xbab1a0,0xc4b8a5,0xc6b8a1,0xbfb6ab,0xc3b5a5],'stone',-.005)
 course('reveal',3.21,.019,[0x716253],'brass',-.003)
 course('slot',3.68,.029,[0x584e42],'panel',-.003)
 course('brim',3.763,.035,[0x9c875f],'brass',-.003)
 // Cap ends of arcuate beds, with exposed stone chippings in the richer mulch.
 geo.spall=new T.IcosahedronGeometry(.5)
 for(const d of [-1,1]){
  for(const side of [-1,1]){
   const a=side*.74
   box(d*4.36*cos(a),.009,1+4.36*sin(a),.879,.039,.088,0xc3a88c,'stone',-d*a)
  }
  for(let i=0;i<245;i++){
   const a=prand()*1.4-.7,r=prand()*.78+3.975,w=.019+prand()*.039
   part('spall',d*r*cos(a),.016,1+r*sin(a),w,.013+w*.26,w*.72,[0x7d6a59,0x645645,0x948572][i%3],'plain',a+i*2)
  }
 }
 // Edge and access covers set into the stone. Leave the raised kerb at the
 // perimeter interrupted only at the street crossing where it slopes to asphalt.
 box(0,-.004,24.25,4.68,.012,11.7,white,'mosaic')
 for(let side of [-1,1]){
  box(side*2.365,-.003,24.25,.044,.016,11.7,0xb6a996,'stone')
  box(side*2.68,.0004,27.375,.42,.009,5.55,0x958575,'stone')
  box(side*2.413,.0003,27.375,.063,.009,5.55,0xc5b596,'stone')
  box(side*2.47,.001,27.375,.019,.009,5.55,0x534d49)
  // A slim metal intake with removable half-metre sections.
  for(let z of [-14,-8,8.77,16.23,23.3,29]){
   box(side*2.68,.0043,z,.196,.01,.494,0x5a554a,'panel')
   box(side*2.68,.008,z,.157,.004,.463,0x262729)
   for(let i=-10;i<=10;i++)box(side*2.68,.0095,z+i*.021,.162,.006,.01,0x786d5e)
  }
  for(let [x,z] of [[7.1,15.55],[7.9,-11.21],[20.03,17.5],[20.04,-16.42],[1.21,32.21]]){
   x*=side
   part('basin',x,-.004,z,.678,.012,.678,0x766b5e)
   part('basin',x,.001,z,.628,.006,.628,0x34332f)
   part('basin',x,.002,z,.603,.009,.603,0x625d53,'panel')
   for(let j=-6;j<=6;j++){
    const len=2*sqrt(.271*.271-j*j*.04*.04)
    box(x,.006,z+j*.04,len,.004,.013,0x746e61)
   }
   for(let d of [-1,1])box(x+d*.234,.008,z,.035,.003,.094,0x393836)
  }
  // Stepless street edge. The roadway is outside the accessible site.
  for(let j=-2;j<=2;j++){
   box(4.91+j*.74,-.079,side*53.77,.4,.009,9.83,0xe3dece)
   box(side*59.32,-.079,4.26+j*.74,7.35,.009,.4,0xe3dece)
  }
  box(4.91,-.074,side*47.865,4.88,.063,1.88,0xb7ae9e,'stone',0,.046*side)
  box(side*54.76,-.074,4.26,1.706,.063,4.235,0xb7ae9e,'stone',0,0,-side*.05)
 }
 // Longitudinal joints in the edging define individual cut kerbs.
 for(let [x,z,w,d] of beds){
  const r=min(1.83,min(w,d)*.48)
  for(let a of [-1,1]){
   for(let i=-w*.5+r;i<=w*.5-r;i+=.96)
    box(x+i,.041,z+a*(d*.5-.059),.006,.003,.118,0x8b8177)
   for(let i=-d*.5+r;i<=d*.5-r;i+=.96)
    box(x+a*(w*.5-.059),.041,z+i,.118,.003,.006,0x8b8177)
  }
 }
}
detailPaths()

 // Matching courses of dark setts in the main walk, jointed perimeter kerbs.
 for(let s of [-1,1]){
 for(let [z,d] of [[-11.18,15.95],[14.71,19.78]]){
 box(2.68*s,.0004,z,.42,.009,d,0x917e65,'stone')
 box(2.415*s,.0003,z,.061,.009,d,0xc3ae91,'stone')
 // Narrow slot drain and expansion joints along the central path.
 box(2.464*s,.001,z,.019,.009,d,0x47443d)
 for(let j=.6;j<d;j+=.6)box(2.68*s,.005,z-d/2+j,.417,.0015,.005,0x675f55)
 }
 for(let i=0;i<44;i++){
 if(i!==23&&i!==24)box(-52.665+2.45*i,-.023,s*46.9,2.438,.073,.21,0xbcad98,'stone')
 if(i!==23&&i!==24)box(s*53.9,-.023,-45.795+2.13*i,.21,.073,2.117,0xbcad98,'stone')
 }
 for(let i=-5;i<=5;i++)for(let [x,z] of [[s*51,i*8],[i*10,s*44]]){
 cyl(x,.008,z,2.05,.033,0x988671,'stone')
 cyl(x,.018,z,1.86,.022,soil)
 for(let j=0;j<7;j++)bush(x+.57*sin(j*.898),z+.57*cos(j*.898),.24+.29*rnd(),false,'reed')
 }
 for(let [x,z,w,d] of [[9.2,-21.19,13.38,1.56],[9.2,21,13.38,1.63],[25,-7,1.34,9.35],[25,9,1.34,9.35],[10.9,-1.73,5.12,1.08],[6.78,3.16,4.97,1.13],[10.8,43.76,20.41,1.51]]){
 courtPad(s*x,.004,z,w,.035,d,min(w,d)*.48,0xaf957b,'chips')
 }
 // Mulched arcs of bee sage paired with two narrow limestone borders
 for(let j=-9;j<=9;j++){
 let a=j*.078
 box(s*4.36*cos(a),.003,1+4.36*sin(a),.867,.027,.352,0xbc9e87,'chips',-s*a)
 for(let rad of [3.88,4.84])box(s*rad*cos(a),.009,1+rad*sin(a),.115,.039,.078*rad,0xc3a88c,'stone',-s*a)
 }
 }
 for(let s of [-1,1]){
 bed(s*10,-16,13,6);bed(s*10,10,13,7);bed(s*10,24,13,11);bed(s*32,31,20,14);bed(s*21.6,-8,2.4,11);bed(s*21.6,10,2.4,11)
 for(let z of [-16,10,24])for(let x of [6,14])tree(s*(x+.82*(rnd()-.5)),z+1.23*(rnd()-.5),5.4+3*rnd(),(x===6&&z===10)||z===24)
 for(let x of [25,32,39])for(let z of [27,35])tree(s*(x+.84*(rnd()-.5)),z+1.5*(rnd()-.5),5+rnd()*3,true)
 for(let z of [-10,11])tree(s*21.6,z,6.6)
 for(let i=-4;i<5;i++)if(i!==0){for(let z of [-20.65,21])bush(s*(9+i*1.45),z,.85+rnd()*.5,i%2===0)}
 for(let i=-3;i<=3;i++){
 let z=i*4+1;if(i===0)continue;bush(s*25,z,.94,i%2===0)
 }
 }
 for(let s of [-1,1]){
 for(let j=0;j<14;j++){
 bush(s*(4.3+j*.91)+.19*cos(j*2.57),6.98+.18*sin(j*3+s),.59+.265*sin(j*1.52+s*1.3),(j+s)%4===0)
 bush(s*(4.3+j*.91),-13.53+.21*cos(j*3),.71+.32*sin(j*4),j%3===1)
 }
 for(let z of [-7,3])tree(s*19.9,z,6.6,z>1)
 for(let k=0;k<6;k++)bush(s*(4.8+k*.77),3.15+.25*sin(k+s),.68+.216*cos(k*1.96+s),k%3===0)
 }
 for(let s of [-1,1]){
 for(let z of [-20.93,21.1]){
 for(let j=0;j<22;j++)bush(s*(5.12+j*.46),z-.58,.42+.05*sin(j),j%5===1)
 }
 tree(s*5.04,-4.24,5.7)
 tree(s*6.8,4.8,5.7,true)
 part('basin',s*5.04,.011,-4.24,1.39,.044,1.39,0x988371,'stone')
 part('basin',s*5.04,.025,-4.24,1.22,.021,1.22,soil)
 for(let j=0;j<9;j++)bush(s*5.04+.49*sin(j*.698),-4.24+.49*cos(j*.698),.267+.125*rnd(),false,j%2?'reed':'sage')
 for(let j=0;j<11;j++){
 let q=j*.45
 bush(s*(8.8+q),-1.735,.62+.14*sin(q),true)
 }
 }
 // Drift planting at lawn edges, with a narrow line of sawn stone.
 for(let s of [-1,1]){
 for(let [xx,zz,w] of [[10,6.65,12.7],[10,13.29,12.7],[10,-13.18,12.7],[10,18.71,12.7],[32,24.17,19.7]]){
 for(let j=0;j<w;j+=.43){
 let x=s*(xx-w*.5+j)
 bush(x,zz+.14*sin(j*3),.19+.21*rnd(),false,sin(j*1.4)>.2?'sage':'reed')
 }
 }
 for(let i=0;i<60;i++){
 let a=i*.036-1.08
 let rad=4.1+rnd()*.54
 if(abs(a)<.72)bush(s*cos(a)*rad,1+sin(a)*rad,.27+rnd()*.36+.096*sin(i*.42+s),false,i%7===0?'reed':sin(i*.24+2*s)>.56?'flower':'sage')
 }
 for(let z of [10,24])for(let i=0;i<58;i++){
 let x=s*(4+rnd()*12),w=z+(rnd()-.5)*5.7
 const yaw=rnd()*PI
  if(x*s>4.53&&x*s<15.47&&i%2===0)bushTussock(x,w,.19+.08*sin(i),yaw)
 }
 }
 for(let i=-4;i<=4;i++){
 tree(i*5,38,5+rnd()*4,i%3===0)
 part('basin',i*5,.031,38,3.86,.074,2.77,0xe2ccac,'stone')
 part('basin',i*5,.069,38,3.68,.028,2.59,0x879155,'grass')
 for(let j=0;j<15;j++){
 let a=2.4*j
 bush(i*5+1.36*sin(a),38+.925*cos(a),.39+.263*rnd(),false,j%4?'sage':'reed')
 }
 }
 for(let s of [-1,1]){
 for(let k=0;k<16;k++){
 let z=43.8
 if(k!==2&&k!==3)bush(s*(1.63+1.333*k),z,.81+rnd()*.6,false,k%4?'flower':'reed')
 }
 for(let i=0;i<11;i++){
 let x=(2+i*4.46)*s
 if(s!==1||i>1)box(x,.035,46.66,4.45,.12,.29,0xe3dac7,'stone')
 }
 for(let z of [3,-7,4.8]){
 let x=(z===4.8?6.8:19.9)*s
 part('basin',x,.022,z,1.18,.042,1.18,0x8c7d62,'stone')
 part('basin',x,.041,z,1.04,.018,1.04,soil)
 for(let j=0;j<8;j++)bush(x+.46*sin(.785*j),z+.46*cos(.785*j),.27+.072*sin(j*5),false,'reed')
 }
 }
 geo.rod=new T.CylinderGeometry(.5,.5,1,8)
 function gardenRod(x,y,z,X,Y,Z,w,c=metal,m='plain'){
 const dx=X-x,dy=Y-y,dz=Z-z
 part('rod',(x+X)*.5,(y+Y)*.5,(z+Z)*.5,w,hypot(dx,dy,dz),w,c,m,Math.atan2(dx,dz),Math.atan2(hypot(dx,dz),dy))
 }
 function bench(x,z,s){
 for(let j=-2;j<=2;j++)box(x,.467+.005*j*j,z+j*.101,2,.049,.09,j%2?0xffe1be:0xffeacd,'wood')
 for(let j=0;j<4;j++)box(x,.625+j*.1,z+s*(.26+j*.018),2,.089,.042,j%2?0xffe1be:0xffeacd,'wood',0,s*.178)
 for(let t of [-.81,.81]){
 const u=x+t
 box(u,.426,z,.055,.042,.499,metal)
 for(let q of [-1,1]){
 gardenRod(u,.027,z+q*.199,u,.432,z+q*.15,.062)
 box(u,.024,z+q*.199,.115,.047,.114,metal)
 shadow(u,z+q*.199,.34,.34,.019);shadow(u,z+q*.199,.21,.21,.021)
 for(let dir of [-1,1])cyl(u+.041*dir,.051,z+q*.199,.016,.009,0x91877d,'chrome')
 }
 gardenRod(u,.318,z+s*.25,u,.958,z+s*.366,.044)
 for(let j of [0,3])gardenRod(u,.625+j*.1,z+s*(.29+j*.018),u,.625+j*.1,z+s*(.231+j*.018),.022,0x9d8b74)
 gardenRod(u,.43,z-s*.14,u,.678,z-s*.17,.035)
 gardenRod(u,.678,z-s*.17,u,.701,z+s*.279,.035)
 box(u,.713,z+s*.045,.064,.027,.395,0xf2c293,'wood',0,-.054*s)
 }
 for(let q of [-1,1]){
   for(let j=-2;j<=2;j++)cyl(x+.81*q,.492+.005*j*j,z+j*.101,.011,.003,0xb4a488,'brass')
   for(let j of [1,2])gardenRod(x+.81*q,.625+j*.1,z+s*(.29+j*.018),x+.81*q,.625+j*.1,z+s*(.232+j*.018),.018,0x947c64,'brass')
  }
  shadow(x,z,2.99,1.49,.015);hit(x,z,2,.52)
 }
 for(let s of [-1,1]){
 for(let x of [5,14]){bench(x*s,5.6,1);bench(x*s,-12,-1);bench(x*s,18,1)}
 for(let z of [-18,-5,7,21,32]){
 const x=s*2.85
 cyl(x,1.94,z,.095,3.88,metal);cyl(x,.23,z,.176,.46,metal)
 cyl(x,.039,z,.29,.089,0x54514b);cyl(x,.475,z,.168,.051,0xa89373)
 for(let j=0;j<4;j++)cyl(x+.108*cos(j*PI/2),.087,z+.108*sin(j*PI/2),.022,.012,0x80796d,'chrome')
 gardenRod(x,3.34,z,x-s*.38,3.8,z,.041)
 box(s*2.55,3.85,z,.72,.09,.18,metal);box(s*2.55,3.79,z,.65,.04,.14,0xfff4cc,'light')
 shadow(x,z,.8,.8,.016);shadow(x,z,.48,.48,.017);hit(x,z,.12,.12)
 }
 }
 // Warm glow at actual lamp posts, clipped against the trees and buildings.
 if(renderer.isWebGLRenderer){
  flush();parent=nightLights
  for(let s of [-1,1])for(let z of [-18,-5,7,21,32]){
   for(let a of [0,PI,PI/2,-PI/2])glow(s*2.55,3.728,z,a===0||a===PI?2.02:1.04,.96,a,0,0xf4bc6b)
   glow(s*2.55,3.737,z,2.03,1.4,0,-PI/2,0xffd195)
   glow(s*2.55,.016,z,6.05,6.1,0,-PI/2,0x93612d)
  }
  flush(false);parent=scene
 }
 // Recessed reflecting pool, travertine coping and bronze nozzles
 part('basin',0,.217,1,6.18,.434,6.18,0xd4b795,'stone')
 part('basin',0,.406,1,6.21,.032,6.21,0x7c6950)
 if(!solarRig)part('basin',0,.459,1,5.84,.057,5.84,white,'ripples')
 // Radial joints keep the inner edges of adjacent coping stones from overlapping.
 const coping=geo.coping=new T.BoxGeometry(),edge=coping.attributes.position
 for(let j=0;j<edge.count;j++){
  const radius=3+.282*edge.getZ(j)
  edge.setX(j,edge.getX(j)*(2*radius*Math.tan(PI/80)-.003)/.245)
 }
 coping.computeVertexNormals()
 for(let i=0;i<80;i++){
 let a=i*PI/40
 part('coping',3*sin(a),.49,1+3*cos(a),.245,.122,.282,i%3?0xfce7c9:0xf4dfc4,'stone',a)
 }
 shadow(0,1,9,9,.01)
 for(let i=0;i<16;i++){
 let a=i*PI/8;hit(sin(a)*2.72,1+cos(a)*2.72,.92,.92)
 const x=2.43*sin(a),z=1+2.43*cos(a)
 for(const [y,d,h,c,m] of [[.492,.109,.031,0x897359,'brass'],[.509,.082,.008,0xd7ac71,'brass'],[.525,.051,.031,0x524c41,'brass'],[.544,.062,.009,0xb19866,'brass'],[.549,.038,.004,0x363734,'plain']])cyl(x,y,z,d,h,c,m)
 }
 cyl(0,.492,1,.328,.025,0x585e5b,'brass')
 cyl(0,.513,1,.251,.022,0x373932,'brass')
 // Free jets. A streamline and the drops within it use precisely the same
 // launch velocity and the same time of flight down to the pool surface.
 const jets=Array.from({length:23},(_,i)=>{
 const outer=i<16,angle=outer?i*PI/8:i*PI*2/7
 const r=outer?2.43:.069,y=outer?.55:.523
 const peak=outer?1.03+(i%2)*.48+.03*sin(i*2.4):1.84+.47*cos(i*3.)
 const vy=sqrt(19.62*peak),life=(vy+sqrt(vy*vy+19.62*(y-.4875)))/9.81
 const v=(outer?-2.16:.21)/life
 return {x:r*sin(angle),y,z:1+r*cos(angle),vx:v*sin(angle),vy,vz:v*cos(angle),life}
 })
 // The clear core tapers with increasing flow speed and breaks up near impact.
 const jetScene=new T.Scene()
 const sprayDepth={value:null},sprayScreen={value:new T.Vector2(1,1)}
 if(!solarRig){
 const tubeMat=new T.MeshBasicMaterial({color:0x8db5c1,transparent:true,depthWrite:false})
 tubeMat.userData.glow=true
 for(const [i,j] of jets.entries()){
 const curve=new T.Curve()
 curve.getPoint=(u,target=new T.Vector3())=>{
  let t=u*j.life*.84
  return target.set(j.x+j.vx*t,j.y+j.vy*t-4.905*t*t,j.z+j.vz*t)
 }
 const pipe=new T.TubeGeometry(curve,38,i<16?.0125:.016,8,false)
 const {position,uv}=pipe.attributes
 for(let k=0;k<position.count;k++){
  const u=curve.getUtoTmapping(uv.getX(k)),t=u*.84*j.life
  const c=curve.getPoint(u),v=hypot(j.vx,j.vy-9.81*t,j.vz)
  let width=min(1.38,sqrt(j.vy/max(1,v)))*(1-.75*clamp((u-.5)*2,0,1))
  let p=new T.Vector3().fromBufferAttribute(position,k).sub(c).multiplyScalar(width).add(c)
  position.setXYZ(k,p.x,p.y,p.z);uv.setX(k,t)
 }
 const core=new T.Mesh(pipe,tubeMat)
 scene.add(core)
 }
 }
 function makeSpray(){
 const count=mobile?3970:7180,precip=mobile?1150:2600
 const point=new Float32Array(3*(count+precip)),speed=point.slice(),salt=new Float32Array((count+precip)*4),data=new Float32Array((count+precip)*2)
 for(let i=0;i<salt.length;i++)salt[i]=rnd()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(point,3))
 geo.setAttribute('speed',new T.BufferAttribute(speed,3))
 geo.setAttribute('sizeAlpha',new T.BufferAttribute(data,2))
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,
 uniforms:{scale:{value:1},weatherMode,sprayDepth,sprayScreen},
 vertexShader:`attribute vec2 sizeAlpha;attribute vec3 speed;
 varying float alpha,stretch;varying vec2 axis;uniform float scale;
 void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*p;
 vec3 velocity=mat3(modelViewMatrix)*speed;
 vec2 drift=velocity.xy+velocity.z*p.xy/max(-p.z,.08);
 axis=normalize(vec2(drift.x,-drift.y)+vec2(.00001));
 float width=sizeAlpha.x*scale/max(-p.z,.02);
 stretch=sizeAlpha.y<0.?9.:min(3.4,1.+length(drift)*.0031/max(.005,sizeAlpha.x));
 gl_PointSize=clamp(width*stretch,1.,51.);
 alpha=sizeAlpha.y*min(1.,width*1.25);
 }`,
 fragmentShader:`varying float alpha,stretch;varying vec2 axis;
 uniform float weatherMode;uniform sampler2D sprayDepth;uniform vec2 sprayScreen;
 void main(){
 if(gl_FragCoord.z>texture2D(sprayDepth,gl_FragCoord.xy*sprayScreen).r+.000002)discard;
 vec2 d=gl_PointCoord-.5;
 vec2 q=vec2(dot(d,vec2(-axis.y,axis.x))*stretch,dot(d,axis));
 float a=(1.-smoothstep(.014,.244,dot(q,q)))*abs(alpha);
 vec3 tint=mix(vec3(.68,.816,.85),vec3(1.,.78,.56),float(weatherMode==1.));
 if(weatherMode>1.5)tint*=.71;
 gl_FragColor=vec4(tint,a);
 #include <colorspace_fragment>
 }`})
 const drops=new T.Points(geo,material)
 drops.frustumCulled=false;drops.renderOrder=6;jetScene.add(drops)
 airInfo.spray={point,data,n:0,mesh:drops}
 return time=>{
 let seconds=time*.001
 clock.value=airInfo.time=seconds
 let n=0
 const near=hypot(pos.x,pos.z-1,pos.y)<48
 if(!solarRig&&near)for(let i=0;i<count;i++){
 let j=i*4,U=salt[j],V=salt[j+1],W=salt[j+2],Q=salt[j+3]
 const jet=jets[i%jets.length]
 let x,y,z,size,alpha,vx,vy,vz
 if(i<count*.82){
  // Fixed per-drop phase. Time never multiplies a varying oscillator.
  const t=(seconds+U*jet.life)%jet.life,k=t/jet.life
  const spread=(.009+.118*Q*Q)*k*k
  vx=jet.vx+(V-.5)*spread*3;vz=jet.vz+(W-.5)*spread*3;vy=jet.vy-9.81*t
  x=jet.x+(jet.vx+(V-.5)*spread)*t
  z=jet.z+(jet.vz+(W-.5)*spread)*t
  y=jet.y+t*(jet.vy-4.905*t)
  size=.006+.013*Q+.004*k
  alpha=(.06+.61*clamp((k-.16)*1.77,0,1))*(.42+.58*W)
 }else{
  // Smaller ballistic splashes originate at the jet's impact, not the spout.
  const v=.57+1.44*Q,period=2*v/9.81,t=(seconds+U*period)%period
  const a=i*2.39996
  vx=sin(a)*(.33+1.05*V);vz=cos(a)*(.33+1.05*V);vy=v-9.81*t
  x=jet.x+jet.vx*jet.life+vx*t;z=jet.z+jet.vz*jet.life+vz*t
  y=.488+t*(v-4.905*t)
  size=.008+.026*W;alpha=(1.-t/period*.73)*.43
 }
 speed[n*3]=vx;speed[n*3+1]=vy;speed[n*3+2]=vz
 point[n*3]=x;point[n*3+1]=y;point[n*3+2]=z
 data[n*2]=size;data[n*2+1]=alpha;n++
 }
 if(climate===3)for(let i=count;i<count+precip;i++){
 let j=i*4,fall=seconds*(10+salt[j+3]*3)
 let x=pos.x+((salt[j]*32-pos.x+seconds*1.93+128)%32)-16
 let z=pos.z+((salt[j+1]*32-pos.z+128)%32)-16
 let y=pos.y+((salt[j+2]*16-fall-pos.y)%16+16)%16
 if(blocks.some(([bx,bz,r])=>abs(bx-x)<(r?9.9:18.7)&&abs(bz-z)<(r?18.7:9.9))||abs(x-14)<5&&abs(z+7)<2.9&&y<3.3)continue
 point[n*3]=x;point[n*3+1]=y;point[n*3+2]=z
 speed[n*3]=1.93;speed[n*3+1]=-10-salt[j+3]*3;speed[n*3+2]=0
 data[n*2]=.017+salt[j]*.007;data[n*2+1]=-.124-salt[j+2]*.17;n++
 }
 geo.setDrawRange(0,n);airInfo.spray.n=n;drops.visible=n>0
 material.uniforms.scale.value=view.height*.5*camera.projectionMatrix.elements[5]
 geo.attributes.position.needsUpdate=true;geo.attributes.sizeAlpha.needsUpdate=true;geo.attributes.speed.needsUpdate=true
 }
 }
 const water=makeSpray()
 // Playground on a resilient sand-coloured surface, pale inlaid rings
 courtPad(-11,.003,-6.82,12,.022,9.02,3.45,0xc9977e,'rubber')
 courtPad(-11,.013,-6.82,11.74,.022,8.76,3.32,0xefbb97,'rubber')
 for(let [x,z,w,d] of [[-13,-5.98,4.72,6.6],[-8,-8,4.9,4.65]]){
 part('basin',x,.026,z,w,.011,d,0xffdfaf,'rubber')
 part('basin',x,.033,z,w-.21,.009,d-.21,0xd69f7d,'rubber')
 }
 const cedar=0xffd09d,bronze=0x695042
 for(let x of [-14,-12])for(let z of [-8,-6]){
 cyl(x,1.52,z,.157,3,cedar,'wood');hit(x,z,.14,.14)
 cyl(x,.148,z,.177,.24,bronze);cyl(x,3.027,z,.167,.036,bronze)
 shadow(x,z,.91,.91,.047)
 }
 for(let i=0;i<14;i++)box(-13,1.359,-7.973+i*.149,2.06,.072,.14,cedar,'wood')
 hit(-13,-7,2,2)
 for(let s of [-1,1]){
 let x=-13+s
 box(x,1.255,-7,.115,.149,2.13,cedar,'wood')
 box(-13,1.255,-7+s,2.05,.149,.11,cedar,'wood')
 for(let y of [1.47,2.29]){
 gardenRod(x,y,-8,x,y,-6,.088,cedar,'wood')
 for(let z of [-6,-8])gardenRod(x,y,z,x+s*.092,y,z,.04,bronze)
 }
 for(let j=1;j<14;j++)gardenRod(x,1.46,-8+j/7,x,2.31,-8+j/7,.039,cedar,'wood')
 // Gabled roof slats and overhanging fascia
 for(let j=0;j<18;j++)box(-13+s*.656,3.112,-8.294+j*.152,1.47,.074,.148,j%3?0xe9a776:0xe1a474,'wood',0,0,-s*.46)
 for(let z of [-8.29,-5.74])box(-13+s*.656,3.036,z,1.47,.11,.086,0xc08358,'wood',0,0,-s*.46)
 box(-13+s*1.296,2.77,-7,.065,.117,2.74,0xca9267,'wood')
 for(let z of [-8,-6]){
 const u=-13+s*.548
 gardenRod(x,2.26,z,u,2.26,z,.082,cedar,'wood')
 gardenRod(u,1.37,z,u,2.29,z,.089,cedar,'wood')
 gardenRod(u,1.56,z,u,1.63,z+(z===-8?-.155:.155),.036)
 gardenRod(u,1.63,z+(z===-8?-.155:.155),u,2.12,z+(z===-8?-.155:.155),.036)
 gardenRod(u,2.12,z+(z===-8?-.155:.155),u,2.2,z,.036)
 for(let j=1;j<4;j++)gardenRod(u+.112*j*s,1.38,z,u+.112*j*s,2.25,z,.029,cedar,'wood')
 }
 gardenRod(-13+s*.494,.047,-9.27,-13+s*.494,1.405,-8,.1,cedar,'wood')
 }
 gardenRod(-13,3.45,-8.41,-13,3.45,-5.59,.093,0xab714d,'wood')
 for(let j=1;j<=6;j++)gardenRod(-13.51,.05+j*.193,-9.27+j*.181,-12.49,.05+j*.193,-9.27+j*.181,.083,cedar,'wood')
 hit(-13,-8.59,1.01,1.13)
 // A continuous curved slide with a shallow trough, rolled rails and landing shoe
 for(let [name,w,h,lift] of [['chute',1,.054,0],['rimSlide',.064,.212,.083],['railSlide',.092,.056,.19]]){
 let g=geo[name]=new T.BoxGeometry(w,h,3.22,6,1,18),v=g.attributes.position
 for(let i=0;i<v.count;i++){
 let x=v.getX(i),t=v.getZ(i)/3.22+.5,y=1.368-1.18*t*t*(3-2*t)
 v.setY(i,v.getY(i)+y+lift+(name==='chute'?.19*x*x:0))
 }
 g.computeVertexNormals()
 }
 part('chute',-13,0,-4.39,1,1,1,0xbec5c4,'chrome')
 for(let s of [-1,1]){
 part('rimSlide',-13+s*.498,0,-4.39,1,1,1,0xdd9f68,'wood')
 part('railSlide',-13+s*.498,0,-4.39,1,1,1,0xad704b,'wood')
 }
 box(-13,.092,-2.925,1.03,.143,.205,bronze)
 shadow(-13,-4.59,2.44,5.23,.046);hit(-13,-4.56,1.1,3)
 for(let x of [-10,-6])for(let s of [-1,1]){
 gardenRod(x,.015,-8+s*.829,x,2.62,-8,.163,cedar,'wood')
 gardenRod(x,.024,-8+s*.829,x,.23,-8+s*.762,.182,bronze)
 gardenRod(x,2.01,-8+s*.19,x+(x===-10?.51:-.51),2.62,-8,.089,cedar,'wood')
 hit(x,-8+s*.8,.15,.15);shadow(x,-8+s*.8,.8,.8,.049)
 }
 gardenRod(-10.32,2.62,-8,-5.68,2.62,-8,.197,cedar,'wood')
 for(let x of [-9,-7]){
 for(let j=-4;j<=4;j++)box(x+j*.084,.54+.006*j*j,-8,.085,.047,.344,0x353b39,'plain',0,0,j*.141)
 for(let s of [-1,1]){
 const u=x+s*.335
 gardenRod(u,2.615,-8,u,2.463,-8,.062,bronze)
 gardenRod(u,2.482,-8,u,.845,-8,.022,metal)
 for(let q of [-1,1])gardenRod(u,.879,-8,u,.62,-8+q*.143,.02,metal)
 for(let y of [.85,2.47])cyl(u,y,-8,.041,.078,0x8d8071)
 }
 hit(x,-8,.8,.38);shadow(x,-8,1.58,1.01,.046)
 }
 // Pergola, oak tables and benches
 for(let i=0;i<17;i++)box(14,.004,-9.8+i*.351,9.89,.018,.239,i%2?0xb99d7c:0xc5af91,'stone')
 for(let x of [9.5,14,18.5])for(let z of [-9.4,-4.6]){
 box(x,1.55,z,.14,3.1,.14,metal);hit(x,z,.14,.14)
 box(x,.053,z,.249,.091,.249,0x645e53)
 box(x,2.937,z,.197,.081,.195,bronze)
 shadow(x,z,.87,.87,.022);shadow(x,z,.41,.41,.024)
 }
 for(let z of [-9.4,-4.6])box(14,3.05,z,9.6,.19,.16,metal)
 for(let z of [-9.74,-4.26])box(14,3.21,z,9.91,.2,.085,0xe3ac80,'wood')
 for(let x of [9.13,9.5,14,18.5,18.87])box(x,3.045,-7,.132,.178,5.58,metal)
 for(let i=0;i<=44;i++)box(9.16+i*.22,3.21,-7,.126,.154,5.46,cedar,'wood')
 for(let x of [11.75,16.25]){
 bench(x,-8.12,-1);bench(x,-5.88,1)
 for(let i=-3;i<=3;i++)box(x,.79,-7+i*.139,3,.073,.133,i%2?cedar:0xffe2b8,'wood')
 hit(x,-7,3,1)
 for(let s of [-1,1]){
 for(let y of [.061,.713])box(x+s,y,-7,.083,.083,.834,metal)
 for(let q of [-1,1])box(x+s,.395,-7+q*.376,.082,.597,.084,metal)
 }
 shadow(x,-7,4.42,2.56,.022)
 }
 // Pendant bulbs under the timber lattice
 for(let z of [-8.6,-7,-5.4]){
 for(let j=0;j<21;j++){
 let h=2.98-.27*sin(j*PI/10)
 box(9.5+.45*j,h,z,.46,.018,.018,metal,'plain',0,0,-.19*cos(j*PI/10))
 if(j%2)continue
 cyl(9.5+.45*j,h-.068,z,.046,.131,metal)
 part('oval',9.5+.45*j,h-.175,z,.102,.13,.102,0xffdfac,'light')
 glow(9.5+.45*j,h-.185,z+.056,.56,.58,0,0,0xffbc61)
 }
 }
 for(let x of [10,15]){
 box(x,.773,15,2.74,.062,1.52,0x8d9993)
 for(let s of [-1,1]){
 box(x+.674*s,.806,15,1.32,.005,1.465,0x475951)
 box(x,.743,15+s*.817,.043,.49,.039,metal)
 box(x,.981,15,.024,.017,1.64,ivory)
 box(x+s,.066,15,.098,.105,1.17,metal)
 for(let q of [-1,1])gardenRod(x+s,.065,15+.47*q,x+s*.75,.748,15+.58*q,.081)
 }
 for(let j=0;j<7;j++)box(x,.813+j*.024,15,.011,.009,1.62,metal)
 for(let j=-32;j<=32;j++)box(x,.892,15+j*.025,.009,.164,.009,metal)
 box(x,.81,15,2.74,.006,.014,ivory)
 shadow(x,15,3.98,2.64,.016);hit(x,15,2.74,1.5)
 }
 // Orchard feeders, low cedar animal shelters and bike stands near the paths.
 const cedarLight=0xf1ca96,slate=0x485354
 for(let [x,z] of [[-4.32,10.77],[4.44,13.08],[4.25,22.05],[-4.85,-13.24],[-15.7,22.1]]){
  cyl(x,.746,z,.06,1.492,0x695038,'wood')
  cyl(x,.104,z,.088,.206,slate)
  box(x,1.486,z,.423,.038,.341,cedarLight,'wood')
  for(let d of [-1,1]){
   box(x+d*.203,1.529,z,.02,.047,.345,cedarLight,'wood')
   box(x,1.529,z+d*.16,.409,.048,.019,0xf4cf97,'oak')
   for(let q of [-1,1])box(x+d*.17,1.613,z+q*.125,.022,.21,.022,cedarLight,'wood')
   box(x+d*.115,1.76,z,.274,.021,.432,slate,'panel',0,0,-d*.416)
  }
  for(let j=0;j<24;j++)ball(x+.164*cos(j*7),1.506,z+.107*sin(j*9),.025,.013,.021,j%4?0xc69351:0x98816e)
  shadow(x,z,.78,.72,.06);hit(x,z,.11,.11)
 }
 for(let [x,z] of [[-4.55,19.01],[5.18,18.73]]){
  box(x,.105,z,.791,.071,.671,0x805c40,'wood')
  box(x,.357,z+.23,.723,.481,.054,0x32261e)
  for(let d of [-1,1]){
   for(let q of [-1,1])box(x+d*.32,.061,z+q*.273,.07,.122,.07,slate)
   box(x+.36*d,.359,z,.056,.468,.63,0xaa7350,'oak')
   box(x+.25*d,.339,z-.302,.25,.419,.041,cedarLight,'wood')
   for(let q=0;q<4;q++)box(x+d*.25,.169+.098*q,z-.325,.249,.006,.004,0x9e7758)
   box(x+d*.212,.678,z,.488,.047,.805,slate,'panel',0,0,-d*.388)
  }
  for(let j=-10;j<=10;j++){
   const off=.035*j
   const base=.525-.095*sqrt(max(0,1-(off/.144)**2)),top=.764-.4*abs(off)
   box(x+off,(top+base)*.5,z-.299,.036,top-base,.04,cedarLight,'wood')
  }
  part('soft',x,.151,z-.051,.61,.098,.41,0xc69e78,'linen')
  shadow(x,z,1.64,1.43,.059);hit(x,z,.792,.693)
 }
 for(let side of [-1,1]){
  const x=side*22.75,z=-19.66
  for(let i=-1;i<=1;i++){
   let w=z+i*.61
   for(let d of [-1,1]){
    cyl(x+d*.38,.356,w,.046,.712,slate);cyl(x+d*.38,.022,w,.124,.046,slate)
    for(let j=0;j<6;j++){
     let a=j*PI/12,b=a+PI/12
     gardenRod(x+d*(.25+.13*cos(a)),.711+.13*sin(a),w,x+d*(.25+.13*cos(b)),.711+.13*sin(b),w,.046,slate)
    }
   }
   gardenRod(x-.25,.841,w,x+.25,.841,w,.046,slate)
   shadow(x,w,1.52,.46);hit(x,w,.82,.111)
  }
  const paint=side<0?0x33534b:0xaf684b
  for(let d of [-1,1]){
   let hub=x+d*.533
   part('ring',hub,.352,z+.096,.657,.657,.79,0x24231f)
   part('ring',hub,.352,z+.096,.594,.594,.37,0xacb2b0,'chrome')
   for(let k=0;k<14;k++)gardenRod(hub,.352,z+.096,hub+.293*cos(k*PI/7),.352+.293*sin(k*PI/7),z+.096,.004,0xb4b3a4)
   cyl(hub,.352,z+.096,.078,.092,0xaca794,'chrome',.078,PI/2)
   for(let q of [-1,1])gardenRod(hub,.352,z+.096+q*.046,x+(d>0?.406:-.23),.796,z+.096,.021,paint)
   gardenRod(hub,.352,z+.096,x-.08,.326,z+.096,.032,paint)
  }
  for(let [u,v,U,V,d] of [[-.23,.796,-.08,.326,.039],[-.08,.326,.38,.762,.045],[-.23,.796,.378,.817,.033],[-.08,.326,-.254,.954,.028],[.405,.78,.344,1.025,.027]])gardenRod(x+u,v,z+.096,x+U,V,z+.096,d,paint)
  gardenRod(x+.345,1.024,z-.189,x+.345,1.024,z+.38,.028,slate)
  part('soft',x-.269,.957,z+.096,.248,.046,.157,0x523529)
  cyl(x-.08,.327,z+.15,.203,.025,slate,'plain',.203,PI/2)
  hit(x,z+.126,1.77,.19)
 }
 // Illustrative site furniture, kept clear of the mapped walking routes.
function publicRealm(){
 const dark=0x333a37,feet=0x4c514e,cap=0xb88e5b
 function sleeve(x,z,w=.14){
  cyl(x,.011,z,w*1.48,.039,feet)
  cyl(x,.043,z,w*1.17,.032,dark)
  for(const a of [0,2.094,4.19])cyl(x+w*.66*sin(a),.034,z+w*.66*cos(a),.013,.012,0x9d9f94,'chrome')
 }
 function bollard(x,z){
  sleeve(x,z,.125)
  cyl(x,.364,z,.11,.634,dark)
  cyl(x,.683,z,.12,.023,feet)
  cyl(x,.771,z,.105,.157,0xffedc6,'light')
  for(let i=0;i<4;i++){
   const a=i*PI/2+.34
   box(x+.052*sin(a),.771,z+.052*cos(a),.009,.157,.008,dark,'plain',a)
  }
  cyl(x,.856,z,.126,.021,cap,'brass')
  cyl(x,.88,z,.132,.034,dark)
  shadow(x,z,.64,.64,.01);hit(x,z,.116,.116)
 }
 for(let side of [-1,1])for(let z of [-14.4,-8.7,11.3,16.4,24.5,29])bollard(side*3.32,z)
 for(let x of [-17.4,-6.6,8.4,19])bollard(x,-3.2)
 function bin(x,z){
  cyl(x,.035,z,.354,.081,dark);cyl(x,.345,z,.388,.584,dark)
  for(let j=0;j<22;j++){
   const a=j*PI/11
   box(x+.2*sin(a),.35,z+.2*cos(a),.049,.562,.019,j%4===0?0xc4a075:0xedd1a0,'wood',a)
  }
  for(let h of [.087,.621])cyl(x,h,z,.426,.029,dark)
  cyl(x,.643,z,.379,.018,0x5c5b54)
  cyl(x,.653,z,.349,.008,0x252520)
  for(let s of [-1,1])box(x+s*.19,.707,z,.028,.16,.081,dark)
  cyl(x,.799,z,.442,.032,feet)
  cyl(x,.819,z,.418,.014,0x474a42)
  shadow(x,z,1.02,1.02,.012);hit(x,z,.436,.436)
 }
 for(let [x,z] of [[-15.73,5.63],[15.68,5.63],[6.7,-12.02],[-6.7,-12.02],[15.75,17.98],[-15.75,17.98]])bin(x,z)
 // Direction tabs are readable from both approaches. The letters correspond to the actual towers.
 function marker(x,z,front,back){
  sleeve(x,z,.157)
  cyl(x,.927,z,.078,1.818,dark)
  cyl(x,1.847,z,.086,.034,cap,'brass')
  for(let j=0;j<front.length;j++){
   const y=1.708-.202*j
   box(x,y,z,1.146,.177,.09,dark)
   box(x,y-.081,z,1.146,.015,.092,cap,'brass')
   sign(front[j],x,y+.006,z+.046,1.1,.148,0,'#253731','#efe7cf')
   sign(back[j],x,y+.006,z-.046,1.1,.148,PI,'#253731','#efe7cf')
  }
  hit(x,z,1.15,.1);shadow(x,z,.89,.81,.012)
 }
 marker(-3.29,-11.16,['↖  Корпус А','Корпус Б  ↗','←  Площадка'],['Корпус А  ↗','↖  Корпус Б','Площадка  →'])
 marker(3.72,8.74,['←  Корпус В','Корпус Г  →','Беседка  ↗'],['Корпус В  →','←  Корпус Г','↗  Фруктовый сад'])
 // Steel uprights supporting a pull-up ladder and a pair of parallel bars.
 courtPad(-9.84,.003,15.76,7.78,.021,3.28,.98,0xa5987c,'rubber')
 courtPad(-9.84,.012,15.76,7.56,.017,3.06,.87,0x859184,'rubber')
 function pole(x,z,h){
  cyl(x,h*.5,z,.105,h,dark)
  cyl(x,.107,z,.136,.174,feet)
  cyl(x,h-.048,z,.114,.049,cap,'brass')
  cyl(x,h+.014,z,.11,.029,0x636c62)
  shadow(x,z,.61,.61,.027)
 }
 function bar(x,z,Y,X,Z){
  const a=Math.atan2(X-x,Z-z)
  gardenRod(x,Y,z,X,Y,Z,.042,0xd0b489,'brass')
  for(const d of [-1,1]){
   const u=d===1?x:X,v=d===1?z:Z
   cyl(u,Y,v,.123,.096,0xaf865b,'brass')
   gardenRod(u,Y,v-.066,u,Y,v+.066,.016,feet,'chrome')
   gardenRod(u+sin(a)*d*.186,Y,v+cos(a)*d*.186,u+sin(a)*d*.437,Y,v+cos(a)*d*.437,.05,dark)
  }
 }
 for(let x of [-12.92,-11.48,-10.04])pole(x,15.57,x===-10.04?2.05:2.45)
 bar(-12.92,15.57,2.253,-11.48,15.57)
 bar(-11.48,15.57,1.859,-10.04,15.57)
 for(let j=0;j<5;j++)gardenRod(-11.48,.28+j*.301,15.57,-10.04,.28+j*.301,15.57,.047,0x847054,'brass')
 hit(-11.48,15.57,3.02,.14)
 for(let z of [15.28,16.015]){
  pole(-8.927,z,1.288);pole(-6.746,z,1.288)
  bar(-8.927,z,1.161,-6.746,z)
  hit(-7.836,z,2.287,.139)
 }
 shadow(-9.85,15.64,7.55,2.26,.025)
 // Bolted plates and braces connect each pergola post to the canopy.
 for(let x of [9.5,14,18.5])for(let z of [-9.4,-4.6]){
  for(let t of [-1,1]){
   for(let q of [-1,1]){
    cyl(x+t*.096,.109,z+q*.095,.024,.024,0x847969,'chrome')
    gardenRod(x+t*.06,2.934,z+q*.044,x+t*.113,2.934,z+q*.044,.026,0x9e9380,'chrome')
   }
   if(x+t*1.5>9&&x+t*1.5<19)gardenRod(x,2.664,z,x+t*.45,3.023,z,.052,dark)
  }
 }
 for(let x of [11.75,16.25])for(let d of [-1,1]){
  for(let j=-3;j<=3;j++)cyl(x+d,.827,-7+j*.139,.015,.004,0x7a6d5e,'brass')
 }
 // Objects on the table are at sitting scale and just touch its top.
 for(let [x,z] of [[11.17,-6.807],[11.78,-7.324],[16.988,-7.06]]){
  cyl(x,.892,z,.087,.131,0xf3dfb0)
  cyl(x,.879,z,.09,.052,0x80593e)
  cyl(x,.961,z,.095,.012,dark)
  cyl(x,.969,z,.086,.006,feet)
  shadow(x,z,.202,.182,.828)
 }
 for(let j=0;j<3;j++)box(16.467,.83+.009*j,-6.887,.156,.009,.219,j===1?0xe4ccad:0x355347,'plain',.42)
 shadow(16.467,-6.887,.36,.43,.828)
 for(const s of [-1,1]){
  for(let x of [-10,-6]){
   gardenRod(x,2.621,-8+s*.076,x,2.621,-8+s*.118,.043,0x8c7b65,'brass')
   if(s>0)gardenRod(x,1.601,-8+s*.317,x,1.601,-8-s*.317,.043,0x7d5534,'wood')
  }
  for(let x of [-14,-12])for(let z of [-8,-6])for(let h of [1.25,2.261])
   gardenRod(x,h,z+s*.055,x,h,z+s*.097,.035,0x8f7154,'brass')
 }
 // White court markings on the outdoor table tennis surfaces.
 for(let x of [10,15]){
  for(let d of [-1,1]){
   box(x+d*1.359,.809,15,.017,.007,1.476,0xeee9d9)
   box(x,.809,15+d*.725,2.71,.007,.016,0xeee9d9)
  }
 }
}
publicRealm()

 finishBeds()
 const courtyardSeed=seed
 for(const [x,z,v,phase] of borderTrees){
  seed=Math.floor(phase*4294967296)
  const pink=v<.22
  const height=(z< -44?6.1:7.1)+1.45*v
  part('basin',x,.026,z,2.28,.072,2.28,0xd3c6ae,'stone')
  part('basin',x,.064,z,2.07,.025,2.07,0x837857,'grass')
  tree(x,z,height/(pink?1.09:1.36),pink,true)
  for(let j=0;j<9;j++)bush(x+.79*sin(j*.698),z+.79*cos(j*.698),.36+.24*rnd(),j%3===0)
 }
 flush()
 // Limit the crown to the planted space between the facades.
 const treeZ=-20.15
 tree(-33.7,treeZ,5.93)
 const flatten=new T.Matrix4().makeScale(1,1,.395).setPosition(0,0,treeZ*.605)
 for(const list of Object.values(batch))for(const [matrix] of list)matrix.premultiply(flatten)
 part('basin',-33.7,.026,treeZ,1.88,.073,1.81,0xc9bdab,'stone')
 part('basin',-33.7,.064,treeZ,1.72,.025,1.66,0x797854,'grass')
 // Low, staggered drifts between the perimeter tree wells. No shrubs in the
 // crossing or against an entrance. The existing path colliders stay clear.
 if(renderer.isWebGLRenderer){
  seed=16783
  for(const [x,z,v] of borderTrees){
   const row=z< -44
   for(let k=0;k<9;k++){
    const off=(k-4)*.69,away=(row?-1:Math.sign(x))*(1.23+.39*rnd())
    const X=x+(row?off:away),Z=z+(row?away:off)
    if(abs(X-6)<1.54||abs(Z-6)<1.54)continue
    bush(X,Z,.33+.43*rnd(),k%4===1,k%3===1?'reed':k%2?'sage':'flower')
   }
  }
 }
 seed=courtyardSeed
 if(solarRig){
  // Extra crowns grow from the existing planted island behind the pergola.
  // Clear of the perimeter path and the tables in the central walk.
  for(const [x,z,h] of [[9.14,-14.31,9.7],[16.86,-13.88,10.8],[12.31,-17.8,11.9]]){
   treeSites.push([x,z]);grove.push({x,z,h,a:x*2.1,breadth:1.09,species:x>15?0:1})
   shadow(x,z,1.14,1.1,.061)
   hit(x,z,.33,.33)
  }
  airInfo.grove=(await import('./orchard.js')).plantOrchard(scene,renderer,grove,material,clock,gust,weatherMode)
 }
 flush();const outside=colliders;colliders=[]

 // A shallow pointed-arch spandrel with a recessed spring line on the crown.
 function spandrel(){
 let pts=[],uv=[],idx=[]
 for(let i=0;i<=24;i++){
 const x=i/24-.5,y=.86*Math.sqrt(Math.max(0,1-Math.pow(.37+1.26*Math.abs(x),2)))
 pts.push(x,y,.5,x,1,.5,x,y,-.5);uv.push(x+.5,y,x+.5,1,x+.5,0)
 if(i){let a=(i-1)*3;idx.push(a,a+3,a+1,a+1,a+3,a+4,a,a+2,a+3,a+2,a+5,a+3)}
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals();return g
 }
 geo.crown=spandrel()
 // The four bronze pocket-door pairs sit between the lobby lining and the
// exterior jamb. The opening remains passable from either direction.
 const vestibules=[]
 // A 3 mm roll on the four long edges of the anodised door stiles. Preserve
 // parallel faces along their entire height so the highlights stay narrow.
 {
  const g=geo.ghDoorStile=new T.BoxGeometry(1,1,1,3,1,3)
  const p=g.attributes.position,n=g.attributes.normal
  for(let j=0;j<p.count;j++){
   const a=p.getX(j),b=p.getZ(j)
   const corner=abs(a)>.45&&abs(b)>.45
   p.setX(j,Math.sign(a)*(corner?.484:abs(a)>.45?.5:.445))
   p.setZ(j,Math.sign(b)*(corner?.484:abs(b)>.45?.5:.445))
   if(corner&&abs(n.getY(j))<.1)n.setXYZ(j,Math.sign(a)*.7071,0,Math.sign(b)*.7071)
  }
 }
 function approachEntrances(dt){
  for(const door of vestibules){
   const [u,w]=local(pos.x,pos.z,door.b)
   const distance=max(abs(w-9.64),max(0,abs(u)-1.08)*1.95)
   const requested=pos.y>=0&&pos.y<.2&&distance<(door.open?2.64:2.48)
   if(!requested&&door.q===0)continue
   if(door.open!==requested&&distance<3&&pos.y<.2&&pos.y>=0)sound?.entrance?.(requested)
   door.open=requested
   const before=door.q
   door.q=clamp(before+dt*(requested?1.54:-1.16),0,1)
   if(pos.y>=0&&pos.y<.2&&distance<.86)door.q=1
   if(door.q===before)continue
   const travel=1.25*door.q*door.q*(3-2*door.q)
   door.leaves[0].position.x=-travel;door.leaves[1].position.x=travel
   doorRevision++
  }
 }
 function vestibule(root,b){
  const pair={leaves:[],b,q:0,open:false}
  vestibules.push(pair)
  // Acoustic pocket frame and electric drive, with infrared sensors on both sides.
  box(0,2.508,9.623,2.38,.129,.214,0x443d36)
  box(0,2.695,9.614,2.38,.266,.078,0x363329)
  for(let side of [-1,1]){
   box(0,2.689,9.615+side*.045,2.274,.205,.019,0xa78d6a,'brass')
   box(0,2.515,9.617+side*.128,.265,.067,.065,0x282625)
   box(0,2.502,9.617+side*.164,.154,.028,.016,0x102630)
   box(.092,2.517,9.617+side*.164,.011,.007,.018,0xabffe2,'light')
  }
  // Recessed bronze threshold and flush floor guides.
  box(0,.032,9.64,2.339,.012,.116,0xc9b092,'brass')
  for(const k of [-1,1])box(0,.039,9.64+k*.041,2.339,.004,.009,0x252422)
  flush()
  for(let d of [-1,1]){
   const leaf=new T.Group()
   root.add(leaf);pair.leaves.push(leaf);parent=leaf
   let x=.583*d,z=9.64
   const c=0x574f43,br=0xb39871,gripX=d*.153
   for(let k of [-1,1]){
    part('ghDoorStile',x+k*.554,1.237,z,.054,2.378,.056,c,'brass')
    box(x+k*.352,2.43,z,.078,.061,.042,c)
    box(x+k*.525,1.244,z,.008,2.31,.033,0x282928)
    for(let face of [-1,1])box(x+k*.532,1.237,z+face*.029,.009,2.377,.005,br,'brass')
    box(x,k<0?.099:2.394,z,1.06,k<0?.104:.081,.055,c,'brass')
    box(x,k<0?.156:2.35,z,1.06,.01,.033,0x282928)
   }
   for(let face of [-1,1]){
    box(x,.096,z+face*.029,1.047,.075,.006,br,'brass')
    cyl(gripX,1.165,z+face*.046,.025,1.026,br,'brass')
    for(let y of [.768,1.56]){
     cyl(gripX,y,z+face*.008,.045,.018,c,'brass',.045,PI*.5)
     cyl(gripX,y,z+face*.028,.019,.027,br,'brass',.019,PI*.5)
    }
   }
   if(renderer.isWebGLRenderer)part('plane',x,1.253,z,1.052,2.19,1,white,'shopglass')
   // Pale glazed safety strip with alternating diamonds.
   for(let i=-5;i<=5;i++)if(abs(x+i*.081-gripX)>.04)box(x+i*.081,1.315,z,i%2?.018:.038,i%2?.018:.038,.005,0xebe3ca,'plain',0,0,PI/4)
   flush(false)
  }
  parent=root
 }
 // Rebuild the gold and turquoise geometric friezes with cut tile patterns.
 // Their scale is tied to each panel, with diagonal bands and fine recessed grout.
 function girihFace(name,blue){
  const side=blue?1024:768
  const map=canvas(side,side/2,(g,w,h)=>{
   g.fillStyle=blue?'#edeee9':'#f6e8cd';g.fillRect(0,0,w,h)
   g.globalAlpha=.18;g.drawImage(assets.finishes,4,628,602,303,0,0,w,h);g.globalAlpha=1
   const z=w/(blue?6:4)
   g.scale(z,z)
   function tile(n,r,ratio,rotation,col){
    g.beginPath()
    for(let p=0;p<n*2;p++){
     const a=rotation+p*PI/n,len=p%2?r*ratio:r
     g.lineTo(len*cos(a),len*sin(a))
    }
    g.closePath();g.fillStyle=col;g.fill()
    g.lineWidth=.018;g.strokeStyle=blue?'#faf8ec':'#f8edda';g.stroke()
   }
   for(let i=0;i<=w/z;i++)for(let j=0;j<=h/z;j++){
    g.save();g.translate(i,j)
    tile(8,.502,.622,0,blue?'#6eadb7':'#be9057')
    tile(8,.294,.619,0,blue?'#376175':'#976d41')
    tile(8,.162,.77,0,blue?'#efca85':'#efcf93')
    g.translate(.5,.5);tile(4,.354,.70,0,blue?'#86cacc':'#e4bf80')
    tile(8,.263,.47,PI/8,blue?'#eff6f3':'#f5ead3')
    tile(4,.106,.71,0,blue?'#b26959':'#bd864f')
    g.restore()
   }
  })
  const material=mats[name]=renderer.isWebGLRenderer?new T.MeshStandardMaterial({map,roughness:.48,metalness:.088,bumpMap:map,bumpScale:.0054}):new T.MeshLambertMaterial({map})
  if(map)map.anisotropy=8
 }
 girihFace('ghGirih',false);girihFace('ghCeramic',true)
 function endElevation(s,i,tone){
  const y0=6.595,y1=i===2?26:29.25,outer=18.646*s
  // Stone courses and a recessed ceramic gable panel on the exposed ends.
  box(outer,3.25,0,.062,6.5,19.19,0x685e55,'sandstone')
  box(outer,.211,0,.087,.422,19.26,0x4b453f,'stone')
  box(outer,(y0+y1)/2,0,.061,y1-y0,19.19,tone,'plaster')
  for(let y of [y0,y1,51.99]){
   box(s*18.719,y,0,.39,.117,19.72,y===y0?0x49423e:0xc1ad8d,'stone')
   box(s*18.732,y+.068,0,.402,.031,19.74,y===y0?0x645e57:0xe4d8bf)
  }
  // The party walls between A and B have no street-facing decoration.
  if((i===0&&s===1)||(i===1&&s===-1))return
  if(i>=2&&s===1)greenGable(i)
  let y2=51.218,span=y2-y1-.14
  for(const u of [-1,1]){
   box(18.737*s,(y2+y1)/2,3.23*u,.246,span+.34,.39,ivory,'stone')
   box(18.744*s,(y2+y1)/2,3.013*u,.158,span,.067,0x686053)
   box(18.735*s,26.066,6.38*u,.25,52.15,.612,ivory,'stone')
   box(18.743*s,26.066,8.319*u,.243,52.15,.54,ivory,'stone')
   const z=7.369*u
   for(let f=1;f<=top;f++){
    let y=f*H
    box(18.684*s,y+1.654,z,.112,2.446,1.356,0x302f2b)
    part('plane',18.745*s,y+1.655,z,1.227,2.315,1,0xc6c6c6,'glass2',s*PI/2)
    for(const j of [-1,1]){
     box(s*18.834,y+1.654,z+j*.656,.322,2.49,.085,ivory,'stone')
     box(s*18.834,y+1.654+j*1.196,z,.322,.091,1.316,ivory,'stone')
    }
    box(18.763*s,y+1.654,z,.041,2.306,.049,metal)
    box(18.773*s,y+.421,z,.197,.066,1.441,0x7d786e)
    box(19.026*s,y+1.031,z,.056,.039,1.414,metal)
    for(let j=-4;j<=4;j++)box(s*19.012,y+.74,z+j*.148,.031,.55,.024,metal)
    if(f===top)part('crown',18.761*s,y+1.764,z,1.485,1.156,.17,ivory,'plaster',s*PI*.5)
   }
   // Zinc leader, sockets, holdfasts and lower inspection cover.
   cyl(18.761*s,26.131,u*8.907,.119,52.254,0x786e60,'brass')
   for(let f=0;f<=top;f++){
    cyl(18.761*s,f*H+.461,u*8.907,.145,.085,0x635645,'brass')
    box(18.694*s,f*H+.461,u*8.907,.144,.055,.049,0x504c46)
   }
   cyl(18.761*s,.287,u*8.907,.185,.545,0x454444)
   cyl(18.761*s,52.143,u*8.907,.206,.24,0x615b50)
   box(18.691*s,52.202,u*8.907,.221,.128,.192,0x615b50)
  }
  box(s*18.717,y2,0,.21,.242,6.455,ivory,'stone')
  const count=Math.round(span/2.965)
  for(let j=0;j<count;j++){
   const y=y1+.12+(j+.5)*span/count
   part('plane',s*18.66,y,0,5.98,span/count-.012,1,white,'ghCeramic',s*PI/2)
  }
 }
 // A climbing screen facing the close loggias. Vines start in an elevated
 // trough, anchored clear of the passage on the west and east blocks.
 function greenGable(block){
  for(let e of [-1,1]){
   box(18.862,3.27,1.459*e,.383,.332,2.88,0x594c42,'stone')
   box(18.868,3.439,1.459*e,.351,.018,2.825,soil)
   box(18.881,3.397,1.459*e,.392,.036,2.908,0xb9a276,'brass')
  }
  const c=0x7d7265
  for(let y of [3.515,4.878,6.213])box(18.744,y,0,.055,.026,5.825,c,'brass')
  for(let z of [-2.866,-1.429,0,1.429,2.866]){
   box(18.741,4.86,z,.056,2.816,.047,c,'brass')
   for(let y of [3.515,4.878,6.213])box(18.704,y,z,.09,.09,.081,c)
   box(18.826,3.04,z,.291,.16,.071,c)
  }
  for(let n=0;n<15;n++){
   const z=.379*(n-7),p=n*7.727+block*21+.823*sin(n*4.98)
   box(18.783,4.859,z,.013,2.691,.013,0x938374,'brass')
   let x=18.816,y=3.417,w=z
   const h=2.044+.61*cos(p)+.255*sin(3.03*p)
   for(let k=0;k<10;k++){
    const a=p+k*1.04,Y=y+h*.1,W=z+.184*sin(a),X=18.869+.051*cos(a)
    const dx=X-x,dz=W-w,dy=Y-y
    part('tube',(X+x)/2,(Y+y)*.5,(W+w)*.5,.013,hypot(dx,dy,dz),.013,0x756443,'plain',Math.atan2(dx,dz),Math.atan2(hypot(dx,dz),dy))
    if(renderer.isWebGLRenderer||k%2===0){
     const radius=.588+.14*cos(a*.67)
     part('sprayLeaf',X,Y,W,radius,.95*radius,.322,[0xb5bc8c,0xa5be79,0xc9db96,0xa4bf87][(n+k)%4],'twig',PI*.5+.57*sin(a),.21,.51*cos(a))
     if(k>=4&&sin(3*a)>.62)part('sprayLeaf',X+.059,Y,W,.34+.079*cos(p),.316,.193,0xedcfb8,'sakura',PI*.5,.148,cos(p*.47))
    }
    x=X;y=Y;w=W
   }
  }
 }
 // A recessed balcony replaces a whole facade bay. The same clear opening is
 // used for the exterior, the apartment trim, the view frustum and walking.
 const sashFinish=0x77736a,railFinish=0x696861
 const terrace=p=>p.rooms.find(r=>r.id==='o'||r.id==='v')
 function openBay(p,u){
  const r=terrace(p)
  return r&&u>r.bounds[0]&&u<r.bounds[2]
 }
 bathAssets()
 const roots=blocks.map(([x,z,r,n],i)=>{
 let root=new T.Group();root.position.set(x,0,z);root.rotation.y=r;scene.add(root);parent=root
 const tint=[0xdeb980,0xa7bdcc,0xbd806b,0xd6b28b][i]
 for(let s of [-1,1]){
 localZ=s
 box(18.535*s,26,0,.165,52,19.3,ivory,'base')
 endElevation(s,i,tint)
 box(0,s>0?27.5:26,9.55,5.97,s>0?49:52,.27,ivory,'base')
 for(let f=0;f<=top;f++){
 const y=f*H,c=f<2?0x585454:f<(i===2?8:9)?tint:ivory
 // Recessed flats look down onto the joint with the slab. Stagger the
 // exposed tops by 2–4 mm, below the 5 mm floor finish cut in truesize.
 const seam=f ? .004 : 0,cap=H+.004
 if(f===2||f===(i===2?8:9)){
 box(0,y-.078,9.884,37.35,.175,.62,f===2?0x383432:0xc9b698,'stone')
 box(0,y+.034,9.924,37.44,.049,.674,f===2?0x70635a:0xe9d2ac)
 }
 if(f||s<0){
 for(let j of [-1,1]){
 let x=j*1.27
 box(x,y+1.54,9.72,1.47,2.29,.16,sashFinish);part('plane',x,y+1.58,9.815,1.385,2.196,1,0xcccccc,'glass',s===1?0:PI)
 for(const t of [-1,1]){
  box(x+t*.731,y+1.58,9.909,.081,2.34,.312,ivory,'stone')
  box(x,y+1.58+t*1.132,9.909,1.47,.069,.312,ivory,'stone')
 }
 box(x,y+1.6,9.84,.035,2.22,.04,sashFinish)
 box(x,y+.17,9.8,1.53,.34,.18,0xb99a72,'panel')
 }
 }
 for(let p of layouts.filter(p=>p.s===s)){
 let a=p.x,w=p.w,breaks=[0,...p.windows,w],m=breaks.length-1
 for(let j=0;j<m;j++){
 let step=breaks[j+1]-breaks[j],x=a+breaks[j]+step*.5,win=step*(f===0?.76:j%2?.49:.62),side=(step-win)*.5
 if(f&&openBay(p,x-a)){
   // Open-air reveals and continuous slab edge. Leave the room glazing at the inner door.
   const dark=railFinish,lip=10.31
   // Seat the slab and soffit inside the 166 mm side returns. Coincident
   // ends on all three boxes alternated between white and plaster in motion.
   // Keep the three centres within the floor's 100 mm ownership margin
   // so the edge and soffit move with the tiles and rail at true size.
   box(x,y-.09,9.814,step-.30,.21,1.096,ivory,'sandstone')
   box(x,y+H-.095,9.82,step-.30,.194,1.08,ivory,'plaster')
   box(x,y-.09,10.364,step-.02,.218,.059,c,'stone')
   for(const t of [-1,1]){
    box(x+t*(step/2-.083),y+H/2+.003,9.816,.166,H,1.094,c,'plaster')
    box(x+t*(step/2-.18),y+1.45,9.816,.03,2.91,1.09,ivory,'stone')
   }
   if(elevations){
    // A rear sliding door below the uninterrupted lintel. The actual
    // loggia at this level takes over as soon as its floor streams in.
    part('plane',x,y+1.549,9.326,step-.15,3.097,1,0xeeeeed,'bayPanel',s===1?0:PI)
   }
   const railSpan=step-.309
   box(x,y+1.119,lip,railSpan,.052,.072,dark)
   box(x,y+1.149,lip,railSpan,.012,.075,0xb49b76,'brass')
   box(x,y+.126,lip,railSpan,.032,.04,dark)
   // Laminated glass in a narrow bronze channel.
   for(let n=0,N=Math.ceil(railSpan/1.1);n<N;n++){
    const px=x-railSpan/2+(n+.5)*railSpan/N
    box(px,y+.617,lip,railSpan/N-.012,.957,.013,0xe8f4f6,elevations?'railPane':'baScreen')
    if(n)box(px-railSpan/(2*N),y+.617,lip,.024,.97,.034,dark)
   }
   rnd();rnd()
   continue
 }
 let sill=f===0?.21:.54,head=f===0?2.77:2.64
 const mid=x
 if(f){x=a+p.bays[j][0];win=p.bays[j][1]}
 const jamb=(d,h,y,z,t,color,mat)=>{
   const edge=mid+d*step*.5,inner=x+d*win*.5
   box((edge+inner)*.5,y,z,abs(edge-inner),h,t,color,mat)
 }
 for(let d of [-1,1])jamb(d,cap-seam,y+(cap+seam)/2,9.52,.34,c,f<2?'sandstone':'plaster')
 box(x,y+sill/2,9.52,win,sill,.34,c,'plaster')
 if(f){
 box(mid,y+sill/2,9.337,step,sill,.035,wall)
 box(mid,y+(head+H+.002)/2,9.337,step,H+.002-head,.035,wall)
 for(let d of [-1,1])jamb(d,head-sill,y+(head+sill)/2,9.337,.035,wall)
 box(x,y+sill,9.24,win+.08,.052,.36,ivory)
 }
 box(x,y+(head+cap)/2,9.52,win,cap-head,.34,c,'plaster')
 // The glazed facade supplies the only frame. Keep the first living
 // room's fixed version separate while its opening casement streams in.
 legacy=i===0&&f===1&&p===layouts[0]&&j===1
 for(let d of [-1,1]){
 box(x+d*win*.5,y+(sill+head)*.5,f?9.44:9.5,.057,head-sill,.112,sashFinish)
 box(x,y+(d>0?head:sill),f?9.44:9.49,win+.052,.057,.112,sashFinish)
 }
 box(x-.135*win,y+(sill+head)/2,f?9.461:9.54,.043,head-sill,.092,sashFinish)
 for(let k of [-1,1])box(x+k*(win*.5-.042),y+(sill+head)*.5,f?9.495:9.57,.012,head-sill,.012,0x999387)
 legacy=false
 box(x,y+sill-.044,f?9.639:9.73,win+.102,.06,f?.438:.25,0xa59a88)
 box(x,y+sill-.005,f?9.646:9.747,win+.149,.014,f?.454:.252,0x948f85)
 box(x,y+sill-.036,9.867,win+.149,.034,.012,0x938b80)
 box(x,y+head+.072,9.703,win+.11,.086,.115,f<2?0x615951:0xf7efdc)
 if(f===top&&j%2===1)part('crown',x,y+head-.45,9.89,win+.34,.88,.43,ivory,'plaster',s>0?0:PI)
 if(f===1&&j%2===1){
 box(x,y+1.056,9.822,win,.038,.062,metal)
 box(x,y+.589,9.822,win,.025,.029,metal)
 for(let c=-4;c<5;c++)box(x+win*c*.112,y+.822,9.822,.019,.463,.024,metal)
 for(let c of [-1,1])box(x+c*win*.479,y+.822,9.723,.036,.489,.211,metal)
 }
 part('plane',x,y+(sill+head)/2,f?9.44:9.53,win,head-sill,1,f?[0x9ba7ad,0xc3c2b9,0x77818b,0xe7e3da][Math.floor(rnd()*4)]:white,f?(rnd()<.46?'glass':'glass2'):j%2?'shopglass':x<0?'cafe':'storefront',s===1?0:PI)
 if(j%2===0&&f){
 // Next to a loggia the guard must follow the bay, even when the
 // window is off-centre. Keep its underside on the same floor too.
 const planter=f<11&&Math.sin(f*17+x*7+i*85)>.68
 const beside=openBay(p,breaks[j+1]+.01)||openBay(p,breaks[j]-.01)
 if(beside)x=mid
 box(x,y+.011,9.96,step,.258,.86,0xf7f3ea,'sandstone')
 box(x,y-(beside ? .093 : .118),10.292,step,beside ? .101 : .051,.168,0x635c54)
 box(x,y+.204,10.303,step,.034,.039,metal)
 if(planter){
 const px=x+step*.226
 box(px,y+.255,10.038,.774,.221,.28,0x5b4e43,'stone')
 box(px,y+.376,10.032,.809,.042,.302,0x443a34)
 for(let v=-2;v<3;v++)part('plane',px+v*.145,y+.506,10.04,.46,.371,1,0xacae87,v%2?'sage':'reed',v*.78)
 }
 // Metal handrail with return bars and plate fixings, at actual slab width.
 const reach=step*.5-(f===1?.047:.279),spindles=Math.ceil(2*reach/.148)
 box(x,y+1.11,10.31,2*reach+.061,.041,.053,railFinish)
 box(x,y+1.13,10.31,2*reach+.064,.007,.056,0x867e71)
 for(let k=1;k<spindles;k++)box(x-reach+2*reach*k/spindles,y+.65,10.31,.022,.873,.026,railFinish)
 for(let t of [-1,1]){
  const px=x+t*reach
  box(px,y+.629,10.31,.033,1,.035,railFinish)
  box(px,y+.159,10.31,.069,.027,.072,0x777570)
  if(f===1){
   box(px,y+1.11,10.011,.052,.055,.575,metal)
   box(px,y+.204,10.011,.036,.034,.575,metal)
   for(let k=1;k<5;k++)box(px,y+.65,10.31-k*.142,.018,.874,.022,metal)
  }
 }
 }else if(f){
 const topEdge=y+.422
 box(x,topEdge-.394,9.721,win+.09,.785,.068,0x9c876a)
 part('plane',x,topEdge-.394,9.757,win+.027,.729,1,f<10?0xe8ceac:0xfbf7f2,'ghGirih',s===1?0:PI)
 }else{
 box(x,y+.115,9.715,step,.21,.12,0x56504b,'marble')
 box(x,y+2.95,9.77,step,.09,.35,gold,'brass')
 // Horizontal coursing, expansion joints and metal kick-plates.
 for(let t of [-1,1]){
  const jamb=x+t*(step*.5-side*.5)
  box(jamb,.168,9.741,side,.306,.132,0x484442,'stone')
  box(jamb,1.546,9.697,.009,2.398,.021,0x453f3b)
  for(let y of [.584,1.138,1.691,2.243,2.797])box(jamb,y,9.694,side,.008,.012,0x393531)
 }
 box(x,2.818,9.814,win+.334,.047,.231,0x615342,'brass')
 box(x,2.788,9.874,win+.232,.014,.028,0xffdea5,'light')
 }
 box(a+breaks[j]+.1,y+H/2+.002,9.84,.25,H,.31,f<2?0x584f47:f<9?tint:ivory,'plaster')
 if(f>1&&j%2===0){
 for(let t of [-1,1])box(x+t*(step*.5-.129),y+H*.49,9.96,.27,H,.81,f>=9?ivory:c,'plaster')
 // Recess the edge strip into the stone so its top and ends don't fight it.
 box(x,y+.011,10.351,step-.012,.246,.104,f>=9?ivory:c,'plaster')
 }
 if(f===0){
 box(x,y+2.34,9.661,win,.058,.19,0x7a673e,'brass')
 for(let t of [-1,1]){
 box(x+t*(win*.5+.084),1.435,9.762,.161,2.8,.17,0x977643,'brass')
 box(x+t*(win*.5+.084),1.435,9.859,.018,2.8,.026,0xffdb93,'light')
 }
 }
 }
 }
 }
 for(let d of [-1,1]){
 for(let a of [3.46,10.1,17.83]){
 box(d*a,37.73,9.97,.43,28.9,.62,0xfffaee)
 box(d*a,52.19,9.98,1.02,.29,.8,0xf8f6f1)
 }
 part('crown',d*1.27,51.012,10.01,1.924,1.134,.42,ivory,'plaster',s>0?0:PI)
 for(let x of [7.3,14.1]){
 box(d*x,52.61,9.94,2.13,1.09,.86,ivory,'plaster')
 box(d*x,53.23,9.95,2.33,.17,1.09,0xddd2bf,'stone')
 }
 box(d*2.89,26.1,9.98,.35,52.2,.8,ivory,'stone')
 box(d*18.4,26,9.86,.32,52,.54,ivory)
 }
 if(s===1){
 box(0,52.12,0,37.45,.42,19.9,ivory)
 box(0,52.366,0,37.56,.107,20.05,0x827e75)
 }
 box(0,51.92,9.97,37.5,.28,.48,0xf0e7d7)
 box(0,52.086,10.062,37.53,.041,.373,0x827768,'brass')
 box(0,52.039,10.244,37.53,.07,.014,0x85786e)
 for(let k=0;k<15;k++){
  box(-17.5+k*2.5,52.099,10.084,.019,.032,.34,0x736b62)
 }
 for(let t of [-1,1]){
  const x=2.584*t
  cyl(x,27.36,9.816,.119,49.852,0x8e7d65,'brass')
  for(let f=1;f<=top;f++){
   cyl(x,H*f+.376,9.816,.157,.068,0x74624f,'brass')
   box(x,H*f+.376,9.735,.056,.046,.112,0x61503e)
  }
  box(x,52.309,9.838,.25,.16,.33,0x73675d)
 }
 }
 localZ=1
 // Recessed portal with travertine surround and glazed central opening
 for(let j of [-1,1]){
 box(j*2.86,2.91,10.25,.43,5.82,1.45,white,'stone')
 box(j*2.03,1.5,9.88,1.51,3,.36,0x236054,'base')
 box(j*1.298,1.47,10.08,.095,2.94,.22,gold)
 box(j*2.2,1.72,10.08,.068,1.5,.11,0xffd595,'light')
 }
 box(0,3.24,10.24,6.16,.58,1.54,ivory,'sandstone')
 box(0,2.903,10.416,5.27,.089,1.214,0x362e29)
 box(0,2.856,10.87,4.75,.017,.058,0xffecbf,'light')
 box(0,.013,10.122,2.48,.025,1.166,0x514c46,'linen')
 for(let i=0;i<21;i++)box(0,.027,9.604+i*.052,2.415,.009,.013,0x877966)
 for(let d of [-1,1]){
 box(d*1.204,1.437,9.947,.058,2.857,.263,0x363537)
 box(d*1.158,1.42,10.033,.019,2.824,.044,0xd3b97c,'brass')
 box(d*1.37,1.451,10.218,.11,2.855,.163,0x6c5537,'brass')
 box(d*2.863,.19,10.283,.48,.38,1.45,0x534c43,'stone')
 }
 box(1.62,1.398,10.098,.206,.414,.046,metal)
 box(1.62,1.468,10.129,.145,.168,.025,0x112e32)
 cyl(1.62,1.316,10.133,.056,.018,0xdbc39a,'brass',.056,PI/2)
 box(1.62,1.607,10.121,.132,.009,.02,0xffecbf,'light')
 for(let j=-18;j<=18;j++)box(j*.14,4.63,10.41,.069,2.2,.27,ivory)
 box(0,5.92,10.24,6.16,.38,1.54,ivory,'stone')
 // Lipped canopy tray and lit soffit slots. Fascia returns to the stone piers.
 box(0,3.544,10.277,6.232,.046,1.579,0x786345,'brass')
 box(0,3.492,11.059,6.23,.071,.027,0x5e503b,'brass')
 box(0,2.953,11.013,6.206,.038,.073,0xb59b69,'brass')
 box(0,3.222,11.036,2.325,.462,.064,0xc9ab78,'brass')
 sign('КОРПУС   '+n,0,3.222,11.070,2.291,.426)
 for(let t of [-1,1]){
  const x=2.86*t
  for(let h=1;h<=6;h++)box(x,h*.853,10.975,.422,.009,.009,0x8d8377)
  box(x,1.016,10.983,.403,1.255,.03,0xddd0b9,'stone')
  box(x,.402,10.98,.458,.025,.057,0x887e72,'brass')
  for(let k=0;k<6;k++)box(t*(1.718+.081*k),1.467,10.068,.029,2.868,.027,0x32544a)
  box(t*2.201,1.727,10.105,.104,1.596,.124,0x84704d,'brass')
  box(t*2.201,1.727,10.172,.067,1.478,.02,0xffdfaa,'light')
  for(let y of [.948,2.5])box(t*2.201,y,10.156,.095,.034,.072,0xc3ab7b,'brass')
  glow(t*2.201,1.73,10.071,.89,3.36,0,0,0xc77831)
 }
 // Bronze casing, keypad, reader lens, and status light on the intercom.
 box(1.62,1.398,10.086,.223,.429,.031,0xb09a74,'brass')
 cyl(1.62,1.551,10.152,.035,.023,0x151715,'plain',.035,PI/2)
 cyl(1.62,1.551,10.165,.017,.004,0x244751,'plain',.017,PI/2)
 for(let j=0;j<3;j++)for(let k=0;k<3;k++)box(1.62+.032*(j-1),1.477-.027*k,10.146,.023,.016,.009,0x7b837a)
 box(1.62,1.25,10.124,.041,.005,.01,0xb5ffdd,'light')
 for(let j of [-1,1]){
  plant(j*2.3,10.69,1.53)
  // Metal signboard with a recessed face, bolted to the stone lintel.
  box(j*10,2.872,9.983,2.676,.455,.15,0xaa916b,'brass')
  sign(j<0?'КАФЕ':'МАРКЕТ',j*10,2.872,10.061,2.646,.422,0,'#423a32')
 }
 vestibule(root,i)
 flush();return root
 })
 parent=scene

 function partition(x,z,w,d,c=wall,m='plaster'){
 box(x,1.53,z,w,3.06,d,c,m)
 // Break long runs at regular board lengths so the ends of narrow strips
 // remain well-conditioned even for a near-clipped software camera.
 const parts=Math.ceil(max(w,d)/2.6)
 for(let k=0;k<parts;k++){
  let along=(k+.5)/parts-.5,X=x+(w>d?w*along:0),Z=z+(w>d?0:d*along)
  box(X,.068,Z,w>d?w/parts+.006:w+.036,.135,d>w?d/parts+.006:d+.036,0xb8ab99)
  box(X,.137,Z,w>d?w/parts+.008:w+.039,.005,d>w?d/parts+.008:d+.039,0xb7aa99)
 }
 box(x,2.975,z,w+.05,.086,d+.05,ivory)
 box(x,2.935,z,w+.075,.019,d+.075,0xe6d8c4)
 hit(x,z,w,d)
 }
 function wallDoor(x1,x2,z,mid,dw=1.12,c=wall){
 const left=mid-dw*.5,right=mid+dw*.5,entry=abs(z-1.34)<.005
 if(dw<1.5)lintels.push([...mapped(mid,z),...(turn%2?[.11,dw/2]:[dw/2,.11])])
 if(left>x1)partition((left+x1)/2,z,left-x1,.14,c)
 if(right<x2)partition((x2+right)/2,z,x2-right,.14,c)
 const trim=entry?0xb3997c:0xebe1d2
 box(mid,2.67,z,dw,.8,.14,c,'plaster')
 for(let x of [left,right]){
 let dir=x<mid?-1:1
 box(x,1.139,z,.043,2.278,.163,0x9b826d)
 box(x+.028*dir,1.138,z,.056,2.276,.178,trim)
 box(x+.057*dir,1.138,z,.005,2.276,.18,entry?gold:0xd1bea6)
 box(x+.018*dir,.06,z,.064,.12,.18,0xab9781)
 }
 box(mid,2.266,z,dw+.04,.024,.163,0x967e68)
 box(mid,2.304,z,dw+.113,.055,.178,trim)
 box(mid,2.334,z,dw+.119,.005,.18,entry?gold:0xd1bea6)
 box(mid,.016,z,dw,.014,.19,0xb09d81)
 if(entry){
 // An inset number panel over the opening and a backlit doorbell beside it.
 box(mid,2.503,z-.093,.668,.291,.047,0xb79a6c)
 box(mid,2.504,z-.107,.649,.269,.023,0x3f382e)
 box(mid-.723,1.287,z-.087,.093,.178,.039,0x836449)
 box(mid-.723,1.287,z-.11,.081,.153,.016,0x3b342e)
 cyl(mid-.723,1.273,z-.121,.034,.01,0xffdfad,'light',.034,PI/2)
 cyl(mid-.723,1.273,z-.128,.028,.006,0x998364,'plain',.028,PI/2)
 // Thin brass-capped mouldings on the public side of each run of plaster.
 for(let [a,b] of [[x1+.16,left-.405],[right+.2,x2-.16]]){
 if(b-a<.48)continue
 let n=Math.ceil((b-a)/1.58)
 for(let i=0;i<n;i++){
 let w=(b-a)/n-.06,x=a+(i+.5)*(b-a)/n
 for(let j of [-1,1]){
 box(x+j*w*.5,1.525,z-.081,.026,2.45,.021,0xdbcbb6)
 box(x,1.525+j*1.215,z-.081,w,.026,.021,0xdbcbb6)
 }
 }
 }
 }
 }
 // Reusable fabric meshes. The seams and silhouette are part of the geometry.
 function fabrics(){
 if(geo.bedQuilt)return
 function mesh(name,g,fn){
 const a=g.attributes.position
 for(let j=0;j<a.count;j++)a.setXYZ(j,...fn(a.getX(j),a.getY(j),a.getZ(j)))
 g.computeVertexNormals();geo[name]=g
 }
 const curve=(name,pts,n=20)=>{geo[name]=new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),n)}
 curve('turnedClay',[[0,-.5],[.31,-.5],[.4,-.45],[.485,-.34],[.5,-.18],[.466,-.04],[.38,.12],[.25,.23],[.205,.32],[.205,.46],[.23,.485],[.217,.5],[.171,.495],[.17,.33],[.12,.19],[0,.15]])
 curve('paperShade',[[.02,-.5],[.30,-.48],[.418,-.39],[.478,-.24],[.5,-.05],[.48,.10],[.392,.24],[.24,.385],[.133,.466],[.121,.50],[0,.5]],30)
 curve('oakPedestal',[[0,-.5],[.42,-.5],[.49,-.47],[.5,-.43],[.47,-.37],[.372,-.20],[.304,-.04],[.293,.12],[.33,.25],[.448,.395],[.5,.484],[0,.49]])
 // Pinched corners and a deep, relaxed centre rather than a cuboid pillow.
 mesh('down',new T.BoxGeometry(1,1,9/10,9,9,2),(x,y,z)=>{
 let u=2*x,v=2*y,edge=(1-u*u)*(1-v*v)
 let tuck=(.020*sin(16*v+u*4)+.017*cos(19*u-5*v))*(1-edge)
 return [x*(.965-.071*(1-v*v)+tuck),y*(.964-.063*(1-u*u)+tuck),z*(.108+1.02*Math.pow(max(0,edge),.435)+tuck*2.8-.143*Math.exp(-17*(u*u+v*v)))]
 })
 function cloth(name,short){
 mesh(name,new T.BoxGeometry(1,1,1,18,1,short?6:17),(x,y,z)=>{
 let u=x*2,v=z*2,a=abs(u),e=max(0,(a-.78)/.22),t=short?0:max(0,(v-.82)/.18)
 let folds=.037*sin(14*u+v*2.2)+.025*sin(21*u-v*5)+.024*sin(10*v+u*1.1)
 let Y=.39+.16*y+folds-.98*e*e-.94*t*t-.19*v*v*(short?.37:1)
 return [x*(1-.078*e*e),Y,z*(1-.044*t*t)+.012*sin(u*5)+.021*u]
 })
 }
 cloth('bedQuilt',false);cloth('wovenThrow',true)
 mesh('gathered',new T.PlaneGeometry(1,1,46,7),(x,y)=>{
 let u=x+.5,v=.5-y
 const a=u*PI*10.4+.168*sin(3.1*v+u*7)+.2*sin(11*u)
 return [x*(.90+.115*v)+.01*sin(5*v+u*5),y+.003*v*sin(a),.435*cos(a)+.06*sin(2*a)+.031*sin(8*x+v*6)]
 })
 // Slightly rolled outer edge on sofa cushions, ottomans, bed base and headboard.
 mesh('roundedPad',new T.BoxGeometry(1,1,1,4,4,4),(x,y,z)=>{
 const d=new T.Vector3(x,y,z),b=d.clone().clampScalar(-.27,.27)
 b.addScaledVector(d.sub(b).normalize(),.23)
 return b.toArray()
 })
 mats.screenIdle=new T.MeshBasicMaterial({map:canvas(320,160,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,w,h)
 for(const [t,v] of [[0,'#394047'],[.29,'#282c30'],[.49,'#24282b'],[.65,'#181b20'],[.92,'#363836'],[1,'#232425']])g.addColorStop(t,v)
 c.fillStyle=g;c.fillRect(0,0,w,h)
 c.fillStyle='#adbed420';c.beginPath();c.moveTo(6,0);c.lineTo(24,0);c.lineTo(56,160);c.lineTo(38,160);c.fill()
 })})
 if(store.gpu){
  const screen=mats.screenIdle
  mats.screenIdle=new T.MeshStandardMaterial({map:screen.map,roughness:.152,metalness:.19,color:0x9caaae})
 }
 mats.loom=new T.MeshLambertMaterial({map:canvas(512,512,(c,w,h)=>{
 let n=9723
 function warp(){n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}
 c.fillStyle='#d7c8b5';c.fillRect(0,0,w,h)
 for(let j=0;j<w;j++){
 c.fillStyle=j%3?'#6958370c':'#fffffa34';c.fillRect(j,0,1,h)
 c.fillStyle=j%2?'#9d856513':'#fffdeb3c';c.fillRect(0,j,w,1)
 }
 for(let j=0;j<32000;j++){
 c.fillStyle=warp()>.5?'#fffcf241':'#6c59452e'
 c.fillRect(warp()*w,warp()*h,1.3+warp()*6,1.3)
 }
 for(let margin of [4,8,28,31,42,45]){
 c.strokeStyle='#826a5260';c.lineWidth=margin===28?3:1;c.strokeRect(margin,margin,w-margin*2,h-margin*2)
 }
 for(let i=14;i<500;i+=12)for(let j of [18,494]){
 c.fillStyle='#7f66462b';c.fillRect(i,j-3,7,6);c.fillRect(j-3,i,6,7)
 }
 })})
 }
 function lamp(x,z,len=.49,rad=.38){
 fabrics()
 const y=3-len+.045,h=min(.35,rad*.63)
 cyl(x,3.003,z,.133,.048,0x695037)
 cyl(x,(2.993+y)/2,z,.008,2.993-y,0x463627)
 cyl(x,y+h*.51,z,.065,.064,0xb18a52)
 part('paperShade',x,y,z,rad,h,rad,0xffefd6,'linen')
 for(let j of [-1,1]){
 cyl(x,y+j*h*.42,z,(j===1?.339:.787)*rad,.009,0xb99a6a)
 }
 cyl(x,y-h*.493,z,.62*rad,.019,0xffedc6,'light')
 glow(x,3.008,z,1.49,1.49,0,PI/2,0xc79e6e)
 }
 function art(x,z,w,dir=1,image=2){
 box(x,1.94,z,w,.91,.059,0x75583b)
 box(x,1.94,z+dir*.029,w-.029,.882,.008,0xfaf3e8)
 box(x,1.94,z+dir*.035,w-.134,.774,.008,white,print(image,(w-.134)/.774))
 for(let s of [-1,1]){
 box(x+s*(w*.5-.012),1.94,z+dir*.03,.015,.901,.041,0x886f52)
 box(x,1.94+s*.445,z+dir*.03,w-.037,.014,.041,0x886f52)
 }
 }
 function couch(x,z,dir,c){
 fabrics()
 const sage=c===0x647059||c===0x736c5a
 const textile=sage?0x80836d:c===0x8b9b8b?0xb0b29c:c===0x90a6ac?0xc0c5bf:0xd2c2ae
 for(let t of [-1,1])for(let j of [-1,1]){
 cyl(x+t*.324,.089,z+j*.936,.052,.156,0x6e4e32)
 cyl(x+t*.324,.028,z+j*.936,.055,.02,0xb39757)
 }
 part('roundedPad',x,.202,z,.898,.184,2.29,textile,'linen')
 box(x,.122,z,.773,.039,2.13,0x745c45,'wood')
 part('roundedPad',x-dir*.367,.562,z,.194,.77,2.279,textile,'linen')
 for(let j of [-1,1]){
 let a=z+j*.478
 part('roundedPad',x+dir*.048,.379,a,.791,.204,.946,textile,'linen')
 part('roundedPad',x-dir*.207,.691,a,.222,.607,.963,textile,'linen',0,0,dir*.16)
 // Thin welts at the edge of the seat and the top of the back cushions.
 cyl(x+dir*.444,.397,a,.006,.803,sage?0x757564:0xb6a58e,'linen',.006,PI/2)
 cyl(x-dir*.241,.992,a,.006,.753,sage?0x757564:0xb6a58e,'linen',.006,PI/2)
 part('roundedPad',x,.403,z+j*1.06,.917,.544,.201,textile,'linen')
 part('down',x+dir*.055,.665,z+j*.696,.487,.505,.202,j===1?0xab7858:0x788268,'linen',dir*PI/2+localZ*j*.36,-localZ*.28,j*.174)
 }
 part('down',x+dir*.14,.61,z+.405,.455,.343,.181,0xeaddc5,'linen',dir*PI/2+.156,-localZ*.36,.22)
 hit(x,z,.88,2.28,true);shadow(x,z,1.73,3.39,.047)
 }
 function table(x,z,r=.99){
 diningShapes()
 const cafe=r>1.08,seat=cafe?0x8a6a53:0xb9a78f,frame=cafe?0x624632:0x956c4d
 // A turned pedestal with a recessed brass foot and a bullnose tabletop.
 part('dineStem',x,.028,z,r*.53,.694,r*.53,frame)
 cyl(x,.056,z,r*.51,.013,0xb79760,'brass')
 part('dineEdge',x,.746,z,r,.054,r,0xecdecf,cafe?'marble':'wood')
 cyl(x,.721,z,r*.986,.009,0xb69465,'brass')
 for(const t of [-1,1]){
  const b=z+t*(r*.49+.211)
  // The curved back wraps around the seat. Its two uprights continue to the floor.
  for(const u of [-1,1])for(const v of [-1,1]){
   const rear=t===v,h=rear?.738:.427
   part('limb',x+u*(rear?.18:.17),.007+h/2,b+v*(rear?.144:.157),.034,h+.012,.034,frame,'plain',0,v*(rear?.11:-.087),u*(rear?.055:.103))
  }
  part('dineEdge',x,.427,b,.438,.048,.424,frame)
  part('dineSeat',x,.475,b,.458,.079,.447,seat,'linen')
  part('dineBow',x,.745,b+.015*t,.487,.214,.457,frame,'plain',t*localZ<0?PI:0)
  part('dineBow',x,.748,b+.009*t,.439,.171,.423,seat,'linen',t*localZ<0?PI:0)
  shadow(x,b,.68,.761,.029)
  // A pair of handled cups and saucers with coffee just below the rim.
  const px=x+.072*t,pz=z+t*r*.276
  part('dinePlate',px,.776,pz,.159,.014,.159,ivory,'porcelain')
  chinaCup(px,.781,pz,t,ivory,true)
 }
 if(cafe){
  // A smaller plate and linen napkin on the wider café tables.
  part('dinePlate',x-.302,.776,z,.257,.024,.257,0xf2ebe0,'porcelain')
  for(let j=0;j<3;j++)part('dineSeat',x-.316+.013*j,.794+.014*j,z+.013*j,.085,.016,.083,0xc98a51)
  box(x+.289,.779,z,.143,.012,.241,0xcbbb9f,'linen',.21)
  box(x+.284,.787,z,.14,.004,.22,0xe3d6c2,'linen',.21)
 }
 // Stoneware bud vase and three eucalyptus stems.
 part('dineVase',x,.774,z,.103,.165,.103,0x858c7a,'porcelain')
 for(let i=0;i<3;i++){
  let a=i*2.36,bend=.25+.11*i,len=.224+i*.035
  part('limb',x+.5*len*sin(bend)*sin(a),.916+.5*len*cos(bend),z+.5*len*sin(bend)*cos(a),.005,len,.005,0x506346,'plain',a*localZ,bend)
  for(let j=0;j<3;j++){
   const t=len*(.39+.31*j)
   part('dineLeaf',x+t*sin(bend)*sin(a),.919+t*cos(bend),z+t*sin(bend)*cos(a),.055,.086,.014,[0x8a946e,0x586b52,0x778965][j],'plain',localZ*a,(j%2?-.88:.83),.34)
  }
 }
 hit(x,z,r,r+1,true);shadow(x,z,r*1.8,r*2.6,.044)
 }
 // Plumbing is permanent, including in the unfurnished walkthrough.
 function bathAssets(){
 if(geo.baSink)return
 // Revolved sections preserve the hollow bowl, rolled lip, thin seat and lid.
 const shape=(profile,n=28)=>new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),n)
 geo.baSink=shape([[0,0],[.22,0],[.27,.02],[.361,.104],[.432,.254],[.476,.482],[.499,.88],[.5,.963],[.493,1],[.47,.998],[.46,.945],[.444,.652],[.406,.481],[.349,.342],[.262,.241],[.173,.193],[.066,.166],[0,.166]],mobile?36:64)
 geo.baPan=shape([[0,.015],[.18,.02],[.267,.054],[.331,.114],[.4,.23],[.458,.382],[.493,.596],[.5,.904],[.493,.977],[.469,1],[0,1]],28)
 geo.baLid=shape([[0,.005],[.445,.005],[.48,.056],[.494,.212],[.5,.52],[.494,.74],[.47,.865],[.418,.919],[0,1]],28)
 geo.baBottle=shape([[0,0],[.405,0],[.467,.014],[.49,.032],[.5,.067],[.5,.816],[.496,.854],[.475,.897],[.431,.922],[.255,.952],[.218,.975],[.204,1],[0,1]],32)
 geo.baRound=new T.CircleGeometry(.5,52)
 function arc(nodes,r,n=16){return new T.TubeGeometry(new T.CatmullRomCurve3(nodes.map(v=>new T.Vector3(...v))),n,r,8,false)}
 geo.baTap=arc([[0,0,0],[0,.123,0],[.005,.185,0],[.035,.218,0],[.093,.222,0],[.157,.221,0],[.18,.207,0],[.184,.181,0]],.011)
 geo.baHose=arc([[0,0,0],[.011,-.265,0],[.084,-.456,0],[.207,-.514,0],[.286,-.415,0],[.254,-.096,0],[.172,.215,0],[.132,.39,0]],.006,25)
 geo.baHead=arc([[0,0,0],[.156,0,0],[.39,0,0],[.437,-.004,0],[.459,-.023,0],[.463,-.078,0]],.011)
 const gradient=(ctx,w,h,stops,x=0,y=h)=>{
 let g=ctx.createLinearGradient(0,0,x,y)
 for(let [t,c] of stops)g.addColorStop(t,c)
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 }
 // Keep baked highlights for the software path, use satin PBR on WebGL.
 function finish(id,map,roughness,metalness=0){
 mats[id]=renderer.isWebGLRenderer?new T.MeshStandardMaterial({map,roughness,metalness}):new T.MeshLambertMaterial({map})
 }
 finish('baRib',canvas(512,512,(c,w,h)=>{
 c.drawImage(assets.finishes,5,633,605,605,0,0,w,h)
 c.globalCompositeOperation='multiply'
 for(let x=0;x<w;x+=16){
 const ramp=c.createLinearGradient(x,0,x+16,0)
 for(let [u,r] of [[0,'#989d9c'],[.19,'#c9d5ce'],[.4,'#e8f6f0'],[.75,'#d7e3de'],[1,'#989d9c']])ramp.addColorStop(u,r)
 c.fillStyle=ramp;c.fillRect(x,0,16,h)
 }
 }),.46)
 if(store.gpu){
  mats.baRib.bumpMap=mats.baRib.map
  mats.baRib.bumpScale=.0031
  mats.baRib.roughness=.355
 }
 // A silvered disk with blurred reflections of warm oak, stone and the doorway.
 mats.baMirror=new T.MeshBasicMaterial({map:canvas(384,448,(c,w,h)=>{
 gradient(c,w,h,[[0,'#cfcabc'],[.2,'#ddd8c9'],[.31,'#bcafa0'],[.42,'#b6b6a8'],[.6,'#9a9d93'],[.9,'#aaa89e'],[1,'#bbb9ae']],w,0)
 c.globalAlpha=.39
 gradient(c,w,h,[[0,'#ffffff'],[.21,'#fffef7'],[.29,'#ddd9c6'],[.53,'#8c8172'],[.78,'#9e988b'],[.9,'#c6bba7'],[1,'#776e60']])
 c.globalAlpha=.21
 gradient(c,w,h,[[0,'#99acaa'],[.26,'#dbe6de'],[.34,'#fff'],[.39,'#eee'],[.41,'#aeaca6'],[.69,'#919795'],[.86,'#ffeccb'],[1,'#fbfbfc']],w,h*.37)
 })})
 const pane=canvas(128,256,(c,w,h)=>gradient(c,w,h,[[0,'#e5fffd58'],[.023,'#e5fffd18'],[.23,'#b1d5d315'],[.32,'#f5ffff29'],[.36,'#e5fffd1a'],[.44,'#c1ebed0b'],[.8,'#d9f8f311'],[.995,'#e5fffd38'],[1,'#e5fffd70']],w,h*.13))
 mats.baScreen=new T.MeshBasicMaterial({map:pane,side:T.FrontSide,opacity:.53,transparent:true,depthWrite:false})
 mats.baScreen.userData.glow=true
 const bottleArt=canvas(512,192,(c,w,h)=>{
  c.fillStyle='#f1e8d6';c.fillRect(0,0,w,h)
  c.textAlign='center';c.fillStyle='#383a30'
  for(const q of [128,384]){
   c.font='bold 27px Georgia';c.fillText('NEROLI',q,66)
   c.font='14px Arial';c.fillText('B O T A N I C A',q,95)
   c.fillRect(q-39,114,78,2)
   c.font='13px Arial';c.fillText('250 ml',q,147)
  }
 })
 mats.neroli=new T.MeshStandardMaterial({map:bottleArt,roughness:.81})
 geo.sprayLine=arc([[0,0,0],[.014,-.27,.03],[.036,-.413,.076],[.113,-.486,.11],[.191,-.449,.128],[.2,-.206,.108],[.156,.196,.061],[.15,.428,.051]],.0065,26)
 geo.soapBar=shape([[0,0],[.39,0],[.47,.09],[.5,.37],[.5,.68],[.47,.89],[.39,.985],[0,1]],24)
 }
 function baFlask(x,y,z,h,pump=false){
  const w=h*.393,cap=pump?0x302e29:0xb49764
  part('baBottle',x,y,z,w,h*.84,w,pump?0x754329:0x788781,'porcelain')
  cyl(x,y+h*.866,z,w*.46,h*.092,cap,'brass')
  cyl(x,y+h*.439,z,w*1.021,h*.407,white,'neroli')
  for(const q of [.805,.899])cyl(x,y+h*q,z,w*.475,.0021,pump?0xb5935f:0xe6cc96,'brass')
  if(pump){
   cyl(x,y+h*.959,z,.011,h*.105,cap)
   part('soft',x+.017,y+h*1.022,z,.051,.009,.015,cap)
   cyl(x+.039,y+h*1.002,z,.009,.012,cap)
  }
 }
 function baSoap(x,y,z){
  part('baSink',x,y,z,.129,.018,.089,0xf2e8da,'porcelain')
  part('soapBar',x,y+.009,z,.097,.026,.062,0xe4c792,'plain',-.14)
  for(let j of [-1,0,1])box(x+j*.008,y+.035,z,.003,.0009,.017,0xcda775)
 }
 function baWC(x,z){
 const f='brass'
 // Concealed cistern with a stone ledge and two flush buttons.
 box(x,.61,z+.09,.619,1.154,.18,0xece5db,'marble')
 box(x,1.202,z+.091,.643,.04,.211,white,'marble')
 box(x,.953,z+.191,.224,.153,.019,0x42392e)
 box(x,.953,z+.204,.216,.145,.011,0xdec288,f)
 for(let j of [-1,1]){
 let u=x+.047*j,d=j<0?.083:.058
 cyl(u,.955,z+.212,d,.007,0x594637,'plain',d,PI/2)
 cyl(u,.955,z+.218,d-.006,.008,0xdec288,f,d-.006,PI/2)
 }
 // Rolled cotton guest towels on the dry cistern shelf.
 for(const j of [-1,1]){
  const q=x+j*.069
  if(renderer.isWebGLRenderer){
   if(!geo.terryRoll){
    const points=[]
    for(let n=0;n<=70;n++){
     const a=n*.333,r=.004+n*.000756
     points.push(new T.Vector3(cos(a)*r,sin(a)*r,0))
    }
    geo.terryRoll=new T.TubeGeometry(new T.CatmullRomCurve3(points),74,.0035,5,false)
   }
   part('terryRoll',q,1.283,z+.171,1,1,1,j<0?0xe9ded1:0xfffbf0,'linen')
   for(const lip of [-1,1])cyl(q,1.283,z+.094+lip*.046,.1235,.005,0xd2c5b0,'linen',.1235,PI/2)
  }
  cyl(q,1.283,z+.094,.122,.144,j<0?0xe1daca:0xfffaef,'linen',.122,PI/2)
  if(!renderer.isWebGLRenderer)for(const r of [.093,.064,.036])cyl(q,1.283,z+.166+(.1-r)*.03,r,.002,r===.064?0xd9d0bf:0xf3ebdd,'linen',r,PI/2)
 }
 // Wall-hung pan, seat gasket and soft-closing porcelain lid.
 for(let side of [-1,1]){
  const a=x+side*.084
  cyl(a,.446,z+.198,.033,.022,0x807768,'chrome')
  cyl(a,.463,z+.197,.016,.033,0xb5afa1,'chrome')
  cyl(a,.475,z+.198,.024,.062,0xc6c0b6,'chrome',.024,0,PI/2)
 }
 const t=z+.441
 part('soft',x,.329,z+.253,.338,.231,.258,0xf7f4ee,'porcelain')
 part('baPan',x,.154,t,.384,.284,.544,white,'porcelain')
 part('baLid',x,.437,t,.37,.012,.522,0x827e73)
 part('baLid',x,.446,t,.378,.026,.537,0xebe9e1,'porcelain')
 part('baLid',x,.47,t,.372,.006,.525,0xaca99e)
 part('baLid',x,.474,t,.389,.028,.55,white,'porcelain')
 shadow(x,t,.78,1.11,.047)
 hit(x,z+.36,.42,.714)
 }
 const vanityDisks=[]
 function baVanity(wallX,z,small=false,tone=0xcca986){
 const f='brass',w=small==='compact'?.5:small?.61:.901,d=small?.35:.533,x=wallX+d*.5,u=wallX+d*.594
 const loop=(dz,h,dia,col,id)=>part('baRound',wallX+dz,h,z,dia,dia,1,col,id,PI/2)
 // Floating oak vanity, recessed finger pulls, underlighting and stone top.
 box(x,.547,z,d-.012,.428,w-.035,0x75614d,'wood')
 for(let h of [.451,.655]){
 box(wallX+d,h,z,.034,.192,w-.026,tone,'oak')
 box(wallX+d+.019,h+.081,z,.011,.011,w-.045,0xdec288,f)
 }
 box(x+.013,.789,z,d+.061,.057,w+.016,white,'marble')
 box(x,.333,z,d*.81,.009,w*.92,0xffde9d,'light')
 glow(x,.044,z,d*1.84,w*1.44,0,-PI/2,0xdda453)
 part('baSink',u,.819,z,small?.286:.38,.148,small?.398:.52,white,'porcelain')
 cyl(u,.847,z,.049,.009,0x6c6251)
 cyl(u,.853,z,.045,.006,0xe9e3db,'chrome')
 if(renderer.isWebGLRenderer){
  // Rebated waste and an aerator with a recessed dark face.
  if(!geo.wasteLip)geo.wasteLip=new T.TorusGeometry(.0235,.0016,6,36)
  part('wasteLip',u,.852,z,1,1,1,0xa6a8a6,'chrome',0,PI/2)
  for(let j of [-1,1])for(const h of [.451,.655])
   part('dinePanel',wallX+d+.018,h,z+j*(w*.5-.025),.004,.17,.005,0xb7a089,'brass')
 }
 const tap=wallX+(small?.047:.052)
 cyl(tap,.824,z,.051,.017,0xdec288,f)
 part('baTap',tap,.828,z,small?.859:1,1.05,1,0xdec288,f)
 cyl(tap+(small?.158:.184),1.009,z,.027,.024,0xdec288,f)
 if(renderer.isWebGLRenderer){
  cyl(tap+(small?.158:.184),.997,z,.022,.003,0x837565,'chrome')
  cyl(tap+(small?.158:.184),.9955,z,.017,.002,0x4a4843)
 }
 cyl(tap,.96,z+.024,.038,.051,0xdec288,f,.038,PI/2)
 cyl(tap,.96,z+.05,.028,.002,0x887560,'brass',.028,PI/2)
 cyl(tap,.96,z+.052,.023,.003,0xf3dfb4,'brass',.023,PI/2)
 cyl(tap,1.002,z+.044,.011,.096,0xdec288,f)
 if(small==='compact'){
  box(wallX+.062,1.207,z+.172,.119,.012,.148,tone,'wood')
  baFlask(wallX+.057,1.214,z+.172,.148,true)
 }else if(small){
  baFlask(wallX+.103,.818,z-.249,.147,true)
  baSoap(wallX+.196,.818,z+.253)
 }else{
 baSoap(wallX+.281,.818,z+.35)
 baFlask(x,.818,z-.355,.178,true)
 baFlask(x+.064,.818,z-.322,.129)
 }
 loop(.029,1.622,w*.93,0xffe1a5,'light')
 loop(.035,1.622,w*.899,0xdec288,f)
 loop(.039,1.622,w*.87,white,'baMirror')
 const [mx,mz]=mapped(wallX+.039,z);vanityDisks.push({x:mx,z:mz,nx:cosQ[turn],nz:sinQ[turn],radius:w*.435})
 glow(wallX+.018,1.62,z,w*1.97,w*1.97,PI/2,0,0xfacd8b)
 hit(x,z,d+.031,w)
 }
 // Individual waxy leaves and branches can be seen from above and from the side.
 function interiorPlant(x,z,h,base=0){
  if(!geo.ghLeaf){
   const leaf=geo.ghLeaf=new T.PlaneGeometry(1,1,6,8)
   const p=leaf.attributes.position,uv=leaf.attributes.uv
   for(let i=0;i<p.count;i++){
    const t=uv.getY(i),u=2*uv.getX(i)-1
    const width=Math.pow(max(.0001,sin(t*PI)),.68)*(.71+.49*t)
    p.setXYZ(i,t,.322*sin(t*2.85)-.15*t*t+.062*abs(u)*width+.028*u*sin(6*t)+.022*sin(11*t+u)*u*u,u*.288*width)
   }
   leaf.computeVertexNormals()
   const map=canvas(128,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0)
    for(const [f,v] of [[0,'#9c9f65'],[.32,'#789858'],[.48,'#5a6a3b'],[.5,'#d6bc71'],[.52,'#809050'],[.82,'#98ae67'],[1,'#b8bf80']])g.addColorStop(f,v)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let y=1;y<h+32;y+=7)for(let s of [-1,1]){
     c.beginPath();c.moveTo(64,y)
     c.quadraticCurveTo(64+33*s,y-3,64+66*s,y-24)
     c.lineWidth=.83;c.strokeStyle='#e7df996b';c.stroke()
    }
    const shadow=c.createLinearGradient(0,0,0,h)
    shadow.addColorStop(0,'#ced46712');shadow.addColorStop(1,'#072918ba')
    c.fillStyle=shadow;c.fillRect(0,0,w,h)
   })
   mats.ghLeaf=renderer.isWebGLRenderer?new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.43,bumpMap:map,bumpScale:.0014}):new T.MeshLambertMaterial({map,side:T.DoubleSide})
   geo.ghTwig=new T.CylinderGeometry(.34,.5,1,6)
  }
  const d=h*.277,b=h*.33,y=base+b,q=x*7.23+z*.222
  const pot=q>0?0xe6dac6:0xddd8cf
  box(x,base+.025,z,d*.82,.05,d*.82,0x544739)
  box(x,base+.048,z,d*.95,.019,d*.95,0xc4a869,'brass')
  box(x,base+b*.45+.028,z,d,b*.90-.055,d,pot,'stone')
  box(x,y-.1*b,z,d*.93,.008,d*.93,soil)
  for(let j of [-1,1]){
   box(x+j*(d*.5-.011),y-.051*b,z,.022,b*.107,d,pot,'stone')
   box(x,y-.051*b,z+j*(d*.5-.011),d-.044,b*.107,.022,pot,'stone')
  }
  const twig=(a,b,c,A,B,C,w)=>{
   const dx=A-a,dy=B-b,dz=C-c
   part('ghTwig',(a+A)/2,(b+B)/2,(c+C)/2,w,hypot(dx,dy,dz),w,0x624d2d,'plain',Math.atan2(-dz*localZ,dx),0,-Math.atan2(hypot(dx,dz),dy))
  }
  const limbs=mobile||!renderer.isWebGLRenderer?5:8
  const count=mobile||!renderer.isWebGLRenderer?7:12
  for(let k=0;k<limbs;k++){
   const angle=k*2.4+q,r=h*(k===0?.025:.10+.021*cos(q+3*k)),rise=h*(k===0?.579:.459+.11*cos(q+1.44*k))
   const u=x+r*cos(angle),v=z+r*sin(angle)
   const X=x+.028*h*cos(angle),Z=z+.028*h*sin(angle)
   twig(X,y-.1*b,Z,u,y+rise,v,.014*h)
   for(let j=0;j<count;j++){
    const f=.26+.74*j/(count-1),a=angle+2.39*j,F=X+(u-X)*f,G=Z+(v-Z)*f,Y=y+rise*f
    const len=h*(.173+.037*sin(j*3.74+k*1.5+q))*(.97-.28*f*f*f)
    const tipX=F+.18*len*cos(a),tipZ=G+.18*len*sin(a),tipY=Y+.092*len
    twig(F,Y,G,tipX,tipY,tipZ,.003*h)
    part('ghLeaf',tipX,tipY,tipZ,len,len,len,[0x90ad72,0x98bdae,0x668675,0xa8bd9d,0xbdc4a4][(j+2*k)%5],'ghLeaf',-a*localZ,.36*sin(a*3+k),-.57+.84*f+.35*sin(j*.79+q)+.19*sin(a*7))
   }
  }
  for(let i=0;i<19;i++){
   const a=i*2.4,r=d*(.075+.017*i)
   ball(x+r*cos(a),y-.085*b,z+r*sin(a),d*.124,d*.062,d*.099,i%2?0x5e5146:0x504234,a)
  }
  shadow(x,z,d*1.91,d*1.88,base+.009)
  shadow(x,z,d*1.19,d*1.17,base+.008)
 }
 // The compact pairs of chairs, conical tables and panelled walls follow
 // the manufacturer's waiting-area images. Upholstery has its own narrow welt.
 function arrivalDetails(ground){
  fabrics();diningShapes();salonFabric()
  if(!geo.ghChairBack){
   const outline=[]
   for(let i=0;i<7;i++)outline.push([.29-.49*i/6,-.326,0,-1])
   for(let i=1;i<=6;i++){
    let f=PI*(.5+i/12)
    outline.push([-.20+.139*cos(f),-.187-.139*sin(f),cos(f),-sin(f)])
   }
   for(let i=1;i<=6;i++)outline.push([-.339,-.187+.374*i/6,-1,0])
   for(let i=1;i<=6;i++){
    let f=PI*(1+i/12)
    outline.push([-.2+.139*cos(f),.187-.139*sin(f),cos(f),-sin(f)])
   }
   for(let i=1;i<=6;i++)outline.push([-.20+.49*i/6,.326,0,1])
   const profile=[[-.014,.0],[.039,.0],[.052,.053],[.057,.36],[.056,.82],[.049,.94],[.034,.984],[.005,1],[-.025,.987],[-.05,.948],[-.061,.883],[-.062,.52],[-.056,.09],[-.049,.015],[-.014,.0]]
   const g=geo.ghChairBack=new T.PlaneGeometry(1,1,outline.length-1,profile.length-1)
   const p=g.attributes.position,t=g.attributes.uv
   for(let i=0;i<p.count;i++){
    const j=i%outline.length,[x,z,nx,nz]=outline[j],[r,v]=profile[Math.floor(i/outline.length)]
    let a=x*.99-.041*v*v*max(.04,-x*2.7),b=z*(1+.022*v)
    const h=.454+.232/(1+Math.exp(12*(x+.122)))
    p.setXYZ(i,a+nx*r,.183+h*v,b+nz*r)
    t.setXY(i,j*.047,v*.5)
   }
   g.computeVertexNormals()
   geo.ghChairHem=new T.TubeGeometry(new T.CatmullRomCurve3(outline.map(([x,z,nx,nz])=>new T.Vector3(x*.99-.036*max(.04,-x*2.7)+nx*.049,.184+.94*(.454+.232/(1+Math.exp(12*(x+.122)))),1.021*z+nz*.049))),54,.0026,5)
   geo.ghChairFoot=new T.CylinderGeometry(.54,.29,1,10)
   geo.ghPlinth=new T.LatheGeometry([[0,0],[.48,0],[.5,.013],[.48,.046],[.166,.879],[.174,.939],[.247,.978],[.271,1],[0,1]].map(([u,v])=>new T.Vector2(u,v)),25)
   // A stitched edge follows the exact cross-section, even at the corners.
   const seat=geo.ghPad=new T.PlaneGeometry(1,1,40,16)
   const mesh=seat.attributes.position,uv=seat.attributes.uv,edge=[]
   const signed=(v,n)=>Math.sign(v)*Math.pow(abs(v),n)
   for(let j=0;j<mesh.count;j++){
    const a=uv.getX(j)*2*PI,b=(uv.getY(j)-.5)*PI
    const u=.317*signed(cos(a),.338)*signed(cos(b),.54)
    const v=-.278*signed(sin(a),.338)*signed(cos(b),.54)
    const h=.097*signed(sin(b),.49)-.011*Math.exp(-65*(u*u+v*v))*max(sin(b),0)
    mesh.setXYZ(j,u,h,v);uv.setXY(j,.5+u,.5+v+.156*h)
    if(abs(b)<.00001&&j%41<40)edge.push(new T.Vector3(u,h,v))
   }
   seat.computeVertexNormals()
   geo.ghStitch=new T.TubeGeometry(new T.CatmullRomCurve3(edge,true),80,.0029,5,true)
   const linen=material('linen')
   mats.ghUpholstery=linen.clone()
   mats.ghUpholstery.side=T.DoubleSide
   if(mats.ghUpholstery.isMeshStandardMaterial)mats.ghUpholstery.roughness=.88
   // Satin black lift directory with actual apartment numbers for this stack.
   const dial=canvas(384,1024,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,h)
    g.addColorStop(0,'#282923');g.addColorStop(.55,'#45423e');g.addColorStop(1,'#262523')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.textAlign='center';c.fillStyle='#f8cc88';c.font='bold 32px Arial';c.fillText('ASSALOM',w/2,66)
    c.font='27px Arial';c.fillText('BOG’LAR',w/2,102)
    c.font='21px Arial';c.fillStyle='#decdaf';c.fillText('ЭТАЖ',79,169);c.fillText('КВАРТИРЫ',256,169)
    for(let k=16;k>0;k--){
     const y=222+(16-k)*50
     c.fillStyle='#cdac79';c.fillRect(36,y-38,312,1)
     c.font='bold 28px Arial';c.fillStyle='#ffddac';c.fillText(k,79,y)
     c.font='27px Arial';c.fillStyle='#f5f2e9';c.fillText(k===1?'ВЫХОД':(8*(k-2)+1)+' – '+8*(k-1),256,y)
    }
   })
   mats.ghDirectory=new T.MeshBasicMaterial({map:dial})
  }
  function club(x,z,a,shade,accent){
   const at=(u,v)=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)]
   for(let j of [-1,1])for(let k of [-1,1]){
    const [u,v]=at(j*.29,k*.287),[A,B]=at(j*.298,k*.297)
    part('ghChairFoot',u,.116,v,.037,.218,.037,0x49392d,'plain',a,-.084*k,.081*j)
    cyl(A,.01,B,.026,.02,0xb39861,'brass')
    shadow(A,B,.097,.097,.006)
   }
   part('soft',x,.228,z,.739,.127,.734,shade,'linen',a)
   part('ghChairBack',x,0,z,1,1,1,shade,'ghUpholstery',a)
   part('ghChairHem',x,0,z,1,1,1,0xa4a48a,'linen',a)
   const [u,v]=at(.053,0)
   part('ghPad',u,.365,v,1,1,1,shade,'ghUpholstery',a)
   part('ghStitch',u,.365,v,1,1,1,0x969c82,'linen',a)
   for(let k of [-1,1]){
    const [m,n]=at(.29,k*.33)
    part('roundedPad',m,.416,n,.123,.474,.108,shade,'linen',a)
   }
   const [U,V]=at(-.103,.016)
   part('down',U,.642,V,.437,.426,.198,accent,'linen',a+PI/2+.072,-.28,-.016+sin(z)*.155)
   hit(x,z,.84,.86);shadow(x,z,1.34,1.31,.012);shadow(x,z,.969,.93,.011)
  }
  function stand(x,z){
   part('ghPlinth',x,0,z,.273,.526,.273,0x544a3d,'ghChampagne')
   cyl(x,.022,z,.266,.01,0xb99d6a,'brass')
   cyl(x,.522,z,.411,.013,0xbdb295,'brass')
   part('dineEdge',x,.54,z,.428,.026,.428,0xfcf5eb,'marble')
   salonBooks(x,.553,z,2)
   shadow(x,z,.66,.66,.01);hit(x,z,.42,.42)
  }
  if(ground){
   club(2.257,5.267,PI+.173,0x909877,0xe6ddcb)
   club(2.265,6.648,PI-.204,0x868d70,0xeae1d2)
   stand(2.167,5.96)
  }else{
   // The residential landings end in a recessed lounge rather than a blank panel.
   for(let u of [-2.018,-.675,.675,2.018]){
    for(let j of [-1,1]){
     box(u+.616*j,1.539,9.219,.035,2.42,.034,0xd7c9b8)
     box(u,1.539+j*1.211,9.219,1.266,.033,.034,0xd7c9b8)
    }
   }
   for(let u of [-1.36,1.36]){
    cyl(u,3.001,8.629,.102,.048,0x9d8d79);cyl(u,2.975,8.629,.084,.011,0xffebd1,'light')
    part('plane',u,2.392,9.189,1.78,1.063,1,0xf5bc8a,'ghWash',PI)
   }
   box(0,1.949,9.187,1.281,.211,.095,0x9a835b,'brass')
   sign('GOLDEN HOUSE',0,1.949,9.136,1.268,.192,PI)
   club(-.699,8.568,PI/2-.138,0x8e966c,0xe6dec9)
   club(.699,8.563,PI/2+.165,0x8b9270,0xece3cb)
   stand(.01,8.439)
  }
  // Directory sits on the elevator return, out of the door travel.
  box(.837,1.609,2.37,.056,.994,.389,0xc2a074,'brass')
  part('plane',.806,1.609,2.37,.367,.972,1,0xf6efe4,'ghDirectory',-PI/2)
  for(let y of [.135,.811,1.604,2.397,2.929]){
   box(.858,y,2.51,.007,.003,2.428,0xa09286)
   box(1.895,y,3.724,2.065,.003,.007,0xa09286)
  }
  box(.84,.069,2.521,.046,.138,2.455,0x8c8273,'ghChampagne')
  box(1.889,.069,3.743,2.088,.138,.037,0x8c8273,'ghChampagne')
  for(let s of [-1,1]){
   box(1.91+s*.82,1.247,1.283,.015,2.49,.029,0xab9469,'brass')
   box(1.91+s*.334,.064,1.192,.65,.003,.013,0xe6d8bc)
   // A backlit strip and small inset stone panel finish the corridor walls.
   const end=ground?18.325:18.425
   box(s*(end-.026),1.533,0,.052,2.792,.844,white,'ghEmperador')
   for(let d of [-1,1]){
    box(s*(end-.048),1.534,.432*d,.026,2.782,.022,0xbba673,'brass')
    box(s*(end-.031),1.534,.455*d,.023,2.771,.015,0xffedcf,'light')
    // 5 mm proud of the stone: on its face the halo fought it for depth and flickered.
    glow(s*(end-.057),1.534,.478*d,.579,3.32,-s*PI/2,0,0xcd8752)
   }
   box(s*(end-.091),1.683,0,.113,.342,.086,0x8c7253,'brass')
   // The lamp hangs at eye height. Stop a step short of it, or the eye
   // comes closer than the camera can draw and the lamp is cut away.
   hit(s*(end-.09),0,.18,.9)
   for(let k of [-1,1]){
    box(s*(end-.097),1.683+k*.177,0,.09,.013,.065,0xfff4dd,'light')
    part('plane',s*(end-.063),1.683+k*.684,0,.79,1.035,1,0xffbe85,'ghWash',-s*PI/2,0,k<0?0:PI)
   }
  }
  // Flush return grille over the shaft and recessed security dome beside it.
  box(1.902,2.893,1.287,.709,.093,.022,0x726559)
  for(let j=-2;j<=2;j++)box(1.902,2.893+.016*j,1.272,.702,.008,.012,0xb8a793)
  cyl(-2.604,2.979,1.649,.169,.081,0xe2dfd7)
  cyl(-2.604,2.939,1.649,.161,.021,0x736452)
  ball(-2.604,2.935,1.649,.133,.121,.133,0x383532)
  ball(-2.586,2.903,1.701,.035,.034,.031,0x6f7776)
 }
 function hall(ground){
 function entranceFinishes(){
 if(mats.ghWalnut)return
 // The lobby and stair materials are shared by all 64 storeys.
 geo.ghSpindle=new T.CylinderGeometry(.5,.5,1,9)
 function finish(id,w,h,roughness,metalness,draw){
 let map=canvas(w,h,draw)
 let m=renderer.isWebGLRenderer?new T.MeshStandardMaterial({map,roughness,metalness}):new T.MeshLambertMaterial({map})
 mats[id]=m
 }
 finish('ghWalnut',384,768,.44,0,(c,w,h)=>{
 c.save();c.translate(w,0);c.rotate(PI/2)
 c.drawImage(assets.finishes,9,29,596,350,0,0,h,w)
 c.restore()
 let stain=c.createLinearGradient(0,0,w,0)
 for(let [f,v] of [[0,'#3e180c6f'],[.31,'#6629134d'],[.8,'#4e281452'],[1,'#30150866']])stain.addColorStop(f,v)
 c.fillStyle=stain;c.fillRect(0,0,w,h)
 })
 finish('ghChampagne',384,512,.49,.41,(c,w,h)=>{
 const g=c.createLinearGradient(0,h*.09,w,h*.035)
 for(let [f,v] of [[0,'#968673'],[.12,'#c3b59c'],[.35,'#e6dac8'],[.41,'#e3d6bf'],[.69,'#b2a490'],[.93,'#948771'],[1,'#afa38f']])g.addColorStop(f,v)
 c.fillStyle=g;c.fillRect(0,0,w,h)
 // Broad satin brushing remains stable even when the door occupies a few pixels.
 for(let y=0;y<h;y+=4){
  const a=.018+.009*cos(.041*y)
  c.fillStyle='rgba(95,75,50,'+a+')';c.fillRect(0,y,w,2)
 }
 })
 finish('ghEmperador',394,896,.42,.09,(c,w,h)=>{
 c.drawImage(assets.finishes,717,10,278,591,0,0,w,h)
 c.fillStyle='#3b36324e';c.fillRect(0,0,w,h)
 })
 // Cut limestone and marble triangles echo the photographed lobby inlay.
 finish('ghMarquetry',1024,2048,.42,0,(c,w,h)=>{
 c.scale(2,2)
  for(let j=0;j<8;j++)for(let i=0;i<4;i++){
  c.save();c.translate(i*128+64,j*128+64)
  c.rotate((j%2?1:3)*PI/2)
  c.drawImage(assets.finishes,4+i*50,634+j*32,302,300,-64,-64,128,128)
  c.fillStyle='#f9f4ee42';c.fillRect(-64,-64,128,128)
  c.strokeStyle='#ab9e91';c.lineWidth=.8;c.strokeRect(-64,-64,128,128)
  c.beginPath();c.moveTo(-64,-64);c.lineTo(64,-64);c.lineTo(64,64);c.lineTo(21,21);c.lineTo(21,-21);c.lineTo(-21,-21);c.closePath()
  c.moveTo(-64,64);c.lineTo(21,64);c.lineTo(-64,-21);c.closePath();c.clip()
  c.drawImage(assets.finishes,642+i*72,7+j*37,301,300,-64,-64,128,128)
  c.restore()
 }
 })
 mats.ghMarquetry.userData.polish=true
 // Light projected by the recessed spots and narrow up/down wall fittings.
 const cone=canvas(128,128,(c,w,h)=>{
 for(let j=0;j<h;j++){
  let t=j/h,r=.08+.42*t
  let g=c.createLinearGradient(w*(.5-r),0,w*(.5+r),0)
  for(let [x,q] of [[0,0],[.19,.33],[.5,.85],[.81,.33],[1,0]])g.addColorStop(x,'rgba(255,209,139,'+q*(1-t)*(1-t)+')')
  c.fillStyle=g;c.fillRect(0,j,w,1)
 }
 })
 mats.ghWash=new T.MeshBasicMaterial({map:cone,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 mats.ghWash.userData.glow=true
 }
 entranceFinishes()
 // White marble perimeter, central stone inlay and brass edging.
 box(0,-.106,3.6775,37,.212,11.955,white,'marble')
 if(ground)box(0,.0019,5.18,2.926,.004,5.852,white,'ghMarquetry')
 for(let s of [-1,1]){
 box(s*1.5,.002,5.219,.044,.004,8.102,0xa08967,'inlay')
 box(s*1.56,.002,5.219,.012,.004,8.102,0x97846c,'inlay')
 box(0,.002,s*1.094,36.76,.004,.04,0xb0976a,'inlay')
 box(0,.002,s*1.158,36.76,.004,.016,0x897960,'inlay')
 for(let i=0;i<14;i++)box((3.2+i*1.09)*s,.002,0,.009,.003,2.144,0xccc5b9,'inlay')
 if(ground)box(0,.002,5.18+s*2.96,2.952,.004,.042,0x97846c,'inlay')
 box(0,2.988,s*1.019,36.6,.032,.082,0xd3c3ad)
 box(0,2.97,s*1.019,36.6,.008,.029,0xffedce,'light')
 box(s*2.42,2.989,5.17,.112,.045,8.19,0xe1d6c4)
 box(s*2.42,2.966,5.17,.039,.008,8.19,0xffebc9,'light')
 }
 // Seat the shared ceiling 2 mm above the true-size ceiling at the recess.
 box(0,3.042,3.6775,37,.04,11.955,ivory)
 for(let side of [-1,1])box(side*10.43,3.042,-5.99,16.15,.04,7.4,ivory)
 for(let s of [-1,1])box(s*10.43,-.106,-5.99,16.15,.212,7.4,white,ground?'stone':'oak')
 // Carry the stair enclosure out to the corridor and into the adjoining
 // partitions at x = ±3. Keep the inside faces at ±2.28 for the stair trim.
 const front=ground?-1.28:-1.27,back=-9.52,face=(front+back)/2
 box(0,H/2,-9.32,4.6,H,.13,0xe8ded0,'plaster')
 for(let s of [-1,1]){
 const x=s*2.64
 box(x,H/2,face,.72,H,front-back,ground?wall:0xede5d8,'plaster')
 hit(x,face,.72,front-back)
 // Return the corridor mouldings around the jamb, stopping at the first step.
 for(const [y,h,d,c] of [[.068,.135,.018,0xb8ab99],[.139,.009,.02,0x928371],[2.975,.086,.025,ivory],[2.935,.019,.0375,0xe6d8c4]]){
   box(x,y,front,.72+2*d,h,2*d,c)
   box(s*2.28,y,(front-2.3)/2,2*d,h,front+2.3,c)
 }
 // The end wall in three lengths: the corridor's own stays where it is, the
 // other two belong to the flats on either side and move with them when a
 // flat is drawn at true size. One length would shear across the corridor
 // and cover the stone panel and its lamp.
 if(ground)partition(s*18.38,0,.11,19.13)
 else{
  // Skirting and cornice project 38 mm past each length: keep the corridor's
  // inside the entrance walls, short of 1.345 where a flat's hold begins
  // (BACK in truesize.js).
  const X=s*18.48,half=1.3,far=9.565
  partition(X,0,.11,2*half)
  for(const t of [-1,1])partition(X,t*(far+half+.001)/2,.11,far-half-.001)
 }
 }
 hit(0,-9.54,37,.27);hit(0,9.54,37,.27)
 function spot(x,z){
  cyl(x,3.009,z,.107,.03,0xc7bcae)
  cyl(x,2.993,z,.092,.008,0x6b6052)
  cyl(x,2.988,z,.069,.005,0xfff2dc,'light')
  glow(x,2.976,z,.48,.48,0,PI/2,0x916c46)
 }
 for(let i=-16;i<=16;i+=2){
 spot(i-.104,0);spot(i+.104,0)
 if(abs(i)>3)for(let j of [-1,1])part('plane',i,2.41,1.239*j,1.26,1.04,1,0xd09d68,'ghWash',j>0?PI:0)
 }
 for(let s of [-1,1]){
 localZ=s
 for(let x of [-3,3])partition(x,5.32,.15,8.05)
 localZ=1
 }
 // Recessed metal car doors behind a polished stone architrave, split sill
 // and satin bronze hall call plate with two illuminated button surrounds.
 box(1.8925,1.51,2.51,2.065,3.02,2.43,white,'ghEmperador');art(1.94,3.76,1.38);hit(1.8925,2.51,2.065,2.43)
 box(1.91,1.2,1.263,1.51,2.4,.074,0x3a342c)
 for(let j of [-1,1]){
 box(1.91+j*.359,1.204,1.233,.706,2.382,.049,white,'ghChampagne')
 box(1.91+j*.748,1.195,1.223,.083,2.390,.107,0x968373,'ghChampagne')
 box(1.91+j*.711,1.195,1.167,.013,2.390,.014,0xe2d2ba)
 box(1.91+j*.356,.073,1.201,.707,.092,.01,0xbdb3a9,'ghChampagne')
 }
 box(1.91,2.427,1.22,1.58,.074,.114,0xa39780,'ghChampagne')
 box(1.91,2.389,1.199,1.39,.009,.026,0xffe9c2,'light')
 box(1.91,.01,1.154,1.59,.02,.125,0x9f9484)
 for(let j of [1.126,1.165,1.201])box(1.91,.022,j,1.42,.003,.012,metal)
 box(1.91,2.61,1.257,.555,.217,.055,0xc99655,'ghChampagne')
 box(1.91,2.61,1.226,.535,.202,.01,0x292824)
 for(let s of [-1,1])box(2.094+s*.021,2.615,1.214,.058,.011,.01,0xf8d997,'light',0,0,-s*.72)
 box(.986,1.326,1.242,.136,.401,.107,white,'ghChampagne')
 for(let s of [-1,1]){
 cyl(.986,1.328+s*.071,1.181,.073,.022,0x635949,'plain',.073,PI/2)
 cyl(.986,1.328+s*.071,1.168,.065,.007,0xffdd9f,'light',.065,PI/2)
 cyl(.986,1.328+s*.071,1.163,.052,.008,0xc7b792,'brass',.052,PI/2)
 for(let t of [-1,1])box(.986+t*.008,1.328+s*.071,1.157,.021,.005,.004,0x4b4037,'plain',0,0,-s*t*.8)
 }
 for(let z of [2,4.65,6.25,7.95])for(let s of [-1,1])if(z>2||s<0){spot(s*1.521,z);spot(s*1.699,z)}
 for(let s of [-1,1]){
 for(let z of [4.1,8.53]){
 hit(s*2.813,z,.269,.707)
 box(s*2.813,1.48,z,.246,2.96,.66,white,'ghEmperador')
 box(s*2.813,.067,z,.268,.134,.707,0x89786b,'ghChampagne')
 box(s*2.813,2.927,z,.277,.065,.71,0xcdbba4)
 glow(s*2.66,1.5,z,.98,5,-s*PI/2,0,0xa76c36)
 glow(s*2.66,.017,z,1.58,1.75,0,-PI/2)
 for(let j of [-1,1]){
 box(s*2.718,1.515,z+j*.343,.025,2.785,.023,0xffebc5,'light')
 box(s*2.692,1.516,z+j*.331,.019,2.787,.013,0xb99666,'brass')
 glow(s*2.911,1.514,z+j*.38,.77,4.4,-s*PI/2,0,0xc29455)
 }
 }
 interiorPlant(2.27*s,7.93,s<0?1.84:1.68);hit(2.27*s,7.93,.52,.52)
 }
 // Plaster field mouldings and bronze up/down sconces.
 for(let s of [-1,1]){
 for(let j=0;j<2;j++){
 let z=5.451+1.72*j
 for(let t of [-1,1])box(s*2.902,1.518,z+t*.765,.033,2.46,.032,0xdacbb8)
 for(let y of [.289,2.748])box(s*2.902,y,z,.033,.037,1.56,0xdacbb8)
 }
 for(let z of [5.45,7.15]){
 box(s*2.878,1.695,z,.106,.146,.085,0x866a47)
 // At eye height too: keep the eye a step away from each sconce.
 hit(s*2.845,z,.16,.22)
 cyl(s*2.808,1.695,z,.083,.36,0x8f826c,'ghChampagne')
 for(let n=0;n<12;n++)cyl(s*2.808+.041*cos(n*PI/6),1.695,z+.041*sin(n*PI/6),.005,.34,0x956f4c,'brass')
 for(let j of [-1,1]){
 cyl(s*2.808,1.695+j*.174,z,.094,.022,0xc2a27d,'brass')
 cyl(s*2.808,1.695+j*.188,z,.086,.01,0xffe9b8,'light')
 part('plane',s*2.884,1.695+j*.695,z,1.45,1.075,1,0xe1954f,'ghWash',-s*PI/2,0,j<0?0:PI)
 }
 glow(s*2.887,1.697,z,.69,1.33,-s*PI/2,0,0xffdb97)
 }
 }
 arrivalDetails(ground)
 couch(-2.29,5.87,1,0x647059)
 interiorPlant(-2.34,2.4,1.85);hit(-2.34,2.4,.52,.52)
 if(!ground)partition(0,9.32,6,.18)
 else{
 for(let s of [-1,1]){partition(s*2.17,9.35,1.71,.19,0x21534b);box(s*1.31,1.44,9.41,.1,2.88,.34,gold)}
 colliders=colliders.filter(q=>!(q[1]===9.54&&q[2]>18))
 for(let s of [-1,1])hit(s*9.9,9.54,17.24,.35)
 }
 }
 // Solid-section enamel bath with planar side panels, radiused rim, sloped
 // backrest and a recessed bowl. Width scales along the wall, never vertically.
 function spaAssets(){
 bathAssets()
 if(geo.spaTub)return
 function makeSection(rows,long=1,n=6){
  const xyz=[],uv=[],tri=[],per=4*(n+1)
  for(let row=0;row<rows.length;row++){
   const [y,hx,lo,hi,r,t]=rows[row]
   for(let i=0;i<4;i++)for(let j=0;j<=n;j++){
    const a=(i+j/n)*PI/2,k=xyz.length/3,l=row*per+(k+1)%per
    xyz.push((i===0||i===3?hx-r:r-hx)+r*cos(a),y,((i<2?hi-r:lo+r)+r*sin(a))/long)
    uv.push((k%per)/per,t)
    if(row)tri.push(k-per,k,l-per,l-per,k,l)
   }
  }
  const off=(rows.length-1)*per
  for(let j=1;j<per-1;j++)tri.push(off,off+j+1,off+j)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(tri);g.computeVertexNormals()
  return g
 }
 geo.spaTub=makeSection([
 [.042,.338,-.81,.81,.034,.03],[.115,.338,-.81,.81,.034,.1],
 [.119,.341,-.815,.815,.034,.15],[.122,.356,-.832,.832,.03,.18],
 [.128,.36,-.836,.836,.029,.25],[.136,.36,-.836,.836,.029,.29],
 [.572,.36,-.836,.836,.029,.65],[.579,.36,-.836,.836,.029,.65],
 [.582,.357,-.832,.832,.029,.21],[.586,.357,-.832,.832,.029,.18],
 [.587,.362,-.843,.843,.028,.58],[.591,.365,-.85,.85,.028,.79],
 [.61,.365,-.85,.85,.028,.82],[.615,.363,-.848,.848,.028,.88],
 [.618,.356,-.841,.841,.028,.94],[.618,.302,-.775,.775,.137,.93],
 [.616,.292,-.765,.765,.149,.92],[.611,.287,-.76,.76,.153,.89],
 [.599,.281,-.754,.751,.158,.84],[.56,.276,-.748,.724,.16,.79],
 [.359,.25,-.724,.588,.172,.58],[.277,.237,-.702,.53,.176,.49],
 [.228,.221,-.683,.488,.171,.45],[.201,.205,-.663,.462,.167,.42],
 [.182,.183,-.642,.434,.152,.38],[.174,.16,-.614,.412,.141,.37],
 [.172,.144,-.597,.4,.13,.4],[.172,.115,-.549,.371,.11,.48]
 ],1.7)
 const enamel=canvas(16,128,(c,w,h)=>{
  const g=c.createLinearGradient(0,h,0,0)
  for(let [t,col] of [[0,'#595958'],[.18,'#999792'],[.28,'#d1cfc6'],[.46,'#e1e8e8'],[.67,'#f1f4f3'],[.91,'#fffefd'],[1,'#f6f8f4']])g.addColorStop(t,col)
  c.fillStyle=g;c.fillRect(0,0,w,h)
 })
 mats.spaEnamel=renderer.isWebGLRenderer?new T.MeshStandardMaterial({map:enamel,roughness:.2,metalness:.03}):new T.MeshLambertMaterial({map:enamel})
 geo.washShell=makeSection([[.073,.26,-.295,.295,.017,0],[.078,.264,-.299,.299,.018,.01],[.083,.264,-.299,.299,.018,.02],[.855,.264,-.299,.299,.018,.95],[.862,.259,-.295,.295,.018,1]],1,4)
 const line=(p,r,n)=>new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>new T.Vector3(...q))),n,r,7,false)
 geo.spaHose=line([[0,0,0],[.008,-.208,.03],[.052,-.346,.103],[.105,-.39,.224],[.136,-.238,.288],[.114,.086,.29],[.075,.381,.281]],.006,29)
 geo.spaSpout=line([[0,0,0],[.125,0,0],[.164,-.011,0],[.174,-.048,0]],.013,14)
 const dots=canvas(192,192,(c,w,h)=>{
  c.fillStyle='#928571';c.fillRect(0,0,w,h)
  for(let r=0;r<9;r++)for(let j=0;j<=6*r;j++){
   const a=j*2*PI/(6*r+1)+r*.45,x=96+10.7*r*cos(a),y=96+10.7*r*sin(a)
   c.fillStyle='#dac7a6';c.beginPath();c.arc(x,y,2.3,0,2*PI);c.fill()
   c.fillStyle='#564f47';c.beginPath();c.arc(x,y,1.35,0,2*PI);c.fill()
  }
 })
 mats.spaSpray=new T.MeshLambertMaterial({map:dots})
 const glass=canvas(384,384,(c,w,h)=>{
  let g=c.createRadialGradient(228,112,2,192,192,210)
  for(let [s,col] of [[0,'#4c5357'],[.53,'#25282a'],[.75,'#3a4549'],[.94,'#0c161a'],[1,'#707777']])g.addColorStop(s,col)
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.fillStyle='#eae5d424';c.beginPath();c.moveTo(19,216);c.quadraticCurveTo(61,19,251,31);c.lineTo(210,126);c.quadraticCurveTo(147,117,19,216);c.fill()
  c.strokeStyle='#e1ddc63a';c.lineWidth=6;c.beginPath();c.arc(180,177,151,.53,1.65);c.stroke()
 })
 mats.spaLens=renderer.isWebGLRenderer?new T.MeshStandardMaterial({map:glass,roughness:.15,metalness:.3}):new T.MeshLambertMaterial({map:glass})
 }
 function spaBath(width){
 spaAssets()
 const front=.365,z=.34-width*.5,t=width*.5-.365,goldTone=0xddbf87
 const brassTube=(x,y,u,w,h)=>{
   const extension=x-h*.5<.002?.045:0
   cyl(x-extension*.5,y,u,w,h+extension,goldTone,'brass',w,0,PI/2)
 }
 part('spaTub',front,0,0,1,1,width,white,'spaEnamel')
 shadow(front,0,.98,width+.26,.043)
 hit(front,0,.73,width)
 // Pop-up drain, overflow, thermostatic mixer and movable shower.
 cyl(.37,.177,z,.071,.009,0x645d53)
 cyl(.37,.182,z,.063,.007,goldTone,'brass')
 brassTube(.087,.527,z,.064,.017)
 for(let j of [-1,1]){
  brassTube(.012,.906,z+j*.082,.067,.022)
  brassTube(.051,.906,z+j*.082,.03,.068)
  cyl(.097,.906,z+j*.127,.054,.063,goldTone,'brass',.054,PI/2)
  box(.124,.906,z+j*.127,.005,.003,.025,0x725e3d)
 }
 cyl(.097,.906,z,.048,.184,goldTone,'brass',.048,PI/2)
 part('spaSpout',.098,.906,z,1,1,1,goldTone,'brass')
 cyl(.271,.857,z,.021,.005,0x514236)
 part('spaHose',.092,.884,z+.065,1,1,1,0xaca79d,'chrome')
 for(let y of [1.154,1.98])brassTube(.041,y,z+.346,.046,.082)
 cyl(.078,1.567,z+.346,.021,.844,goldTone,'brass')
 brassTube(.128,1.347,z+.346,.036,.118)
 cyl(.167,1.377,z+.346,.033,.226,goldTone,'brass')
 brassTube(.17,1.543,z+.346,.114,.037)
 part('baRound',.192,1.543,z+.346,.102,.102,1,white,'spaSpray',PI/2)
 brassTube(.188,1.543,z+.346,.109,.006)
 cyl(.167,1.272,z+.346,.023,.047,goldTone,'brass')
 brassTube(.011,2.286,z,.075,.022)
 part('baHead',.011,2.286,z,.765,1,1,goldTone,'brass')
 cyl(.365,2.18,z,.043,.074,goldTone,'brass')
 cyl(.365,2.151,z,.291,.022,goldTone,'brass')
 part('baRound',.365,2.138,z,.274,.274,1,white,'spaSpray',0,PI/2)
 // Frameless enclosure with top stay and a slim sealed bottom edge.
 const span=min(.672,width*.46),screen=(span-width)*.5+.032
 part('plane',.693,1.392,screen,span,1.546,1,0xd9eeec,'baScreen',PI/2)
 if(!renderer.isWebGLRenderer)part('plane',.693,1.392,screen,span,1.546,1,0xd9eeec,'baScreen',-PI/2)
 for(let y of [.625,2.162])box(.693,y,screen,.012,.009,span,0x97afae)
 for(let j of [-1,1])box(.693,1.393,screen+j*.5*span,.011,1.544,.008,0x819995)
 brassTube(.347,2.138,z,.017,.69);brassTube(.013,2.138,z,.052,.026)
 for(let j of [-1,1])box(.693,.642,screen+j*.274*span,.033,.047,.069,goldTone,'brass')
 // Teak bridge, cotton hems, small amber pump bottles.
 for(let j of [-1,1])box(.363+j*.291,.627,t,.024,.019,.235,0x816146,'wood')
 for(let j=-2;j<=2;j++)box(.365,.646,t+j*.049,.701,.022,.043,0xbb8a5d,'wood')
 for(let j=0;j<2;j++){
  const x=.476-.008*j,y=.69+j*.066,c=j?0xedeae1:0x9ca49b
  part('soft',x,y,t,.303,.066,.211,c,'linen')
  for(let dz of [-.085,.085])box(x,y+.033,t+dz,.268,.003,.006,j?0xcbb58f:0xe8decc,'linen')
 }
 baFlask(.206,.658,t-.048,.187,true);baFlask(.165,.658,t+.043,.138)
 // Wet-room accessories are attached to the tiled tub wall.
 const shelf=t+.025
 box(.099,1.209,shelf,.163,.017,.387,0xa6b6b4,'baScreen')
 for(let j of [-1,1]){
  box(.068,1.192,shelf+j*.157,.131,.022,.02,0xc1ab78,'brass')
  box(-.004,1.206,shelf+j*.157,.09,.088,.031,0xbc9e6a,'brass')
 }
 baFlask(.093,1.218,shelf-.082,.219,true)
 baFlask(.119,1.218,shelf+.029,.139)
 baFlask(.104,1.218,shelf+.112,.144)
 }
 function washer(){
 spaAssets()
 const pearl=0xf2f2ed,panel=0x252628
 const disc=(x,y,z,r,len,c,m='plain')=>cyl(x,y,z,r,len,c,m,r,0,PI/2)
 part('washShell',.267,0,0,1,1,1,pearl,'porcelain')
 hit(.29,0,.58,.60)
 shadow(.291,0,.86,.81,.043)
 box(.266,.06,0,.489,.035,.56,0x544f49)
 part('soft',.268,.87,0,.536,.028,.598,white,'porcelain')
 box(.532,.764,0,.004,.004,.593,0x737775)
 box(.533,.159,0,.004,.004,.589,0x989991)
 box(.533,.812,.198,.006,.083,.164,0xb1b1ab)
 box(.537,.809,.198,.006,.077,.159,white,'porcelain')
 box(.54,.842,.198,.007,.01,.127,0x8d8e8d)
 disc(.543,.812,.044,.068,.025,0xc6c0b6,'chrome')
 disc(.558,.812,.044,.057,.012,pearl,'porcelain')
 box(.566,.833,.044,.004,.014,.002,0x4c504f)
 box(.537,.812,-.14,.01,.077,.246,panel)
 for(let j=0;j<4;j++)disc(.543,.81,-.247+.022*j,.011,.003,j===2?0xb2e3ee:0xc4c8be,'light')
 for(let j=0;j<3;j++)box(.544,.82,-.066,.003,.003,.052-.012*j,0x9ebfc8,'light',0,0,.02*j)
 disc(.531,.459,0,.45,.009,0xc4c4c0)
 disc(.54,.459,0,.44,.017,0xaeada6,'chrome')
 disc(.552,.459,0,.414,.021,panel)
 part('ring',.559,.459,0,.377,.377,.39,0x706d67,'chrome',PI/2)
 disc(.558,.459,0,.351,.019,0x272d31)
 part('baRound',.569,.459,0,.328,.328,1,white,'spaLens',PI/2)
 disc(.531,.111,-.221,.078,.007,0xa5a7a4)
 disc(.537,.111,-.221,.071,.006,pearl,'porcelain')
 }

 // The other side of the HDR alpha range tags only lamp lenses and lit
 // windows. RGB and depth remain those of the resolved beauty render.
 function markEmitter(m){
  if(!renderer.isWebGLRenderer)return
  const compile=m.onBeforeCompile
  const key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-camera-emitter'
  m.onBeforeCompile=function(program,context){
   compile.call(this,program,context)
   program.fragmentShader=program.fragmentShader.replace('#include <dithering_fragment>',
    '#include <dithering_fragment>\ngl_FragColor.a=2.;')
  }
 }
 // Canvas finishes shared by the deferred bedroom geometry.
 function suiteFabrics(){
  if(mats.suiteOak)return
  // The shade transmits most light around the centre of the bulb. Binding and
  // linen fibres attenuate the top and bottom without brightening the wall.
  const diffuser=canvas(256,192,(c,w,h)=>{
   const ramp=c.createLinearGradient(0,0,0,h)
   for(const [y,col] of [[0,'#bca794'],[.05,'#dfc9b8'],[.54,'#fff9ed'],[.89,'#ffe9ce'],[1,'#cfac8c']])ramp.addColorStop(y,col)
   c.fillStyle=ramp;c.fillRect(0,0,w,h)
   for(let i=0;i<w;i+=2){c.fillStyle='rgba(94,57,32,'+(.053+.028*cos(i*29.13))+')';c.fillRect(i,0,1,h)}
   for(let j=0;j<h;j+=3){c.fillStyle='rgba(138,98,68,.034)';c.fillRect(0,j,w,1)}
  })
  mats.lampLinen=new T.MeshBasicMaterial({map:diffuser})
  markEmitter(mats.lampLinen)
  // Open-grained vertical ash veneer. One-piece doors share the same grain.
  mats.suiteOak=new T.MeshLambertMaterial({map:canvas(256,512,(c,w,h)=>{
   c.fillStyle='#dfc29e';c.fillRect(0,0,w,h)
   for(let i=-12;i<w+12;i++){
    const phase=27*sin(i*4.118)+16*cos(i*5.11)
    c.strokeStyle=phase>0?'rgba(255,247,231,'+(.03+phase*.003)+')':'rgba(81,47,21,'+(.018-phase*.0024)+')'
    c.lineWidth=1.22;c.beginPath()
    for(let j=0;j<=h;j+=4){
     let x=i+2.8*sin(j*.016+i*.072)+4.5*cos(j*.012+i*.046)+.32*sin(phase+j*.23)
     if(j===0)c.moveTo(x,0);else c.lineTo(x,j)
    }
    c.stroke()
   }
  })})
  mats.suiteWool=new T.MeshLambertMaterial({map:canvas(384,384,(c,w,h)=>{
   c.fillStyle='#eae6de';c.fillRect(0,0,w,h)
   for(let i=-16;i<w+12;i+=4)for(let j=0;j<h;j+=6){
    const dir=(j/6)%2?1:-1
    c.fillStyle='#74635538';c.fillRect(i,j,2,5)
    c.fillStyle='#ffffffc2';c.fillRect(i+dir,j+1,1,4)
    c.fillStyle='#fffdfca5';c.fillRect(i+dir*2,j+2,1,3)
   }
  })})
 }
 function salonFabric(){
  if(geo.foldedKnit)return
  // A continuous knitted throw, folded on the seat and hanging over the front.
  const path=[[.36,.497],[.388,.512],[.435,.521],[.52,.516],[.66,.513],[.762,.506],[.826,.488],[.867,.461],[.884,.425],[.885,.375],[.871,.325],[.866,.264],[.867,.216],[.871,.165],[.868,.146]]
  const g=geo.foldedKnit=new T.PlaneGeometry(1,1,24,path.length-1),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   let u=(i%25)/24,v=Math.floor(i/25),[x,y]=path[v]
   const r=clamp((v-5)*.22,0,1),t=sin(34*u+v*.12)*.006+cos(21*u)*.008
   p.setXYZ(i,x+.044*r+.012+r*t*.68+.004*sin(9*u),y+.009+(1-r)*t*.65-.004*sin(11*u),.5-u+.021*sin(v*.51)+.01*cos(u*11))
  }
  g.computeVertexNormals()
  // Round piping at seat and backrest edges. Use a single reusable race track.
  const nodes=[]
  for(let i=0;i<4;i++){
   const sx=i===0||i===3?1:-1,sz=i<2?1:-1
   for(let j=0;j<=6;j++){
    const a=(i+j/6)*PI*.5
    nodes.push(new T.Vector3(.381*sx+.106*cos(a),0,.38*sz+.106*sin(a)))
   }
  }
  geo.salonWelt=new T.TubeGeometry(new T.CatmullRomCurve3(nodes,true),48,.005,5,true)
 }
 function salonBooks(x,y,z,style){
  for(let i=0;i<2;i++){
   const Y=y+i*.031,r=i?-.113:.061,c=i?(style%2?0xa67952:0x717960):0x464e52
   for(let h of [.002,.029])box(x,Y+h,z,.214,.004,.244,c,'plain',r)
   box(x,Y+.016,z,.206,.024,.236,0xf5e8d3,'plain',r)
   box(x+.105*cos(r),Y+.016,z-.105*sin(r),.004,.027,.242,c,'plain',r)
  }
 }
 // One shared atlas and one sheet of quads per level, including the empty mode.
 const notes=layouts.flatMap(p=>p.notes)
 function noteSheet(){
  const cols=7,rows=Math.ceil(notes.length/cols),W=384,Ht=216
  const map=canvas(W*cols,Ht*rows,c=>{
   c.fillStyle='#f8f3e8';c.fillRect(0,0,W*cols,Ht*rows)
   notes.forEach(({a,id},j)=>{
    const p=layouts[a],r=p.rooms.find(q=>q.id===id),area=n=>n.toFixed(2).replace('.',',')+' м²'
    c.save();c.translate(j%cols*W,Math.floor(j/cols)*Ht)
    c.drawImage(assets['ghgolden-house'],W-153,21,131,16)
    c.fillStyle='#836237';c.font='bold 20px Arial';c.fillText('ЗАМЕТКИ',22,36)
    c.fillStyle='#c5ac81';c.fillRect(22,51,W-44,2)
    c.fillStyle='#193c33';c.font='bold 33px Arial';c.fillText(r.name,21,92,W-42)
    c.font='bold 31px Arial';c.fillText(area(r.area),21,137,146)
    c.font='22px Arial';c.fillStyle='#554936';c.fillText('≈ '+r.span,182,136,180)
    c.fillStyle='#795e3b';c.font='21px Arial';c.fillText(p.type+'   /   '+area(p.area),22,184,W-44)
    c.restore()
   })
  })
  const g=new T.BufferGeometry(),vertices=[],uv=[],indices=[]
  notes.forEach(({a,id,x,z,y,w,nx,nz},j)=>{
   const p=layouts[a],ax=nx,az=p.s*nz
   const gap=noteDepth(id,y)+.017
   for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const offset=u*(w-.012)*.5
    vertices.push(p.x+x+ax*gap+az*offset,y+v*(w-.012)*.28125,p.s*z+az*gap-ax*offset)
    uv.push((j%cols+.5+.492*u)/cols,1-(Math.floor(j/cols)+.5-.489*v)/rows)
   }
   for(const k of [0,1,2,0,2,3])indices.push(j*4+k)
  })
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals()
  const sheet=new T.Mesh(g,new T.MeshBasicMaterial({map}))
  sheet.name='Заметки'
  parent.add(sheet)
 }
 function noteDepth(id,y){
  return id==='h'?.093:'ov'.includes(id)?.076:y>2.8?.061:.07
 }
 function noteBacks(p){
  for(const {x,z,y,w,id,nx,nz} of p.notes){
   const gap=noteDepth(id,y),spacer=id==='h'?.017:0
   box(x+nx*(gap+.004-spacer),y,z+nz*(gap+.004-spacer),w,(w-.012)*.5625+.012,.022+2*spacer,0xb29764,'brass',Math.atan2(nx,p.s*nz))
  }
 }

 const {rugs,warmPoints}=store.layout,lintels=[],fixtures=[]
 function chart(q){
  const [sx,sz]=q.scale
  return new T.Matrix4().makeScale(sx,1,sz).setPosition(q.x*(1-sx),0,q.s*1.34*(1-sz))
 }
 function compressRoom(q,meshes){
  const basis=chart(q),v=new T.Matrix4()
  for(const m of meshes)if(m.isInstancedMesh){
   for(let j=0;j<m.count;j++){
    m.getMatrixAt(j,v);m.setMatrixAt(j,v.premultiply(basis))
   }
   m.boundingBox=m.boundingSphere=null
  }
 }
 function apartment(unit,i){
 const p=unit.metric, [sx,sz]=unit.scale
 const {x,w,s,rooms,gates}=p
 offsetX=x;localZ=s
 // The public wall, its pocket and its lettering share the door's real
 // dimensions. Compressing them with a deep room exposed the sliding leaf.
 const closeHall=real.flat(i)?.t>WALL,edge=unit.ends.find(e=>e[4]==='back')
 wallDoor(0,edge&&!closeHall?(edge[2]-.299)*sx:unit.w,1.34,unit.entry,1.12,0xede5d8)
 const n=colliders.length,nn=fixtures.length,mm=vanityDisks.length,ll=lintels.length
 const before=Object.fromEntries(Object.entries(batch).map(([k,v])=>[k,v.length]))
 bathAssets();fabrics();diningShapes()
 function at(u,v,d,fn,...args){
  offsetX=x+u;offsetZ=s*v;localZ=1
  turn=(s*d&3)
  fn(...args)
  turn=0;offsetX=x;offsetZ=0;localZ=s
 }
 function screen(a,b,m,dw){
  const left=m-dw/2,right=m+dw/2,frame=0x817b70
  const toward=b-right>left-a?1:-1
  for(const [l,r] of [[a,left],[right,b]]){
   if(r-l<.03)continue
   const mid=(l+r)/2,w=r-l
   hit(mid,0,w,.086)
   box(mid,1.34,0,w-.019,2.612,.012,0xe4eff0,'baScreen')
   for(let y of [.068,2.639])box(mid,y,0,w,.038,.065,frame)
   if(w>1.55)box(mid,1.36,0,.026,2.56,.046,frame)
  }
  for(const u of [a+.063,left,right,b-.063])box(u,1.35,0,.033,2.659,.073,frame)
  box((a+b)/2,2.85,0,b-a,.382,.131,wall,'plaster')
  box((a+b)/2,2.666,0,b-a,.046,.114,frame)
  box(m,.032,0,dw,.017,.13,0xbaab93,'brass')
  for(const z of [-.045,.045])box(m,.042,z,dw,.005,.008,frame)
  // Telescoping door parked behind the fixed sidelight, clear of the path.
  const edge=m+toward*dw/2,width=Math.min(dw,Math.max(left-a,b-right)-.098)
  if(width>.18){
   const u=edge+toward*width/2
   box(u,1.352,.079,width,2.55,.009,white,'baScreen')
   for(let y of [.078,2.619])box(u,y,.08,width,.031,.037,frame)
   for(let j of [-1,1])box(u+j*(width/2-.012),1.35,.08,.024,2.56,.036,frame)
   for(let y of [.96,1.257])box(edge+toward*.047,y,.132,.023,.026,.074,0xb79261,'brass')
   cyl(edge+toward*.047,1.108,.169,.024,.342,0xb79261,'brass')
  }
 }
 function join(A,B){
  const [x0,z0,x1,z1]=A.bounds,[X0,Z0,X1,Z1]=B.bounds
  let vertical=x1===X0||X1===x0
  if(!vertical&&z1!==Z0&&Z1!==z0)return
  let a=vertical?max(z0,Z0):max(x0,X0),b=vertical?min(z1,Z1):min(x1,X1),axis=vertical?max(x0,X0):max(z0,Z0)
  if(b-a<.001)return
  const gate=gates.find(([j,k])=>j===A.id&&k===B.id||k===A.id&&j===B.id)
  at(vertical?axis:0,vertical?0:axis,vertical?1:0,()=>{
   if(!gate){partition((a+b)*.5,0,b-a,.122);return}
   const [,,m,dw=.99,kind]=gate
   if(kind==='open'){
    let left=m-dw/2-a,right=b-m-dw/2
    if(left>.005)partition(a+left/2,0,left,.122)
    if(right>.005)partition(b-right/2,0,right,.122)
    box(m,2.904,0,dw,.22,.122,ivory,'plaster')
   }else if('ov'.includes(A.id)||'ov'.includes(B.id))screen(a,b,m,dw)
   else {
    wallDoor(a,b,0,m,dw)
    // Half-recessed pocket door with walnut veneer and brass finger pulls.
    const side=(m-a>b-m)?-1:1,u=m+side*(dw*.5-.072)
    box(u,1.139,0,.101,2.204,.053,0xe6cbb0,'ghWalnut')
     box(m,2.234,0,dw-.065,.013,.061,0x6c5a41,'brass')
    box(u-side*.05,1.136,0,.005,2.196,.065,0x8d7457,'brass')
    box(u-side*.053,1.054,0,.006,.067,.027,0x413b35)
    for(let dz of [-1,1]){
     box(u,1.063,dz*.034,.047,.201,.011,0xbd9767,'brass')
     box(u,1.063,dz*.042,.026,.161,.008,0x594638)
    }
    hit(u,0,.08,.062)
   }
  })
 }
 // Switches, entry station and recessed sockets sit against the finished
 // plaster. Coordinates are selected per plan to miss the sliding doors,
 // note panels, built-in wardrobes and hall consoles.
 function entranceControls(){
   const [a,,c]=rooms[0].bounds
   const [side,depth]=[[-1,1.96],[1,9.625],[-1,3.52],[1,3.6],[-1,2.139],[-1,10.766],[-1,1.655],[-1,5.18]][i]
   const wallX=side>0?a:c
   const X=u=>wallX+side*(.061+u)
   const plate=(u,y,v,th,H,L,tint,m='plain')=>part('dinePanel',X(u),y,depth+v,th,H,L,tint,m)
   plate(.012,1.424,0,.026,.146,.23,0xe0dacf,'porcelain')
   plate(.026,1.426,0,.006,.129,.212,0x2c2b26)
   plate(.029,1.438,0,.005,.091,.166,0x494644)
   if(renderer.isWebGLRenderer){
    if(!mats.monitorPanel){
     const map=canvas(384,210,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,w,h)
      g.addColorStop(0,'#1b262e');g.addColorStop(.72,'#304750');g.addColorStop(1,'#19262b')
      c.fillStyle=g;c.fillRect(0,0,w,h)
      c.fillStyle='#edf4ef';c.font='500 57px Segoe UI';c.fillText('22°',25,87)
      c.font='500 20px Segoe UI';c.fillText('ASSALOM',253,40)
      c.fillStyle='#aac2bc';c.fillRect(26,121,331,2)
      for(let j=0;j<3;j++){
       c.beginPath();c.arc(49+134*j,165,16,0,2*PI)
       c.strokeStyle=j===0?'#9aead7':'#becac7';c.lineWidth=3;c.stroke()
       c.fillStyle=c.strokeStyle;c.fillRect(45+134*j,161,8,8)
      }
     })
     mats.monitorPanel=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.58,roughness:.22})
    }
    part('plane',X(.032),1.438,depth,.161,.086,1,white,'monitorPanel',side*PI/2)
    for(let t=-2;t<=2;t++)plate(.03,1.377,.075+.004*t,.003,.008,.0016,0x100e0b)
   }
   for(let n=-1;n<2;n++)cyl(X(.031),1.376,depth+.037*n,.007,.006,n?0xb2ab96:0xffdfa1,'light',.007,0,PI/2)
   plate(.008,1.087,0,.017,.088,.163,0xbcb1a1,'brass')
   plate(.017,1.087,0,.007,.081,.154,0x87837a)
   for(let t of [-1,1]){
    plate(.021,1.087,t*.038,.01,.073,.073,0xf2ede5,'porcelain')
    plate(.027,1.118,t*.038,.001,.001,.059,0xd3ccc3)
    plate(.026,1.061,t*.038,.003,.003,.018,t>0?0xd0c1ad:0xffd69b,t>0?'plain':'light')
   }
   plate(.006,.356,0,.015,.095,.169,0x625f59)
   plate(.009,.356,0,.021,.091,.166,0xf1efe7,'porcelain')
   for(let t of [-1,1]){
    const k=depth+.038*t
    cyl(X(.02),.356,k,.049,.005,0x908677,'plain',.049,0,PI/2)
    cyl(X(.023),.356,k,.041,.004,0xd9d5ce,'porcelain',.041,0,PI/2)
    for(let n of [-1,1])plate(.026,.356+n*.017,.038*t,.003,.004,.009,0xb3a890,'chrome')
    for(let n of [-1,1])cyl(X(.026),.356,k+.01*n,.006,.002,0x38372c,'plain',.006,0,PI/2)
   }
 }
 function internalSashes(){const end=unit.end
   const breaks=[0,...unit.openings.map(r=>r[1])]
   for(let j=0;j<breaks.length-1;j++){
    const span=breaks[j+1]-breaks[j],X=unit.bays[j][0]/sx,win=unit.bays[j][1]/sx
    if(openBay(unit,X*sx))continue
    legacy=i===0&&j===1
    // Hardware belongs on the inner faces of the facade posts. Convert
    // their positions back to plan coordinates before chart() scales them.
    const u=X-.135*win+.004/sx,right=X+.5*win-.017/sx
    const jamb=1.34+(9.44-.056-1.34)/sz,post=1.34+(9.461-.046-1.34)/sz
    for(let y of [.79,2.44]){
     cyl(right,y,jamb-.007,.024,.124,0x837f76)
     cyl(right,y+.027,jamb-.007,.025,.007,0x94826d,'brass')
    }
    part('dinePanel',u,1.601,post-.008,.037,.08,.021,0x272725)
    cyl(u,1.601,post-.041,.025,.051,0x887c68,'brass',.025,PI/2)
    part('dinePanel',u,1.535,post-.069,.026,.162,.025,0xb19b76,'brass')
    for(const v of [-1,1]){
     cyl(u,1.601+v*.029,post-.020,.006,.003,0x9a8f7e,'brass',.006,PI/2)
     box(u,1.601+v*.029,post-.022,.004,.001,.001,0x6b604f)
    }
    box(X,.513,(end-0.189),win+.058,.021,.181,0xded7cb)
    box(X,.516,(end-0.278),win+.073,.017,.011,0xa6885e,'brass')
    // Concealed curtain track and individual gliders behind the pelmet.
    if(!rooms.some(r=>'vo'.includes(r.id)&&r.bounds[0]<X&&r.bounds[2]>X)){
     box(X,2.943,(end-0.331),span-.19,.017,.051,0x9a9488)
     for(let k of [-1,1])for(let l=0;l<6;l++)cyl(X+k*(span*.5-.128-l*.062),2.933,(end-0.325),.018,.032,0xab9d8a)
    }
    legacy=false
   }
 }
 function grout(x,z,dx,dz,y,spacing=.65){
   const n=Math.ceil(dx/spacing),m=Math.ceil(dz/spacing),tone=0xafa79b
   for(let t=1;t<n;t++)box(x+dx*(t/n-.5),y,z,.0028,.0017,dz-.112,tone)
   for(let t=1;t<m;t++)box(x,y+.0004,z+dz*(t/m-.5),dx-.109,.0017,.0028,tone)
 }
 function recess(x,z,r=.132){
  if(renderer.isWebGLRenderer){
   if(!geo.ceilingTrim){
    const section=[[.496,.006],[.515,.005],[.529,.001],[.529,-.003],[.51,-.005],[.44,-.005],[.422,-.002],[.418,.002],[.403,.006]]
    geo.ceilingTrim=new T.LatheGeometry(section.map(([a,b])=>new T.Vector2(a,b)),36)
   }
   cyl(x,2.991,z,r*.816,.004,0x685a48,'brass')
   cyl(x,2.988,z,r*.69,.004,0xfff3db,'light')
   part('ceilingTrim',x,2.995,z,r,1,r,i%3===1?0x93867a:0xc9b69b,i%3===1?'chrome':'brass')
  }
  cyl(x,3.017,z,r+.027,.028,0xbdaf99)
  cyl(x,3.004,z,r,.018,0x62584a)
  cyl(x,2.998,z,r*.78,.016,0xffedd4,'light')
  glow(x,2.981,z,.72,.72,0,PI/2,0xa7713b)
 }
 {
  const end=unit.end,lip=1.34+(10.326-1.34)/unit.scale[1]
  // Close the setbacks and returns visible in the catalogue. All opaque
  // segments carry a collider. No doors are inferred from apparent proximity.
  const line=(vertical,axis,a,b,door=undefined,width=1.03)=>{
   at(vertical?axis:0,vertical?0:axis,vertical?1:0,()=>{
    if(door!==undefined)wallDoor(a,b,0,door,width)
    else partition((a+b)/2,0,b-a,.122)
   })
  }
  function privacy(vertical,axis,left,right,lo,hi,sign){
   const glass=0xd5e0db,frame=0x776e60
   if(lo>left)line(vertical,axis,left,lo)
   if(hi<right)line(vertical,axis,hi,right)
   at(vertical?axis:0,vertical?0:axis,vertical?1:0,()=>{
    const x=(lo+hi)/2,l=hi-lo,depth=(vertical?-s:s)*sign
    hit(x,0,l,.155)
    // Diffusing glass in a deep reveal on returns where the adjacent
    // exterior elevation is not specified by the selling drawing.
    box(x,.354,0,l,.708,.129,wall,'plaster')
    box(x,2.876,0,l,.448,.129,wall,'plaster')
    box(x,1.675,depth*.078,l,1.955,.019,0xc6d5d3,'light')
    for(let j=0;j<23;j++)box(x,.742+j*.085,depth*.092,l-.018,.004,.011,0xc9c4b9)
    for(const u of [lo+.027,x,hi-.027])box(u,1.677,depth*.117,.047,1.969,.072,frame)
    box(x,1.675,depth*.108,l-.052,1.936,.008,0xb7d0db,'baScreen')
    for(const u of [lo+.032,x,hi-.032])box(u,1.674,depth*.154,.056,1.98,.087,frame)
    for(const y of [.719,2.634])box(x,y,depth*.144,l,.052,.086,frame)
    box(x,.681,depth*.114,l+.082,.036,.258,ivory,'stone')
    cyl(x+.057,1.618,depth*.209,.017,.129,0xb48d60,'brass')
    const desk=!vertical&&i===5
    for(const u of [lo-.034,hi+.034])part('gathered',u,desk?1.901:1.531,depth*.223,.363,desk?2.126:2.906,.13,0xe5dace,'linen')
    box(x,2.959,depth*.209,l+.484,.048,.089,ivory)
   })
  }
  box(w*.5,.007,(1.34+end)/2,w-.08,.023,end-1.44,white,renderer.isWebGLRenderer?'parquet':'oak')
   const front=unit.front,entry=unit.start
   if(edge)privacy(false,1.34,edge[2]-.299,w,edge[2],edge[3],1)
  const lobbyBounds=rooms[0].bounds
  if(front>1.34){
   const [left,,right]=lobbyBounds
   if(i===7){
    line(true,left,1.34,3.61)
     // With the door at the landing, the turn is part of the open foyer.
     if(!closeHall)line(true,left,3.61,5.421,4.523,1.079)
    line(false,5.421,0,left)
   }else{
    const a=max(left,entry-.969),b=min(right,entry+.969)
    if(a>0)line(true,a,1.34,front)
    if(b<w)line(true,b,1.34,front)
    line(false,front,left,right,entry,1.155)
    for(let z=2.271;z<front-.42;z+=2.024)recess(entry,z,.121)
   }
   // Drawn without its passage, the flat stands apart from the landing
   // wall. Rooms that lean on that wall get one of their own just inside
   // it, with the lit panel of any window they had there.
   if(closeHall){
    const z1=1.34+.006/unit.scale[1],[,,lo,hi]=edge||[0,0,-1,-1]
    const solid=(a,b)=>{
     if(b-a<.05)return
     if(a<hi&&b>lo){if(lo-a>.05)line(false,z1,a,lo);if(b-hi>.05)line(false,z1,hi,b)}
     else line(false,z1,a,b)
    }
    if(i!==7)solid(0,max(left,entry-.969))
    solid(i===7?left:min(right,entry+.969),w)
    if(edge){
     const x=(lo+hi)/2
     at(0,z1,0,()=>{box(x,.354,0,hi-lo,.708,.129,wall,'plaster');box(x,2.876,0,hi-lo,.448,.129,wall,'plaster')})
    }
   }
  }
  for(const [side,axis,from,to,k] of p.outline){
   const window=unit.ends.find(e=>e[0]===k&&e[4]!=='back'&&side===2&&axis===w)
   if(window)privacy(true,axis,from,to,window[2],window[3],-1)
   else line(side%2===0,axis,from,to)
  }
  if(i!==0&&i!==3)line(true,w,1.34,lip-.81/unit.scale[1])
  if(i===3)line(true,w,1.34,rooms.find(r=>r.id==='b').bounds[1])
  line(true,0,1.34,lip-.81/unit.scale[1])
  for(const [a,b,lo,hi] of unit.openings){
   const center=(lo+hi)/2
   if(rooms.some(r=>'ov'.includes(r.id)&&r.bounds[0]<center&&r.bounds[2]>center))continue
   // Return plaster and stone sills to the actual aperture at the outer facade.
   const outer=1.34+8/unit.scale[1]
   if(outer-end>.035){
    for(const u of [a+.035,b-.035])box(u,1.52,(end+outer)/2,.071,3.044,outer-end+.039,wall,'plaster')
    box((a+b)*.5,.242,(end+outer)/2,b-a,.512,outer-end+.01,wall,'plaster')
    box((a+b)*.5,.508,(end+outer)/2,b-a,.036,outer-end+.012,0xe3ded2,'stone')
    box((a+b)*.5,2.835,(end+outer)/2,b-a,.382,outer-end+.013,wall,'plaster')
   }
   if(outer-end>.035){
    for(const [from,to] of [[a,lo],[hi,b]])box((from+to)/2,1.545,(end+outer)/2,to-from,2.115,outer-end+.021,wall,'plaster')
   }
   hit((a+b)/2,end,b-a,.134)
  }
  if(i===7)line(false,end,0,1.33)
  internalSashes()
  entranceControls()


  for(let [index,r] of rooms.entries()){
   const [a,b,c,d]=r.bounds,X=(a+c)/2,Z=(b+d)/2,dx=c-a,dz=d-b
   for(let other of rooms.slice(0,index))join(r,other)
   if('au'.includes(r.id)){
    const hue=[0xb6c8bb,0xd4b394,0x9bbbc6,0xe3c6ac,0xcfa796,0x94b1aa,0xc0c8ad,0xc6bcae][i]
    box(X,.029,Z,dx-.095,.022,dz-.095,i%2?0xd3c8b5:0xeae6df,'stone')
    grout(X,Z,dx,dz,.0402)
    for(let side of [-1,1]){
     // Tiling stays clear of openings. The shower wall has fluted inserts.
     for(let v of [0,1]){
      let axis=v?(side<0?a:c):(side<0?b:d),lo=v?b:a,hi=v?d:c
      const gap=gates.find(g=>{
       if(g[0]!==r.id&&g[1]!==r.id)return false
       const q=rooms.find(o=>o.id===(g[0]===r.id?g[1]:g[0]))
       return q.bounds[(side<0?2:0)+(v?0:1)]===axis
      })
      let spans=gap?[[lo+.067,gap[2]-(gap[3]||.99)/2-.084],[gap[2]+(gap[3]||.99)/2+.084,hi-.067]]:[[lo+.067,hi-.067]]
      for(let [l,h] of spans)if(h>l+.025){
       let t=(l+h)/2,center=axis-side*.077
       box(v?center:t,1.51,v?t:center,v?.011:h-l,2.93,v?h-l:.011,side<0&&!v?hue:0xf4efe7,side>0||v?'marble':'baRib')
       for(let y of [.85,1.63,2.41])box(v?center:t,y,v?t:center,v?.015:h-l,.003,v?h-l:.015,0xb4a996)
       if(side>0||v){
        const cut=Math.ceil((h-l)/.91)
        for(let k=1;k<cut;k++){
         let u=l+k*(h-l)/cut
         box(v?center:u,1.51,v?u:center,v?.013:.0026,2.93,v?.0026:.013,0xbdb0a1)
        }
       }
      }
     }
    }
   }
   if('ov'.includes(r.id)){
    const len=lip-b,mid=b+len/2
    box(X,.027,mid,dx-.127,.02,len,0xe0d7c9,'stone')
    grout(X,mid,dx,len,.037,.55)
    for(const u of [a+.09,c-.09]){
     box(u,1.535,(end+0.005),.153,3.07,.197,wall,'plaster')
     box(u,.088,(b+(end-0.020))/2,.075,.124,(end-0.020)-b,0xac9a85,'stone')
    }
    box(X,3.012,(end+0.030),dx-.14,.055,.27,ivory)
    // Glazed balcony threshold with a flush pair of anodised tracks.
    for(const v of [.029,.057]){
     box(X,.042,b+v,dx-.181,.006,.012,0x77726a,'chrome')
     box(X,.046,b+v,dx-.184,.002,.004,0xcbc9c0,'chrome')
    }
    box(X,.038,(lip-.132),dx-.397,.006,.048,0x514d45)
    for(const v of [-.021,.021])box(X,.043,(lip-.132)+v,dx-.394,.005,.005,0xb7b3a9,'chrome')
    const slots=Math.ceil((dx-.399)/.045)
    for(let j=0;j<slots;j++)box(X+((j+.5)/slots-.5)*(dx-.399),.042,(lip-.132),.024,.003,.04,0x97978e,'chrome')
    for(const u of [a+.094,c-.094]){
     box(u,.16,(b+(end-0.020))*.5,.078,.006,(end-0.020)-b,0xbda57d,'brass')
     box(u,.172,(b+(end-0.020))*.5,.067,.008,(end-0.020)-b,0x6a655c)
    }
   }else if(d===end){
    legacy=i===0
    for(let t of [a+.338,c-.338]){
     // Flat 5's fridge and oven tower stand where these curtain stacks hang.
     if(i===4&&r.id==='c')continue
     const angle=localZ===1?PI:0
     part('gathered',t,1.526,(end-0.236),.556,2.932,.127,0xfff9f1,'linen',angle)
     part('gathered',t+(t<X?-.081:.081),1.515,(end-0.334),.369,2.931,.176,i%2?0xbda98f:0xa7a597,'linen',angle)
    }
    legacy=false
    box(X,2.979,(end-0.270),dx-.115,.083,.159,ivory)
   }
   // Warm recessed cove on selected living room ceilings.
   if(i>0&&('lc'.includes(r.id)||r.id==='k'&&i===6)){
    for(const v of [a+.143,c-.143]){
     box(v,2.968,Z,.155,.066,dz-.161,0xf5ecdf,'plaster')
     box(v+(v<X?.078:-.078),2.992,Z,.008,.017,dz-.165,0xffdaa1,'light')
    }
   }
   // Align task lighting with the worktop or the room perimeter.
   r.lights=[]
   function inset(u,v){recess(u,v,.11);r.lights.push([u,v])}
   if('kc'.includes(r.id)){
    const counter=[0,0,1,0,1,0,0,1][i]?c-.8:a+.8
    inset(counter,max(b+.68,d-2.481));inset(counter,d-.62)
   }else if('lbst'.includes(r.id)){
    const margin=min(.85,dx*.29)
    for(const u of [a+margin,c-margin]){
     inset(u,b+.81);inset(u,d-.84)
    }
   }else if(dz>3.36){
    inset(X,b+.8);inset(X,d-.8)
   }else inset(X,Z)
  }
  // Fixtures and their measured footprints share the same wall anchors.
  const stain=[0x9c7254,0x725842,0x859eaa,0xc59665,0xb98969,0x506f68,0x868b6c,0x654737][i]
  function footprint(name,u,v,d,w,l){
   fixtures.push([name,p.x+u+cosQ[d]*l*.5,s*(v+sinQ[d]*l*.5),d%2?w:l,d%2?l:w])
  }
  function tub(u,v,d,w){
   at(u,v,d,spaBath,w);footprint('Ванна',u,v,d,w,.73)
  }
  function basin(u,v,d,wide=false){
   const compact=[1,2,4,5,6].includes(i)
   at(u,v,d,baVanity,0,0,compact?'compact':!wide,stain)
   const mirror=vanityDisks[vanityDisks.length-1]
   mirror.plan=p
   mirror.room=rooms.find(r=>{
    const [x0,z0,x1,z1]=r.bounds
    return 'au'.includes(r.id)&&u>=x0&&u<=x1&&v>=z0&&v<=z1
   })
   footprint('Раковина',u,v,d,wide?.917:compact?.516:.626,wide?.58:.396)
  }
  function wc(u,v,d){
   at(u,v,d-s,baWC,0,0);footprint('Унитаз',u,v,d,.62,.716)
  }
  function wash(u,v,d){
   at(u,v,d,washer);footprint('Стиральная машина',u,v,d,.6,.58)
  }
  // A level-entry wet zone with a linear drain, thermostatic mixer,
  // rain head and a glass panel only on the splash side.
  function shower(l,r,z,depth,side=1,screen=.73){
   const w=r-l,X=(l+r)/2,end=z+depth
   const edge=side>0?l:r,head=edge+side*Math.min(.407,w*.49)
   const hardware=i%2?0xb89262:0xbcb9ae,finish=i%2?'brass':'chrome'
   footprint('Душ',X,z,1,w,depth)
   box(X,.043,z+depth*.5,w,.008,depth,0xdcd7cc,'stone')
   box(X,.048,z+.105,w-.15,.004,.042,0x575553)
   for(let j of [-1,0,1])box(X,.051,z+.105+j*.012,w-.165,.003,.006,hardware,finish)
   for(const [rad,tint,distance] of [[.077,hardware,.003],[.056,0x635b52,.012],[.052,hardware,.015]])
    cyl(head,2.249,z+distance,rad,.011,tint,finish,rad,PI/2)
   for(let j=-1;j<=1;j+=2)box(X+j*(w*.5-.093),.052,z+.105,.014,.002,.024,0x5b5349,finish)
   cyl(head,2.249,z+.222,.024,.492,hardware,finish,.024,PI/2)
   cyl(head,2.217,z+.458,.027,.081,hardware,finish)
   cyl(head,2.163,z+.458,.282,.029,hardware,finish)
   spaAssets()
   cyl(head,2.145,z+.458,.253,.01,0x555451)
   part('baRound',head,2.139,z+.458,.249,.249,1,white,'spaSpray',0,s*PI/2)
   for(let j of [-1,1]){
    cyl(head+j*.097,1.079,z+.028,.084,.067,hardware,finish,.084,PI/2)
    cyl(head+j*.097,1.079,z+.069,.052,.044,0x59544d,'plain',.052,PI/2)
   }
   box(head,1.079,z+.006,.348,.112,.03,hardware,finish)
   box(head,1.386,z+.069,.371,.018,.14,hardware,finish)
   baFlask(head-.064,1.395,z+.067,.2,true);baFlask(head+.046,1.395,z+.072,.155)
   const hand=head+.236*side
   cyl(hand,1.554,z+.061,.018,.773,hardware,finish)
   for(const h of [1.188,1.924])cyl(hand,h,z+.037,.041,.074,hardware,finish,.041,PI/2)
   const cable='hose'+s+'_'+side
   if(!geo[cable]){
    const pts=[[0,0,0],[.007,-.212,.037],[.045,-.386,.085],[.121,-.453,.113],[.197,-.394,.125],[.216,-.139,.124],[.159,.224,.064],[.15,.439,.05]]
    const curve=new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(x*side,y,z*s)))
    geo[cable]=new T.TubeGeometry(curve,40,.007,9,false)
   }
   part(cable,head+.086*side,1.054,z+.063,1,1,1,hardware,finish)
   cyl(head+.086*side,1.054,z+.063,.027,.056,hardware,finish)
   cyl(hand,1.481,z+.113,.022,.042,hardware,finish)
   for(let t of [-1,1]){
    cyl(head+t*.097,1.079,z+.092,.047,.005,hardware,finish,.047,PI/2)
    box(head+t*.097,1.094,z+.095,.0025,.012,.0018,t>0?0x82483c:0x304959)
   }
   cyl(hand,1.587,z+.113,.028,.216,hardware,finish)
   cyl(hand,1.697,z+.124,.091,.03,hardware,finish,.091,PI/2)
   cyl(hand,1.697,z+.141,.078,.006,0x47463f,'plain',.078,PI/2)
   part('baRound',hand,1.697,z+.145,.076,.076,1,white,'spaSpray',s>0?0:PI)
   cyl(hand,1.562,z+.083,.049,.082,hardware,finish,.049,PI/2)
   for(let n=0;n<16;n++){
    const a=n*PI/8
    cyl(head+.103*cos(a),2.139,z+.458+.103*sin(a),.009,.007,hardware,finish)
   }
   baSoap(head+.123,1.396,z+.07)
   if(screen){
    const cx=edge+side*screen*.5
    box(cx,1.104,end,screen,2.11,.012,0xe7f0f0,'baScreen')
    for(let h of [.058,2.157])box(cx,h,end,screen,.016,.021,hardware,finish)
    box(edge,1.106,end,.026,2.117,.023,hardware,finish)
    box(edge+side*screen,1.106,end,.01,2.11,.018,0xa0aeac)
    hit(cx,end,screen,.018)
   }
  }
  // Notes, map selection, 3D geometry and measured footprints share one inventory.
  const fittings={tub,wc,basin,wash,shower}
  for(const r of rooms)for(const [type,...args] of r.fixtures)fittings[type](...args)
  const mat=chart(unit),U=u=>x+(u-x)*sx,V=v=>s*1.34+(v-s*1.34)*sz
  for(const [k,rows] of Object.entries(batch))for(let j=before[k]||0;j<rows.length;j++)rows[j][0].premultiply(mat)
  for(const row of colliders.slice(n)){
   row[0]=U(row[0]);row[1]=V(row[1]);row[2]*=sx;row[3]*=sz;row[5]=sx;row[6]=sz
  }
  for(const row of fixtures.slice(nn)){row[1]=U(row[1]);row[2]=V(row[2]);row[3]*=sx;row[4]*=sz}
  for(const row of lintels.slice(ll)){row[0]=U(row[0]);row[1]=V(row[1]);row[2]*=sx;row[3]*=sz}
  for(const mirror of vanityDisks.slice(mm)){
   mirror.x=U(mirror.x);mirror.z=V(mirror.z);mirror.plan=unit;mirror.room=unit.rooms.find(r=>r.id===mirror.room?.id)
  }
  rooms.forEach((r,j)=>unit.rooms[j].lights=r.lights.map(([u,v])=>[u*sx,1.34+(v-1.34)*sz]))
 }
 offsetX=offsetZ=turn=0;localZ=1
 }

 function shops(){
 diningShapes()
 const ink=0x343a35,clay=0xb8744d,walnut=0xaf845c,pale=0xeddbb9
 for(let s of [-1,1]){
 localZ=s
 for(let t of [-1,1]){
 let x=t*10.7
 wallDoor(x-7.7,x+7.7,1.35,x,2.7)
 for(let j of [-1,1]){
 let xx=x+j*4.66
 if(t<0)for(let z of [3.35,7.65]){lamp(xx,z,.54,.7);table(xx,z,1.31)}
 if(t>0){
 for(let z of [3.8,7.7]){
  for(const dx of [-1.18,0,1.18]){
   cyl(xx+dx,3.006,z,.105,.044,0xb69d7a)
   cyl(xx+dx,2.987,z,.076,.016,0xffeed6,'light')
  }
  // Freestanding oak market shelving with adjustable rails and recessed labels.
  box(xx,.116,z,3.89,.232,.835,0x4a4236);hit(xx,z,4,.96)
  for(let dx of [-1.936,0,1.936]){
   box(xx+dx,.982,z,.082,1.773,.942,pale,'wood')
   for(const d of [-.451,.451])box(xx+dx,1.023,z+d,.091,1.68,.023,ink)
  }
  for(let k=0;k<5;k++){
   const y=.23+k*.414
   box(xx,y,z,4,.047,.97,pale,'wood')
   for(let d of [-1,1]){
    box(xx,y,z+d*.484,3.997,.038,.017,ink)
    if(k<4)for(let b of [-1,1])box(xx+b*.956,y,z+d*.496,.193,.028,.007,ivory)
   }
   if(k===4)continue
   for(let l=0;l<12;l++){
    const px=xx-.15*11+.30*l+(l<6?-.041:.041),pz=z+.17*sin(l*2.13+k*7)
    const h=.246+.035*cos(l*.67+k),c=[0xb38962,0x786044,0x566453,0xc58e65,0xe0cfac,0x803f34][(k+Math.floor(l/3))%6]
    if(k===1||k===3){
     part('dineBottle',px,y+.024,pz,.122,h+.042,.122,k===1?0x505437:0x8f5033)
     cyl(px,y+h+.058,pz,.054,.032,k===1?gold:metal)
     box(px,y+.12,pz,.075,.089,.117,c)
     box(px,y+.127,pz,.043,.023,.12,ivory)
    }else if(k===2){
     box(px,y+.024+h/2,pz,.194,h,.176,c)
     box(px,y+.163,pz,.148,.074,.18,ivory)
     box(px,y+.164,pz,.095,.016,.183,ink)
     box(px,y+.03+h,pz,.189,.015,.019,0x926e54)
    }else{
     part('dineTin',px,y+.024,pz,.169,.197,.169,c)
     cyl(px,y+.221,pz,.174,.018,0xb8a186)
     box(px,y+.116,pz,.084,.077,.162,0xe1d7be)
    }
   }
  }
  shadow(xx,z,5.1,1.67,.029)
 }
 }else couch(xx+j*2.15,5.63,-j,0x736c5a)
 }
 // Ribbed wood counter with stone cap, downlights, equipment and point of sale.
 box(x,.532,7.7,3.45,1,.653,0x514332)
 box(x,.569,7.353,3.453,.87,.041,walnut,'wood')
 for(let k=-23;k<=23;k++)box(x+k*.073,.578,7.327,.038,.847,.034,0xe6ca9e,'wood')
 box(x,.974,7.309,3.45,.014,.016,0xffdfad,'light')
 box(x,1.052,7.7,3.606,.087,.827,white,'marble');hit(x,7.7,3.5,.69)
 box(x,.983,7.73,3.508,.039,.768,gold,'brass')
 for(let u of [-1,1]){
  box(x+u*1.737,.564,7.702,.048,.939,.722,pale,'wood')
  cyl(x+u*1.1,2.711,7.693,.009,.642,metal)
  part('dineShade',x+u*1.1,2.264,7.693,.377,.257,.377,ink)
  cyl(x+u*1.1,2.258,7.693,.352,.013,0xffebcd,'light')
  glow(x+u*1.1,1.102,7.69,1.17,.788,0,-PI/2,0xc79958)
 }
 sign(t<0?'КОФЕ':'МАРКЕТ',x,.63,s*7.293,.824,.206,s>0?PI:0,'#2e433a','#f5dfb4')
 box(x+1.004,1.112,7.69,.32,.028,.251,ink)
 cyl(x+1.004,1.238,7.69,.059,.273,ink)
 part('dinePanel',x+1.004,1.427,7.701,.46,.312,.058,ink,'plain',0,.135)
 box(x+1.004,1.425,7.669,.401,.246,.009,0x49544d,'plain',0,.135)
 if(t<0){
  // Brass espresso machine, filter heads with handles, drip tray and stacked cups.
  const u=x-.804
  part('dinePanel',u,1.338,7.837,.777,.453,.188,ink)
  part('dinePanel',u,1.501,7.686,.81,.182,.49,0xc89d64,'brass')
  box(u,1.133,7.66,.782,.066,.5,0xacaeab,'chrome')
  for(let j=-6;j<=6;j++)box(u+j*.049,1.17,7.632,.024,.012,.316,metal)
  for(const j of [-1,1]){
   const w=u+j*.186
   cyl(w,1.387,7.579,.117,.065,0xb3b7b8,'chrome')
   cyl(w,1.348,7.579,.04,.042,0xbabebb,'chrome')
   cyl(w+j*.094,1.392,7.579,.03,.184,ink,'plain',.03,0,PI/2)
   chinaCup(w,1.173,7.579,j,ivory,true)
   chinaCup(w,1.59,7.69,j,ivory,false)
   for(let k=-1;k<=1;k++)cyl(w+.058*k,1.508,7.437,.023,.024,k?0xffe8bd:0xb27945,k?'light':'plain',.023,PI/2)
  }
  for(let i=0;i<3;i++){
   let u=x-.161+.155*i
   part('dineTin',u,1.099,7.61,.131,.183,.131,i===1?clay:0xe8d4aa)
   cyl(u,1.288,7.61,.143,.022,0xcfb794,'wood')
  }
 }else{
  // Low timber crate with a mound of mandarins.
  box(x-.818,1.135,7.681,1.05,.063,.574,pale,'wood')
  for(let u of [-1,1]){
   box(x-.818,1.204,7.681+u*.278,1.053,.134,.022,walnut,'wood')
   box(x-.818+u*.511,1.204,7.681,.024,.134,.559,walnut,'wood')
  }
  for(let j=0;j<3;j++)for(let i=0;i<6;i++){
   let px=x-1.21+.153*i+.017*sin(j*6+i),pz=7.525+j*.154
   part('dineLeaf',px,1.241+.019*sin(i),pz,.142,.139,.143,i%3?0xe3963a:0xcc6435)
   if(j===1&&i<5)part('dineLeaf',px+.076,1.354,pz,.143,.137,.151,0xe58931)
  }
 }
 shadow(x,7.688,4.38,1.83,.025)
 interiorPlant(x+2.22,7.71,1.96)
 }
 }
 localZ=1
 }

 // Small, indexed, shared meshes for turned timber, glazed ceramics and fittings.
 function diningShapes(){
 if(geo.dineEdge)return
 const turn=(name,points,n=12,angle=PI)=>{geo[name]=new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),n,-angle,2*angle)}
 turn('dineStem',[[0,0],[.46,0],[.5,.042],[.47,.079],[.248,.143],[.147,.259],[.118,.67],[.178,.88],[.398,1],[0,1]],16)
 turn('dineEdge',[[0,-.5],[.469,-.5],[.496,-.312],[.5,.229],[.491,.458],[.479,.5],[0,.5]],28)
 turn('dineSeat',[[0,-.5],[.39,-.484],[.471,-.352],[.503,.044],[.461,.327],[.333,.464],[0,.5]],14)
 turn('dineBow',[[.428,-.438],[.432,-.5],[.47,-.478],[.479,-.384],[.516,.386],[.513,.467],[.478,.5],[.467,.4],[.428,-.438]],14,1.157)
 turn('dinePlate',[[0,.096],[.191,.096],[.203,0],[.23,0],[.242,.12],[.308,.231],[.411,.571],[.496,.886],[.5,.954],[.492,1],[.458,.955],[.357,.572],[.27,.364],[.17,.29],[0,.29]],40)
 turn('dineVase',[[0,0],[.36,0],[.47,.075],[.5,.47],[.427,.704],[.218,.823],[.22,.998],[.162,.999],[.14,.72],[0,.71]],15)
 turn('dineCup',[[0,0],[.281,0],[.32,.017],[.32,.05],[.388,.071],[.43,.143],[.493,.83],[.5,.963],[.497,.986],[.478,1],[.458,.985],[.454,.948],[.405,.207],[.364,.148],[.29,.124],[0,.112]],32)
 turn('dineBottle',[[0,0],[.45,0],[.5,.03],[.5,.602],[.421,.698],[.174,.787],[.174,1],[0,1]],9)
 turn('dineTin',[[0,0],[.49,0],[.5,.927],[.48,.975],[.431,1],[0,1]],10)
 turn('dineShade',[[.469,0],[.5,.02],[.453,.246],[.285,.589],[.125,.775],[.119,1],[0,1]],19)
 geo.dineLeaf=new T.SphereGeometry(.5,12,9)
 const blade=geo.dineLeaf.attributes.position
 for(let k=0;k<blade.count;k++){
  const x=blade.getX(k),y=blade.getY(k),z=blade.getZ(k)
  blade.setXYZ(k,x*(1.-.91*y*y-.36*y),y,.19*z+.52*abs(x)+.41*y*y-.102)
 }
 geo.dineLeaf.computeVertexNormals()
 geo.dineHandle=new T.TorusGeometry(.5,.092,9,26)
 geo.dineTap=new T.TubeGeometry(new T.CatmullRomCurve3([[0,0,0],[0,.51,0],[.064,.778,0],[.25,.944,0],[.5,1,0],[.75,.944,0],[.931,.778,0],[1,.57,0]].map(p=>new T.Vector3(...p))),19,.055,8,false)
 geo.dinePanel=new T.BoxGeometry(1,1,1,4,4,4)
 let {position:p,normal:n}=geo.dinePanel.attributes
 for(let i=0;i<p.count;i++){
  let v=new T.Vector3().fromBufferAttribute(p,i),q=v.clone().clampScalar(-.411,.411),normal=v.sub(q).normalize()
  q.addScaledVector(normal,.089)
  p.setXYZ(i,q.x,q.y,q.z);n.setXYZ(i,normal.x,normal.y,normal.z)
 }
 }
 function chinaCup(x,y,z,dir,c,full){
 part('dineCup',x,y,z,.089,.08,.089,c,'porcelain')
 part('dineHandle',x+dir*.044,y+.041,z,.041,.047,.042,c,'porcelain')
 if(full){
  part('ring',x,y+.0798,z,.085,.085,.029,0xdec096,'brass',0,PI/2)
  cyl(x,y+.069,z,.078,.003,0x945a32)
  cyl(x,y+.0706,z,.071,.001,0x4d2917)
 }
 }
 // Shared interior geometry keeps the full building light on mobile
 function makeLevel(ground){
 parent=new T.Group();colliders=[];hall(ground)
 if(ground)shops();else layouts.forEach(apartment)
 if(!ground)noteSheet()
 flush(false);let base=parent,obstacles=colliders
 // Close the shadow volume with the actual interior partitions and slabs.
 for(let mesh of base.children)if(mesh.geometry===geo.box&&mesh.material.depthWrite&&!mesh.material.isMeshBasicMaterial)mesh.castShadow=true
 return {base,obstacles,decor:new T.Group(),objects:ground?[]:store.layout.objects}
 }
 const lobby=makeLevel(true),flat=makeLevel(false)
 // Indirect daylight field shared by all housing levels. The first two channels
 // store window and ceiling contributions. Last two are room-edge and furniture
 // occlusion, separated so hiding a sofa also removes its contact shadow.
 function lightField(){
  const W=768,D=384,res=20,tex=new Uint8Array(W*D*4)
  const bake=(x0,z0,x1,z1,shade)=>{
   const loX=max(0,Math.floor(x0*res+W*.5)),loZ=max(0,Math.floor(z0*res+D*.5))
   const hiX=min(W,Math.ceil(x1*res+W*.5)),hiZ=min(D,Math.ceil(z1*res+D*.5))
   for(let j=loZ;j<hiZ;j++)for(let k=loX;k<hiX;k++){
    shade((k+.5-W*.5)/res,(j+.5-D*.5)/res,4*(W*j+k))
   }
  }
  for(const p of layouts){
   for(const r of p.rooms){
    let [a,b,c,d]=r.bounds
    const outside=d>9,terrace=r.id==='v'||r.id==='o',glazed=p.gates.some(([j,k])=>(j===r.id||k===r.id)&&['o','v'].some(id=>id===j||id===k))
    const line=(a+c)/2+p.x,span=(c-a)*.32,dz=d-b,center=(b+d)/2
    bake(a+p.x,min(p.s*b,p.s*d),c+p.x,max(p.s*b,p.s*d),(x,z,k)=>{
     const v=abs(z),u=x-p.x,dist=9.38-v,lateral=abs(x-line)
     const gap=max(0,lateral-span+.19)
     const daylight=(outside||glazed?(terrace?1:1/(1+.11*dist*dist+.95*gap*gap)):.035)
     let bulb=0
     for(const [px,pz] of r.lights)bulb=max(bulb,1/(1+1.4*((u-px)**2+(v-pz)**2)))
     if('ahu'.includes(r.id))bulb=.33+.67*bulb
     tex[k]=Math.round(255*daylight)
     tex[k+1]=Math.round(255*bulb)
     let close=1
     for(const e of [u-a,c-u,v-b,d-v])close*=1-.53/(1+max(0,e-.05)**2*13)
     tex[k+2]=Math.round(255*(1-close))
    })
   }
  }
  for(const [x,z,h,d] of flat.objects){
   const soft=min(.48,.21+min(h,d)*.63)
   bake(x-h-soft,z-d-soft,x+h+soft,z+d+soft,(u,v,k)=>{
    let f=min(1,hypot(max(0,abs(u-x)-h),max(0,abs(v-z)-d))/soft)
    tex[k+3]=max(tex[k+3],Math.round(255*(1-f)*(1-f)))
   })
  }
  for(const [x,z] of warmPoints){
   bake(x-.92,z-.92,x+.92,z+.92,(u,v,k)=>{
    const dist=(u-x)**2+(v-z)**2
    tex[k+1]=max(tex[k+1],Math.round(248/(1+6*dist)))
   })
  }
  const lightmap=new T.DataTexture(tex,W,D)
  lightmap.magFilter=lightmap.minFilter=T.LinearFilter
  lightmap.needsUpdate=true
  return lightmap
 }
 const indirectMap=store.gpu?null:lightField()
 if(indirectMap)airInfo.floorLight=indirectMap.image.data
 // Reuse individually addressable art across repeating floors.
 const gallery={'0-b':2,'0-l':0,'1-t':23,'1-s':6,'1-b':17,'1-c':18,'2-b':26,'2-l':25,
  '3-b':22,'3-k':21,'3-l':31,'4-b':16,'4-c':24,'5-l':3,'5-t':1,'5-b':27,'6-b':28,'6-k':29,'7-b':19,'7-l':30}
 async function roomFinish(key,record){
  if(record.id==='loom'&&key[0]!=='0')return woven(key)
  const ix=gallery[key],idx=ix>=16?ix-16:ix,N=ix>=16?4:2
  if(store.headless||(idx===undefined||ix===6)||record.photo===undefined)return finish(record)
  try{
   const sheet=await store.share('art-collection'+N+'-'+idx,async()=>{
    const img=new Image();img.src='gallery/cells/'+(N===4?'prints'+idx+'.jpg':'art'+idx+'.png');await img.decode();return img
   })
   return store.share('wall-print-'+key,async()=>{
    const ratio=record.ratio,W=sheet.width-8,L=sheet.height-8
    const map=canvas(768,Math.round(768/ratio),(ctx,w,h)=>{
     const scale=Math.max(w/W,h/L),a=w/scale,b=h/scale
     ctx.drawImage(sheet,(sheet.width-a)/2,(sheet.height-b)/2,a,b,0,0,w,h)
    })
    map.wrapS=map.wrapT=T.ClampToEdgeWrapping
    return new T.MeshLambertMaterial({map})
   })
  }catch{return finish(record)}
 }
 const sharedRooms=new Set(store.layout.keys)
 let roomVersion=0
 const clashing=new Set()
let trueLid
 async function finish({id,photo,ratio}){
  if(photo!==undefined){
   if(!assets['gh'+photo]&&!store.headless)await store.share('preview-'+photo,()=>loadPrint(photo))
   print(photo,ratio)
  }
  if(['suiteOak','suiteWool','lampLinen'].includes(id))suiteFabrics()
  return material(id)
 }
 // Joinery is measured from the finished wall, with +Z toward the occupant.
 // The bays load and hide along with their room's furniture.
 function joinery(key){
  const spec={

   '1-s':[6.534,14.942,2,1.281,0xc39a76,0x887066],
   '7-b':[5.126,7.341,2,1.124,0x73503c,0x8f9e90],
   '2-l':[6.017,7.291,0,1.803,0x725341,0xc7b699],
   '5-l':[3.057,13.631,0,1.976,0x8c654c,0xb8a38b],
   '7-k':[5.287,6.573,0,1.016,0x997355,0x756450],
   '2-d':[1.657,4.252,2,1.622,0x92633e,0xc1af96]
  }[key]
  if(!spec)return []
  const save=parent,p=layouts[Number(key[0])], [u,v,d,w,oak,accent]=spec
  offsetX=p.x+u;offsetZ=p.s*v;turn=(p.s*d-1)&3;parent=new T.Group()
  const bronze=0xb69a71
  function shelf(x,y,width,depth){
   part('eased',x,y,depth*.5,width,.036,depth,oak,'wood')
   box(x,y-.009,depth,width,.008,.004,bronze,'brass')
   box(x,y-.019,depth*.73,width-.086,.004,.008,0xffdda2,'light')
  }
  function books(x,y,n){
   const tones=[0x525850,0xe0ceaa,accent,0x984c39,0xe6dcc8,0x47515a,0xb29e80]
   for(let j=0;j<n;j++){
    const h=.188+((j*17)%8)*.01,t=.034+(j%2)*.007
    part('boundBook',x,y+h*.5,.113,t,h,.145,tones[j%7],'linen')
    box(x,y+h*.5,.111,t-.005,h+.0008,.137,0xf1e6d5)
    box(x,y+h*.69,.186,t*.57,.019,.0016,0xd7c3a2,'brass')
    for(let a=0;a<3;a++)box(x,y+h*.53-.006*a,.186,t*(a===2?.37:.64),.002,.0014,0xd2c7ae)
    for(const a of [.022,h-.039])box(x,y+a,.186,t*.8,.004,.002,0xc9b794,'brass')
    x+=t+.003
   }
  }
  function pot(x,y,k,tint){
   shadow(x,.119,k*1.32,k*1.32,y+.001)
   part('ring',x,y+k*1.288,.119,k*.432,k*.432,k*.23,bronze,'brass',0,PI/2)
   part('turnedClay',x,y+k*.65,.119,k,k*1.3,k,tint,'porcelain')
  }
  if(key==='2-d'){
   // Fit out the recess as one full-height closet with recessed fronts.
   box(0,1.46,.261,w,2.836,.508,oak,'wood')
   for(const j of [-1,0,1]){
    let x=j*w/3
    box(x,1.188,.523,w/3-.009,2.174,.032,j===0?0xe9e5d8:accent,j===0?'baMirror':'wood')
    box(x,2.571,.523,w/3-.009,.564,.032,oak,'wood')
    if(j){
     for(let q=0;q<11;q++)box(x+(q-5)*.038,1.188,.544,.012,2.146,.009,oak,'wood')
     box(x-j*.158,1.177,.561,.013,.61,.032,bronze,'brass')
    }
   }
  }else if(key==='2-l'||key==='5-l'){
   const y=2.058
   shelf(0,y,w,.219)
   if(key==='2-l'){
    books(-w*.43,y+.018,7);pot(w*.36,y+.018,.138,accent)
    for(let m of [-1,1])box(m*(w/2-.016),y+.229,.103,.025,.435,.206,oak,'wood')
    shelf(0,y+.464,w,.218)
   }else{
    for(let x of [-.88,-.57,.57,.88])box(x,2.346,.139,.011,.538,.011,bronze,'brass')
    pot(-.631,y+.018,.158,0xd6c098);pot(-.424,y+.018,.107,0x53695d)
    books(.304,y+.018,5);shelf(0,2.621,w,.213)
   }
  }else{
   const y=key==='7-k'?1.372:1.527
   const count=key==='1-s'?1:2
   for(let q=0;q<count;q++){
    const h=y+q*.408,m=q&&key==='1-t'?.17:0
    shelf(m,h,w-2*m,.232)
    if(!q){books(-w*.408,h+.018,6);pot(w*.28,h+.018,.136,accent)}
    else {books(w*.197,h+.018,4);pot(m-.18,h+.018,.108,0x796650)}
   }
   if(key==='7-b'||key==='7-k'){
    box(0,y+.204,.021,w,.39,.04,accent,'oak')
    for(const j of [-1,1])box(j*(w/2-.013),y+.204,.116,.026,.388,.231,oak,'wood')
   }
  }
  flush()
  const parts=[...parent.children]
  for(const m of parts)m.userData.room=key
  parent=save;turn=offsetX=offsetZ=0
  return parts
 }
 // Local coordinates follow the cabinet face, +Z out into the room.
 // Rounded aluminium plates and keycaps share their geometry between desks.
 function devicePlate(name,w,h,d,r,bevel){
  if(geo[name])return
  const shape=new T.Shape(),a=w*.5,b=h*.5
  shape.moveTo(-a+r,-b)
  shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r)
  shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b)
  shape.lineTo(-a+r,b);shape.quadraticCurveTo(-a,b,-a,b-r)
  shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b)
  const g=new T.ExtrudeGeometry(shape,{depth:d,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:3})
  g.center();g.scale(1/(w+2*bevel),1/(h+2*bevel),1/(d+2*bevel))
  geo[name]=g
 }
 function notebook(name){
  const compact=name==='nyjo',titanium=name==='board'
  const z=compact?.143:titanium?.036:.079
  const alloy=compact?0xe2d2c0:titanium?0x868c93:0xb8bdbe,black=0x1c1c21
  if(!geo.notebook){
   devicePlate('notebook',.334,.213,.005,.011,.001)
   devicePlate('keycap',.016,.016,.002,.002,.00032)
   mats.alloy=new T.MeshStandardMaterial({metalness:.55,roughness:.31})
   store.coat?.(mats.alloy,'metal')
  }
  const plate=(x,y,u,w,d,h,c,m='alloy',g='notebook')=>part(g,x,y,z+u,w,d,h,c,m,0,-PI/2)
  shadow(0,z,.47,.323,.7798)
  plate(0,.7815,0,.318,.201,.005,black,'plain')
  plate(0,.788,0,.336,.222,.011,alloy)
  plate(0,.79365,.066,.128,.073,.0009,0x56565b)
  plate(0,.794,.066,.126,.071,.0008,alloy)
  plate(0,.794,-.034,.295,.116,.0015,black,'plain')
  const keys=['esc 1 2 3 4 5 6 7 8 9 0 - + del','tab Q W E R T Y U I O P [ ]','caps A S D F G H J K L : enter','shift Z X C V B N M , . / shift','fn ctrl alt cmd _ cmd alt < >']
  const labels=[]
  keys.forEach((line,j)=>{
   const row=line.split(' '),unit=row.map(k=>k==='_'?5.85:k==='shift'?2:k==='tab'||k==='caps'||k==='enter'?1.78:k.length>1?1.28:1)
   const pitch=.29/unit.reduce((a,b)=>a+b)
   let x=-.145
   row.forEach((letter,k)=>{
    const w=pitch*unit[k],u=-.071+j*.0203
    plate(x+w/2,.796,u,w-.0023,.018,.0036,0x3a3a3d,'plain','keycap')
    if(letter!=='_')labels.push([letter,x+w/2,u])
    x+=w
   })
  })
  if(!mats.legends)mats.legends=new T.MeshBasicMaterial({alphaTest:.19,map:canvas(1024,400,(c,w,h)=>{
   c.fillStyle='#efefeb';c.textAlign='center';c.textBaseline='middle'
   for(const [k,x,y] of labels){
    c.font=(k.length===1?'21':'15')+'px Arial';c.fillText(k,(x/.294+.5)*w,((y+.034)/.115+.5)*h)
   }
   for(let x=3;x<1022;x+=7)for(let y=8;y<22;y+=6)c.fillRect(x,y,2,2)
  })})
  part('plane',0,.7982,z-.034,.294,.115,1,0xffffff,'legends',0,-PI/2)
  for(const s of [-1,1]){
   cyl(.106*s,.794,z-.105,.011,.079,black,'plain',.011,0,PI/2)
   for(const dz of [-.069,-.044])box(.168*s,.788,z+dz,.001,.0038,.011,black)
  }
  const angle=compact?-.146:-.219
  function lid(g,u,y,f,w,h,d,c,m){
   part(g,u,.794+y*cos(angle)-f*sin(angle),z-.104+y*sin(angle)+f*cos(angle),w,h,d,c,m,0,angle)
  }
  lid('notebook',0,.109,0,.336,.221,.007,alloy,'alloy')
  lid('notebook',0,.109,.0036,.334,.219,.0016,0x111218,'plain')
  lid('oval',0,.2134,.0046,.0032,.0032,.001,0x373e48,'plain')
  const id='desktop'+name
  if(!mats[id]){
   const map=canvas(896,550,(c,w,h)=>{
    const stops=titanium?['#17253b','#63979e','#c5d8c3']:compact?['#412d47','#c47960','#ffdcac']:['#132644','#407899','#e5c6b3']
    for(let j=0;j<8;j++){
     let g=c.createLinearGradient(0,44*j,180,h+j*8)
     g.addColorStop(0,stops[2]);g.addColorStop(.32,stops[1]);g.addColorStop(1,stops[0])
     c.fillStyle=g;c.beginPath();c.moveTo(0,j?305+j*31:0)
     if(j)c.bezierCurveTo(360,j*84-200,510,j*85+60,896,j*26+35)
     else c.lineTo(w,0)
     c.lineTo(w,h);c.lineTo(0,h);c.fill()
    }
    c.textAlign='center';c.fillStyle='#fff';c.font='300 68px Segoe UI';c.fillText('10:24',448,143)
    c.fillStyle='#eff4ff44';c.beginPath();c.roundRect(272,485,352,48,16);c.fill()
    for(let x=0;x<9;x++){
     c.fillStyle=['#93c9fe','#eef3ff','#ee9273','#44b794','#eee2b3'][x%5]
     c.beginPath();c.roundRect(284+38*x,493,32,32,7);c.fill()
     c.strokeStyle='#ffffffcc';c.lineWidth=3;c.beginPath();c.arc(300+38*x,509,8,0,PI*1.62);c.stroke()
    }
   })
   mats[id]=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.5,roughness:.219})
   store.coat?.(mats[id],'monitorPanel')
  }
  lid('plane',0,.11,.005,.32,.197,1,0xffffff,id)
 }

 // Positions here are local to the actual table, including its quarter turn.
 function tableDetails(name,key,h){
  const i=Number(key[0]),outside='ov'.includes(key[2])
  const accent=[0x426468,0xe5d7ba,0x925338,0x374a53,0x886653,0xdad1b9,0x53655b,0x754639][i]
  const cup=(x,y,z,c,dir)=>{
   shadow(x,z,.23,.213,y+.0008)
   part('dinePlate',x,y+.001,z,.156,.017,.156,c,'porcelain')
   chinaCup(x,y+.007,z,dir,c,true)
   part('ring',x,y+.078,z,.072,.072,.01,0xc2996d,'plain',0,PI/2)
   part('ring',x,y+.086,z,.086,.086,.044,0xc8a66e,'brass',0,PI/2)
  }
  if(outside&&['tea2','tea6','tea7','pebble','sideRound','travertine'].includes(name)){
   const top=h+.038
   cup(0,top,0,accent,i%2?1:-1)
   return
  }
 }
 function finishingTouches(key,meshes){
  const i=Number(key[0])
  const tone=[0xb5915e,0xa9845d,0x7a6960,0x967451,0xc19e74,0x756753,0xc8ad7e,0xb78d5d][i]
  turn=offsetX=offsetZ=0;localZ=1
  for(const m of meshes){
   const lamp=m.material===mats.lampLinen
   const book=m.geometry===geo.box&&m.material===mats.plain
   const dish=m.geometry===geo.dinePlate
   const pendant=m.material===mats.linen&&m.geometry!==geo.box&&m.geometry!==geo.gathered
   if(!lamp&&!book&&!dish&&!pendant)continue
   const t=m.instanceMatrix.array
   for(let j=0;j<m.count;j++){
    const k=j*16,x=t[k+12],y=t[k+13],z=t[k+14],w=hypot(t[k],t[k+2]),h=abs(t[k+5]),d=hypot(t[k+8],t[k+10])
    if(pendant&&y>1.9&&y<2.87&&w>.18&&abs(w-d)<.001&&h>.074&&h<.41){
     cyl(x,y+h*.55,z,.052,.017,tone,'brass')
     cyl(x,y+h*.591,z,.028,.024,tone,'brass')
     cyl(x,y+h*.64,z,.022,.012,0x584535)
    }
    if(lamp&&abs(y-.906)<.015){
     const a=m.geometry.attributes.position
     for(const sign of [-1,1]){
      let high=-Infinity,r=0
      for(let n=0;n<a.count;n++){
       const level=sign*a.getY(n)
       if(level>high+.0001){high=level;r=0}
       if(level>=high-.0001)r=max(r,hypot(a.getX(n),a.getZ(n)))
      }
      const dia=2*r*w
      part('ring',x,y+sign*h*high,z,dia,dia,.072,tone,'brass',0,PI/2)
     }
     // Shade spider, pull bead and small brass ferrule.
     for(let k=0;k<3;k++){
      const angle=PI*2*k/3
      box(x+.049*cos(angle),.845,z-.049*sin(angle),.096,.002,.002,tone,'brass',angle)
     }
     cyl(x+.056,.808,z+.028,.0019,.075,tone,'brass')
     cyl(x+.056,.767,z+.028,.007,.014,tone,'brass')
     cyl(x,.794,z,.023,.072,tone,'brass')
     cyl(x,.788,z,.043,.009,tone,'brass')
     cyl(x,.799,z,.039,.004,0x664e38)
     shadow(x,z,.241,.241,.555)
    }
    if(dish&&abs(w-.257)<.003&&abs(y-.779)<.004){
     // Circular woven chargers under existing plates stay clear of the cups.
     part('dineEdge',x,y-.004,z,.309,.0079,.309,[0,0xb5936f,0x697877,0,0xaa8667,0x9a8471][i]||0xc5ac93,'linen')
     part('ring',x,y+.026,z,.249,.249,.025,tone,'brass',0,PI/2)
     part('ring',x,y+.032,z,.172,.172,.026,tone,'brass',0,PI/2)
    }
    if(!book||abs(y-.510)>.001&&abs(y-.830)>.001||w<.12||d<.12)continue
    const coffee=y<.6
    if(coffee&&abs(h-.024)>.001||!coffee&&abs(h-.033)>.001)continue
    const id='monograph'+i
    if(!mats[id]){
     const map=canvas(384,496,(c,W,H)=>{
      const inks=['#202d39','#dfded1','#784831','#dbb881','#385453','#ebd7bc','#34443d','#ddd1bc']
      const ink=inks[(i+1)%8]
      c.fillStyle=inks[i];c.fillRect(0,0,W,H)
      c.fillStyle=ink;c.font='bold 41px Georgia'
      c.fillText(['Habitat','Materia','Form','Atelier','Spaces','Terra','Linea','Studio'][i],29,70)
      c.font='14px Arial';c.fillText('ARCHITECTURE    /    VOL. 0'+(i+1),32,97)
      c.strokeStyle=ink;c.lineWidth=2
      for(let j=0;j<14;j++){
       c.beginPath();c.moveTo(36+j*8,427)
       c.lineTo(36+j*8,293-j*3)
       c.bezierCurveTo(36+j*8,109,342-j*7,109+i*16,342-j*7,257+j*5)
       c.lineTo(342-j*7,427);c.stroke()
      }
      c.fillRect(30,448,324,2);c.fillText('DESIGN   SERIES',30,476)
      c.fillStyle='#0000001c';c.fillRect(10,0,4,H)
     })
     mats[id]=new T.MeshStandardMaterial({map,roughness:.62})
    }
    const angle=Math.atan2(t[k+8],t[k+10])
    part('plane',x,y+(coffee?.0163:.0172),z,w-.007,d-.006,1,white,id,angle,-PI/2)
   }
  }
 }


 // Small-object contact shadows are separate per setting and follow the
 // model's placement. They use existing table coordinates and a single quad.
 async function placeShadows(items){
  if(!store.gpu||typeof DecompressionStream!=='function')return
  for(const [name] of items){
   if(!['oliveCoffee','gardenLunch','pastrySet','eveningSet','spiceSet','tastingSet','brunchSet','teaService'].includes(name))continue
   const id='placeAO'+name
   await store.share(id,async()=>{
    const data=await store.share('placeSettings',()=>store.manifest('shades'))
    const compressed=Uint8Array.from(atob(data[name]),c=>c.charCodeAt(0))
    const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'))
    const mask=new Uint8Array(await new Response(stream).arrayBuffer())
    if(mask.length!==160*160)return
    const rgba=new Uint8Array(mask.length*4)
    for(let i=0;i<mask.length;i++)rgba[i*4+3]=mask[i]
    const texture=new T.DataTexture(rgba,160,160)
    texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter
    texture.magFilter=T.LinearFilter;texture.anisotropy=4;texture.needsUpdate=true
    mats[id]=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,
     blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
     blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
   })
  }
 }
 async function accessories(key,meshes){
  const items=(await store.share('collection',()=>store.manifest('collection')))[key]||[]
  await placeShadows(items).catch(()=>{})
  const save=parent
  parent=new T.Group()
  const i=Number(key[0])
  const oak=[0xbe905a,0x835336,0x97664c,0x83593d,0xb58a67,0x825338,0xab8452,0xab6a49][i]
  for(const [name,x,z,dir,w,h,l,y0] of items){
   offsetX=x;offsetZ=z;turn=(dir+3)%4;localZ=1
   if(['board','rialto','nyjo'].includes(name))notebook(name)
   if(renderer.isWebGLRenderer)tableDetails(name,key,h)
   if(mats['placeAO'+name])part('plane',0,y0+.0011,0,w+.048,l+.048,1,white,'placeAO'+name,0,-PI/2)
   if(name.startsWith('kitchen')||name==='thor')worktop(i,w,oak)
   if(name==='linden'){
    box(0,.024,.69,w+.06,.009,1.018,0xbfaa90,'linen')
    box(0,.031,.69,w+.046,.007,1.004,0xf9f5ea,'loom')
   }
   if(['study','opera','garden','fjord'].includes(name)){
    const y=name==='opera'?1.31:name==='garden'?1.352:1.255
    const n=name==='fjord'?19:name==='garden'?2:5
    const span=(w-.015)/n
    for(let j=0;j<n;j++)box((j+.5-n/2)*span,(y+.61)/2,-l/2+.022,span-.006,y-.61,.039,oak,'wood')
    box(0,y,-l/2+.025,w,.024,.062,oak,'wood')
    box(0,y+.013,-l/2+.024,w-.04,.004,.013,0xffdfb4,'light')
   }
  }
  // Furniture and fitted accessories share the same local dimensions.
  turn=offsetZ=0;offsetX=layouts[i].x;localZ=layouts[i].s
  const profileRug={"1-s":[4.917,14.95,1.65,2.151],"1-t":[8.016,13.484,1.912,3.194],"5-t":[7.839,4.264,1.847,2.801],"7-b":[3.031,8.87,2.506,2.418],"7-l":[7.172,3.078,2.399,2.29]}[key]
  if(profileRug){
   const [x,z,w,d]=profileRug
   box(x,.022,z,w,.009,d,0xb29e8b,'linen')
   box(x,.03,z,w-.024,.008,d-.024,0xffffff,'loom')
   for(const [name,u,v,dir,W,H,L,y] of items){
    const x=u-offsetX,z=v*localZ
    if(name.startsWith('night')||name==='cupidon'){
     suiteFabrics()
     const t=y+H
     cyl(x,t+.005,z,.128,.01,0xa08a65,'brass')
     part('turnedClay',x,t+.116,z,.153,.218,.153,i===1?0x94aaa2:0xdbcec0,'porcelain')
     cyl(x,t+.237,z,.038,.054,0xa8805d,'brass')
     part('paperShade',x,t+.323,z,.245,.177,.245,0xffefd8,'lampLinen')
     cyl(x,t+.241,z,.173,.008,0xffdfae,'light')
    }
    if(['junior','single','garden','apricot','terrace','club7'].includes(name))shadow(x,z,(dir%2?W:L)+.49,(dir%2?L:W)+.47,.035)
   }
  }
  if(key==='3-l'){
   offsetX+=7.517
   offsetZ=5.668
   turn=0;localZ=1
   box(0,1.357,0,1.371,.838,.045,0x232021)
   box(0,1.357,.023,1.352,.818,.006,white,'screenIdle')
   box(.636,.947,.026,.006,.003,.001,0xf39267,'light')
  }
  turn=offsetX=offsetZ=0;localZ=1

  if(renderer.isWebGLRenderer)finishingTouches(key,meshes)
  flush()
  const group=parent.children
  parent=save;turn=offsetX=offsetZ=0;localZ=1
  for(const m of group){
   m.userData.room=key
   if(m.material.transparent)m.castShadow=false
  }
  return group
 }
 // One design per living room. Bedrooms pair cut pile with woven wool.
 async function woven(key){
  const slot={'1-c':7,'1-s':4,'1-t':2,'2-l':1,'3-k':0,'3-l':5,'4-c':8,'5-l':3,'7-l':6}[key]
  if(store.headless)return mats.loom
  try{
   return await store.share('rug-'+key,async()=>{
    const image=slot===undefined?null:await store.share('urban-'+slot,async()=>{
     const sheet=new Image();sheet.src='gallery/cells/urban'+slot+'.jpg';await sheet.decode();return sheet
    })
    const map=canvas(512,512,(ctx,w,h)=>{
     if(image){
      // The retained JPEG MCU margin surrounds the 418 px original cell.
      const a=418,x=slot%3*a%16,y=Math.floor(slot/3)*a%16
      ctx.drawImage(image,x+4,y+4,a-8,a-8,0,0,w,h)
      return
     }
     const i=Number(key[0]),n=key==='5-t'?8:i
     ctx.fillStyle=['#ede2d0','#c1b8a8','#a7a7a2','#dfcbbd','#e3dbc9','#b6a195','#cac6ae','#dacabb','#879297'][n]
     ctx.fillRect(0,0,w,h)
     ctx.fillStyle='#f8f3e477'
     if(n===1||n===5)for(let q of [16,22,30,469,477,488])ctx.fillRect(0,q,w,n===1?2:5)
     if(n===2||n===8)for(let q=5;q<w;q+=n===8?56:93){
      ctx.fillRect(q,0,2,h);ctx.fillRect(0,q,w,2)
     }
     if(n===3||n===7){
      ctx.strokeStyle='#f9eedd97';ctx.lineWidth=n===3?8:19
      for(let j=0;j<4;j++){
       ctx.beginPath();ctx.arc(20,n===3?4:h,275+j*35,0,2*PI);ctx.stroke()
      }
     }
     if(n===4||n===6)for(let j=0;j<14;j++)ctx.fillRect(j*50+4,0,n===4?1:16,h)
     let seed=141+n
     for(let j=0;j<512;j++){
      ctx.fillStyle=j%3?'#faf3de16':'#281d1021'
      ctx.fillRect(j,0,1,h);ctx.fillRect(0,j,w,1)
      for(let q=0;q<224;q++){
       seed=(Math.imul(seed,1664525)+1013904223)>>>0
       ctx.fillStyle=seed&1024?'#fff9e239':'#38281921'
       ctx.fillRect(seed%512,j,1+(seed>>9&3),1)
      }
     }
    })
    map.anisotropy=6
    if(slot===3||slot===6){map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.repeat.set(slot===3?5:3,slot===3?5:3)}
    else map.wrapS=map.wrapT=T.ClampToEdgeWrapping
    const pile=store.gpu?await store.share('rug-pile',async()=>{
     const t=await new T.TextureLoader().loadAsync('furniture/boucle-nor_gl.jpg')
     t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,2);t.anisotropy=4
     return t
    }):null
    return new T.MeshStandardMaterial({map,roughness:.94,normalMap:pile,normalScale:new T.Vector2(.41,.41)})
   })
  }catch{return mats.loom}
 }
 // The place settings are measured relative to the top of the work surface.
 function worktop(i,w,oak){
  if(!i)return
  const tall=[1,4,5].includes(i),top=tall?.900:.901
  const stone=i===5?0x44494c:0xf0e9db,metal=i===3?0xbe915d:0x615d55
  if(tall)box(w*.1,1.524,-.216,w*.78,.009,.032,0xffebbd,'light')
  if([1,3,7].includes(i)){
   const u=i===1?.21*w:-.159*w
   part('soft',u,top+.149,-.214,.222,.294,.023,oak,'wood')
   part('soft',u-.043,top+.307,-.214,.055,.098,.021,oak,'wood')
   cyl(u-.043,top+.332,-.201,.014,.003,0x45352a,'plain',.014,PI/2)
   for(let j=0;j<2;j++){
    const q=u+.018+j*.081,H=j?.12:.174
    shadow(q,-.104,.132,.116,top+.0012)
    cyl(q,top+H+.003,-.104,.074,.004,0x735944)
    part('ring',q,top+H+.01,-.104,.075,.075,.019,metal,'brass',0,PI/2)
    cyl(q,top+H/2,-.104,.073,H,stone,'porcelain')
    cyl(q,top+H+.006,-.104,.077,.014,oak,'wood')
   }
  }
  if(i===3||i===5){
   const m=i===5?.159*w:.032*w,v=.111
   shadow(m,v,.348,.341,top+.0013)
   cyl(m,top+.006,v,.231,.011,oak,'wood')
   part('baSink',m,top+.012,v,.202,.073,.202,stone,'porcelain')
   cyl(m,top+.069,v,.183,.003,i===5?0xa16b37:0xba512a)
   for(let q=0;q<13;q++){
    const a=q*2.399,r=.016+.0045*q,c=m+r*cos(a),d=v+r*sin(a)
    if(q%3)ball(c,top+.072,d,.015,.004,.007,0x547532,a)
    else part('soft',c,top+.074,d,.018,.01,.017,0xe2ae67,'plain',a)
   }
   ball(m-.15,top+.006,v+.061,.034,.009,.054,0xcbc4ab)
   box(m-.15,top+.006,v-.027,.01,.006,.146,metal,'brass')
  }
  if(i===2||i===5){
   const u=i===2?-.22:.11
   shadow(u,-.014,.357,.384,top+.0012)
   part('soft',u,top+.144,-.081,.213,.279,.219,metal,'chrome')
   part('soft',u,top+.188,.056,.194,.154,.137,metal,'plain')
   for(let j of [-1,1]){
    cyl(u+j*.045,top+.201,.129,.039,.018,0x9c9289,'chrome',.039,PI/2)
    box(u+j*.044,top+.203,.141,.004,.014,.003,0xffe5c1,'light')
   }
   box(u,top+.015,.066,.201,.026,.14,0x383936)
   for(let q=-5;q<=5;q++)box(u+q*.016,top+.029,.074,.007,.003,.117,0xabaca8,'chrome')
   cyl(u,top+.109,.07,.062,.027,0x767571,'chrome')
   chinaCup(u,top+.03,.071,1,0xfffbf6,true)
  }
  if(i===4||i===6||i===7){
   const u=i===6?-.306:.189
   const clay=i===7?0x725040:0xb5ada2
   part('turnedClay',u,top+.092,-.142,.132,.184,.132,clay,'porcelain')
   for(let n=0;n<6;n++){
    const a=n*2.4,dy=.18+.037*sin(a),tilt=.41+.18*cos(n)
    part('limb',u+.5*dy*sin(a)*sin(tilt),top+.142+dy*.5*cos(tilt),-.142+.5*dy*cos(a)*sin(tilt),.003,dy,.003,0x686850,'plain',a,tilt)
    for(let j=0;j<3;j++){
     const h=dy*(.61+.23*j)
     part('dineLeaf',u+h*sin(a)*sin(tilt),top+.142+h*cos(tilt),-.142+h*cos(a)*sin(tilt),.041,.086,.01,j%2?0x738060:0x536949,'plain',a,tilt+.66*j)
    }
   }
   if(i===6)for(let n=0;n<3;n++)part('dinePlate',.092,top+.012*n,.043,.233,.031,.233,stone,'porcelain')
   shadow(u,-.142,.174,.163,top+.0014)
   if(i===4){
    shadow(u+.174,.068,.159,.147,top+.001)
    chinaCup(u+.174,top,.068,1,stone,true)
   }
  }
 }


 // Keep the sockets, rims, glow and light controls of the original lamps.
 // The profile is specified in local radius and height, before instancing.
 function bedsideShapes(key){
  const apartment=Number(key[0])
  if(apartment>0&&'lck'.includes(key[2])){
   const fixtures=Object.create(geo)
   const shades=[
    null,
    [[.389,-.49],[.43,-.41],[.35,.34],[.174,.44]],
    [[.4,-.48],[.492,-.25],[.467,-.07],[.32,.14],[.169,.441]],
    [[.394,-.47],[.484,-.412],[.50,-.28],[.416,-.177],[.285,.011],[.214,.226],[.169,.45]],
    [[.39,-.46],[.532,-.35],[.54,-.32],[.282,-.09],[.282,.31],[.166,.45]],
    [[.394,-.44],[.416,-.41],[.407,.24],[.37,.33],[.169,.43]],
    [[.397,-.46],[.48,-.36],[.516,-.25],[.47,-.13],[.504,-.1],[.45,.04],[.467,.076],[.383,.205],[.411,.227],[.288,.35],[.166,.45]],
    [[.391,-.46],[.466,-.322],[.463,-.211],[.392,-.088],[.31,.203],[.17,.455]]
   ][apartment]
   const profile=new T.LatheGeometry(shades.map(([r,h])=>new T.Vector2(r,h)),80)
   if([1,5,7].includes(apartment)){
    const pos=profile.attributes.position
    for(let j=0;j<pos.count;j++){
     const a=j%81%2?1.028:.981
     pos.setXYZ(j,pos.getX(j)*a,pos.getY(j),pos.getZ(j)*a)
    }
    profile.computeVertexNormals()
   }
   fixtures.paperShade=profile
   return fixtures
  }

  if(!['1-b','2-b','3-b','4-b','5-b','6-b','7-b'].includes(key))return geo
  const i=Number(key[0])
  const profile=[
   [[.34,-.5],[.38,-.46],[.38,.30],[.35,.36],[.16,.39],[.15,.5]],
   [[.37,-.5],[.4,-.44],[.26,-.37],[.19,-.34],[.42,-.18],[.49,-.02],[.46,.14],[.37,.25],[.16,.32],[.15,.5]],
   [[.32,-.5],[.35,-.47],[.26,-.43],[.13,-.38],[.27,-.35],[.33,-.28],[.35,-.18],[.28,-.07],[.15,0],[.24,.03],[.28,.1],[.24,.17],[.12,.23],[.12,.5]],
   [[.32,-.5],[.4,-.46],[.43,-.4],[.43,-.11],[.39,-.07],[.23,-.04],[.17,.02],[.17,.5]]
  ][(i-1)%4]
  const turnedClay=new T.LatheGeometry([[0,-.5],...profile,[0,.5]].map(([r,y])=>new T.Vector2(r,y)),i===1||i===6?10:40)
  const shapes=Object.create(geo)
  shapes.turnedClay=turnedClay
  if([2,3,7].includes(i)){
   const radius=i===3?.054:.028
   const shade=new T.LatheGeometry([[.493,-.5],[.49,-.45],[.395,.45],[.394,.5]].map(([r,y])=>new T.Vector2(r,y)),96)
   const pos=shade.attributes.position
   for(let n=0;n<pos.count;n++){
    const f=n%2?1-radius:1+radius
    pos.setXYZ(n,pos.getX(n)*f,pos.getY(n),pos.getZ(n)*f)
   }
   shade.computeVertexNormals()
   shapes.suiteLamp=shade
  }
  return shapes
 }
 // Stream each room once. Attach its instances to a floor only when it
 // enters the visible three-storey stack. Retain level 1 for the atlas.
 const roomSets=[],attached=new WeakMap()
 const serviceMeshes=[]
 const suiteRoom=key=>['0-l','0-b','0-k'].includes(key)
 async function suiteServices(key){
  if(!suiteRoom(key))return sharedRoom(key)
  return store.share('services-'+key,async()=>{
   const meshes=await store.inject('A-2-1-'+key[2],{geo,finish:r=>roomFinish(key,r)})
   // A standard wardrobe replaces the suite's sliding one, matching the other flats.
   if(key==='0-b')meshes.push(...await collection(store,'0-bw'))
    await store.prime?.(meshes)
   for(const m of meshes){
    m.userData.room=key
    serviceMeshes.push(m)
    decor.children[0].add(m)
   }
   roomVersion++;doorRevision++;syncHome()
   shadowDue=performance.now()+180
  })
 }
 let shadowDue=0
 function populateLevel(level,i){
  const start=attached.get(level)||0
  for(let j=start;j<roomSets.length;j++)for(const m of roomSets[j]){
   const instance=m.clone()
   instance.instanceMatrix=m.instanceMatrix;instance.instanceColor=m.instanceColor
   if(i===0&&(instance.userData.classic||suiteRoom(m.userData.room)))classic.push(instance)
   level.add(instance)
  }
  attached.set(level,roomSets.length)
 }
 async function sharedRoom(key){
  if(!sharedRooms.has(key))return
  return store.share('layout-'+key,async()=>{
   const decorTask=key==='2-d'?[]:store.inject(key,{geo:bedsideShapes(key),finish:r=>roomFinish(key,r)})
   const meshes=(await Promise.all([decorTask,collection(store,key)])).flat()
   meshes.push(...joinery(key),...await accessories(key,meshes))
   compressRoom(layouts[Number(key[0])],meshes)
   if(store.gpu)registerLamps(key,meshes)
   for(const m of meshes){
   if(suiteRoom(key))m.userData.room=key
   if(store.gpu&&m.material===mats.glow)m.material=roomGlow()
    if(store.gpu&&m.geometry===geo.box&&!m.userData.classic&&
      [mats.wood,mats.linen,mats.brass,mats.suiteOak,mats.plain,mats.porcelain,mats.chrome].includes(m.material)){
     m.geometry=geo.eased
    }
    if(m.material===mats.loom&&!store.headless&&key[0]!=='0')m.material=await woven(key)
    if(key.endsWith('-b')&&key[0]!=='0'&&m.material===mats.porcelain&&m.count===2){
     const glaze=new T.Color([0,0x536f67,0xeadfce,0x94afa7,0x413c35,0xd1b58a,0x476277,0xf1ecde][Number(key[0])])
     for(let j=0;j<m.count;j++)m.setColorAt(j,glaze)
    }
    const k=m.material.userData.photo
    if(k!==undefined)for(let i=0;i<m.count;i++){
     const t=m.instanceMatrix.array
     artSites.push({k,x:t[16*i+12],z:t[16*i+14],key})
    }
    flat.decor.add(m)
   }
   // Build the room's shader programs in the background before its furniture
   // joins a visible floor. Otherwise the first frame that draws it stops
   // to compile every new material at once.
   if(!store.headless)await store.primeRoom?.(meshes)
   // Floor copies share the immutable instance attributes, including those
   // introduced after landing in a second building or returning to a floor.
   if(!store.headless){
    roomSets.push(meshes)
    for(const [i,level] of decor.children.entries())if(!i||level.visible)populateLevel(level,i)
    artFloor=-1;roomVersion++;doorRevision++;syncHome()
    shadowDue=performance.now()+350
   }
  })
 }
 if(store.headless)await Promise.all([...sharedRooms].map(sharedRoom))


 let stair=new T.Group();parent=stair
 const run=3.5,startZ=-2.3,finishZ=startZ-run
 // Slim cylindrical hardware and a continuous sloping grip. All coordinates in
 // the stair group are local; the ten rise intervals match the walking ramp.
 function rail(x,y,z,X,Y,Z,d,c,m='plain'){
 let dx=X-x,dy=Y-y,dz=Z-z
 part('ghSpindle',(x+X)/2,(y+Y)/2,(z+Z)/2,d,hypot(dx,dy,dz),d,c,m,Math.atan2(dx,dz),Math.atan2(hypot(dx,dz),dy))
 }
 const riseStep=H/20,stepDepth=run/10,infill=0x4f473e,handwood=0x925f3e
 for(let s of [-1,1]){
 const begin=s<0?startZ:finishZ,base=s<0?0:H*.5
 // Continuous painted soffit, stone risers, protruding nosing and twin nonslip inserts.
 box(s*1.176,base+H*.25-.194,-4.05,2.27,.206,hypot(H/2,run),0xe2dacd,'plaster',0,-s*Math.atan(H/2/run))
 for(let j=0;j<10;j++){
 const y=(j+1)*riseStep+base,z=begin+s*(j+.5)*stepDepth,front=z-s*stepDepth*.5
 box(s*1.176,y-.146,z,2.266,.224,stepDepth+.011,0xe9e3d8,'stone')
 // Return the final tread into a rebated end cap beneath each landing.
 const last=j===9
 box(s*1.176,y-.019,z-s*(last?.020:.009),2.27,.038,stepDepth+(last?.007:.029),0xfff9f2,'marble')
 if(last){
  box(s*1.176,y-.021,z+s*(stepDepth/2-.002),2.27,.033,.077,0xe5d7c3,'stone')
  box(s*1.176,y-.0025,z+s*(stepDepth/2-.00825),2.27,.005,.0165,0xe9dfd2,'stone')
 }
 box(s*1.166,y-.046,front-s*.003,2.226,.019,.014,0x877564)
 box(s*1.166,y-.017,front-s*.025,2.247,.014,.004,0xd7bc8c,'brass')
 for(let q of [.022,.051])box(s*1.166,y+.001,front+s*q,2.106,.003,.011,0x897d71)
 // The side return keys 34 mm into the lining. Deep vertical overlaps
 // hide the sawtooth ends even at grazing angles.
 box(s*2.269,y-.002,z,.09,.294,stepDepth,0xb5a58f,'stone')
 box(s*2.264,y+.148,z,.094,.016,stepDepth,0xd2c3af,'stone')
 // Cast metal uprights sit on projecting plinths, with a slender parallel knee rail.
 for(let x of [.08,2.168]){
 rail(s*x,y,z,s*x,y+.856,z,.031,infill)
 rail(s*x,y,z,s*x,y+.039,z,.074,0x786145,'brass')
 rail(s*x,y+.791,z,s*x,y+.868,z,.042,0xc5a16c,'brass')
 }
 if(j%3===1){
 box(s*2.268,y+.238,z,.086,.11,.233,0x8d785d,'brass')
 box(s*2.225,y+.231,z,.008,.045,.169,0xffe3b0,'light')
 glow(s*2.212,y+.242,z,.55,.57,-s*PI/2,0,0xffaf55)
 glow(s*1.943,y+.008,z,.88,.37,0,-PI/2,0xe6a461)
 }
 }
 for(let x of [.08,2.168]){
 const xx=s*x,fy=base+.969,by=fy+H*.5,end=begin+s*run
 rail(xx,fy,begin,xx,by,end,.067,handwood)
 rail(xx,fy-.052,begin,xx,by-.052,end,.023,0xbc9357,'brass')
 for(let y of [.268,.468,.67])rail(xx,base+y,begin+s*.175,xx,base+H*.5+y,end-s*.175,.017,infill)
 // Smooth return at each rail end.
 for(let j of [-1,1]){
 let y=j<0?fy:by,z=j<0?begin:end
 rail(xx,y,z,xx,y,z+j*s*.086,.067,handwood)
 rail(xx,y,z+j*s*.086,xx,y-.12,z+j*s*.086,.063,handwood)
 ball(xx,y,z+j*s*.086,.067,.067,.067,handwood)
 rail(xx,y-.141,z+j*s*.086,xx,y-.119,z+j*s*.086,.066,0xb39068,'brass')
 }
 }
 }
 box(0,H/2-.108,-7.61,4.66,.216,3.62,white,'marble')
 box(0,H/2+.061,-9.237,4.58,.122,.052,0xada08d,'stone')
 for(let s of [-1,1]){
 // The structural shaft wall is shared with the hall.
 box(s*2.269,H/2+.072,-7.53,.09,.144,3.46,0xb5a58f,'stone')
 box(s*2.264,H/2+.148,-7.53,.094,.016,3.46,0xd2c3af,'stone')
 box(s*1.78,H/2+1.543,-9.211,.512,3.08,.097,white,'ghEmperador')
 for(let t of [-1,1])box(s*1.78+t*.258,H/2+1.543,-9.176,.024,3.08,.017,0xffe5be,'light')
 cyl(s*1.78,H/2+1.62,-9.086,.096,.38,0xbc915c,'brass')
 for(let t of [-1,1]){
 cyl(s*1.78,H/2+1.62+t*.195,-9.086,.088,.019,0xffdfb0,'light')
 part('plane',s*1.78,H/2+1.62+t*.72,-9.139,1.16,1.12,1,0xf5b565,'ghWash',0,0,t>0?PI:0)
 }
 box(s*.525,H/2+1.64,-9.207,.973,1.31,.089,0x846648,'brass')
 box(s*.525,H/2+1.64,-9.155,.942,1.284,.018,0xfff4df)
 box(s*.525,H/2+1.64,-9.138,.806,1.136,.018,white,print(s<0?12:15,.806/1.136))
 }
 flush(false)
 for(let mesh of stair.children)if(mesh.geometry===geo.box)mesh.castShadow=true
 // Central stairwell, intermediate landings and roof
 let furnished=true,focus=-1,floorIndex=0,doorRevision=0,doorList=[],levelSigns=new T.Group()
 let slideRevision=0
 // Immutable instancing buffers remain shared across repeated landings and layouts.
 function copyLevel(src){
 const copy=src.clone()
 copy.children.forEach((mesh,i)=>{
  if(!mesh.isInstancedMesh)return
  mesh.instanceMatrix=src.children[i].instanceMatrix
  mesh.instanceColor=src.children[i].instanceColor
 })
 return copy
 }
 const fix=new T.Group(),decor=new T.Group(),stairs=new T.Group()
 for(let i=0;i<16;i++){
 if(i>0){
 let g=copyLevel(flat.base);g.position.y=H*i;g.visible=false;fix.add(g)
 let d=copyLevel(flat.decor);d.position.y=H*i;d.visible=false;decor.add(d)
 }
 if(i>=2&&i<15){let g=copyLevel(stair);g.position.y=i*H;stairs.add(g)}
 }
 const fixedWings=[]
 for(let r of roots){
 const lobbyCopy=copyLevel(lobby.base)
 r.add(lobbyCopy);parent=r
 fixedWings.push(lobbyCopy)
 // The street view, main camera, shadows and reflection cameras see the same first flights.
 for(let i=0;i<2;i++){
  let g=copyLevel(stair);g.name='entry-flight-'+i;g.position.y=i*H;r.add(g);fixedWings.push(g)
 }

 // An opening in each slab connects one landing to the next.
 box(0,3.128,3.66,37,.21,11.9,ivory)
 for(let s of [-1,1])box(s*10.42,3.128,-5.91,16.13,.21,7.2,ivory)
 // Finish the floor beneath the first flight and its guard.
 box(0,-.106,-5.86,4.66,.212,7.12,white,'marble')
 landingGuard(1.14)
 box(-1.139,2.79,-2.423,2.19,.442,.127,0x57412f)
 box(-1.139,2.79,-2.357,2.142,.407,.019,0xcfa976,'brass')
 sign('GOLDEN HOUSE',-1.139,2.79,-2.338,2.104,.371,0,'#493728','#fff4dd')
 sign('1',1.91,2.61,1.215,.295,.182,PI,'#292824')
 flush(false)
 for(let mesh of r.children)if(mesh.geometry===geo.box&&mesh.material===mats.plain)mesh.castShadow=true
 }
 // Static, opaque components of the ground floors and first flights
 // share geometry and material across all four wings. Submit each in one
 // draw with precomputed world transforms. Transparent sort order, sliding
 // doors, the active flat and per-building room selectors remain separate.
 const streetDraws=[],localDraws=[],turned=[],wingRanges=new WeakMap(),streetSections=[]
 let reduced=false
 function distantProps(){
  // Conservative distance to the closest ground floor shell. Revert to
  // the full cross sections well before approaching a shop or vestibule.
  const {x,y,z}=camera.position
  let distance=Infinity
  for(let i=0;i<blocks.length;i++){
   const [u,v]=local(x,z,i)
   distance=min(distance,Math.hypot(max(0,abs(u)-18.8),max(0,abs(v)-10.65),max(0,y-H)))
  }
  const far=distance>(reduced?10:12)
  if(far===reduced)return
  reduced=far
  for(const [mesh,near,distant] of turned)mesh.geometry=far?distant:near
 }
 let streetActive=false
 function wingBatches(){
  // The individual originals have tighter bounds for indoor portal clipping.
  // On a balcony the view spans several other wings. Their repeated
  // interiors and cladding can share the street's world-space draws.
  const grouped=!parked&&!clashing.size&&(focus<0||floorIndex>0&&abs(local(pos.x,pos.z,focus)[1])>7.8)
  if(grouped)distantProps()
  if(streetActive===grouped)return
  streetActive=grouped
  for(const mesh of streetDraws)mesh.visible=grouped
  for(const mesh of localDraws)mesh.visible=!grouped
 }
 if(solarRig){
  const batches=new Map(),matrix=new T.Matrix4(),color=new T.Color()
  // Original profile, UVs, normals, position and material in each case.
  const remote=new Map()
  for(const g of [geo.dinePlate,geo.dineCup,geo.dineBottle,geo.dineTin,geo.dineEdge])if(g){
   const {points,segments,phiStart,phiLength}=g.parameters
   remote.set(g,new T.LatheGeometry(points,max(6,Math.ceil(segments*.32)),phiStart,phiLength))
  }
  remote.set(geo.ring,new T.TorusGeometry(.5,.032,5,24))
  remote.set(geo.oval,new T.SphereGeometry(.5,8,6))
  remote.set(geo.tube,new T.CylinderGeometry(.5,.5,1,10))
  // Subsample the original bent leaves in the indoor planters.
  for(const [g,w,h,dx,dy] of [[geo.ghLeaf,6,8,3,2],[geo.dineLeaf,12,9,2,3]])if(g){
   const indices=[],far=g.clone()
   for(let x=0;x<w;x+=dx)for(let y=0;y<h;y+=dy){
    const a=y*(w+1)+x,b=a+dy*(w+1)
    if(g===geo.ghLeaf||y)indices.push(a,b,a+dx)
    if(g===geo.ghLeaf||y+dy<h)indices.push(b,b+dx,a+dx)
   }
   far.setIndex(indices)
   remote.set(g,far)
  }
  for(const r of roots)r.updateMatrixWorld(true)
  for(const group of fixedWings.concat(roots,scene))for(const mesh of group.children){
   const m=mesh.material
   if(!mesh.isInstancedMesh||!mesh.instanceColor||!mesh.visible||m===mats.herbage||m.transparent||m.isShaderMaterial||
      (m.userData.foliage&&group!==scene)||mesh.userData.classic||!m.depthWrite||mesh.onBeforeRender!==T.Object3D.prototype.onBeforeRender)continue
   const key=[group===scene,m.id,mesh.geometry.id,mesh.castShadow,mesh.receiveShadow,mesh.renderOrder].join('/')
   if(!batches.has(key))batches.set(key,[])
   batches.get(key).push(mesh)
  }
  const pieceBounds=new T.Box3()
  for(const list of batches.values()){
   if(list.length<2)continue
   const first=list[0],length=list.reduce((n,m)=>n+m.count,0)
   const batch=new T.InstancedMesh(first.geometry,first.material,length)
   batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;batch.renderOrder=first.renderOrder
   // Keep each opaque draw in its original order. Bounds for short runs of
   // instances allow a window view to skip entire wings and hidden storeys.
   const ranges=[],shape=first.geometry
   if(!shape.boundingBox)shape.computeBoundingBox()
   const step=(shape.index?.count??shape.attributes.position.count)>300?16:64
   let index=0
   for(const m of list){
    const start=index,local=[]
    for(let k=0;k<m.count;k++){
     m.getMatrixAt(k,matrix);m.getColorAt(k,color)
     batch.setMatrixAt(index,matrix.premultiply(m.matrixWorld));batch.setColorAt(index++,color)
     if(k%step===0)local.push({start:k,size:0,box:new T.Box3()})
     const range=local[local.length-1]
     range.size++
     range.box.union(pieceBounds.copy(shape.boundingBox).applyMatrix4(matrix))
    }
    for(const r of local){
     r.box.expandByScalar(.26)
     ranges.push({start:start+r.start,size:r.size,box:r.box})
    }
    if(local.length>3)wingRanges.set(m,local)
    localDraws.push(m)
   }
   if(ranges.length>1){
    wingRanges.set(batch,ranges)
     streetSections.push({mesh:batch,groups:ranges.map(r=>({start:r.start,size:r.size,world:r.box,near:true,hit:0,keep:false}))})
   }
   batch.computeBoundingBox()
   batch.boundingSphere=batch.boundingBox.getBoundingSphere(new T.Sphere())
   batch.name='Shared wing trim'
   if(first.parent!==scene&&remote.has(first.geometry))
    turned.push([batch,first.geometry,remote.get(first.geometry)])
   if(first.material.userData.foliage)batch.boundingSphere.radius+=.19
   batch.visible=false;streetDraws.push(batch);scene.add(batch)
  }
 }
 function landingGuard(x){
 for(let j=0;j<17;j++){
 let u=x+(j-8)*.133
 rail(u,0,-2.24,u,1.006,-2.24,j%4?.015:.04,infill)
 if(j%4===0)rail(u,0,-2.24,u,.064,-2.24,.069,0xc19865,'brass')
 }
 box(x,.102,-2.24,2.148,.026,.041,infill)
 rail(x-1.089,1.005,-2.24,x+1.089,1.005,-2.24,.066,handwood)
 }
 parent=fix.children[top-1];landingGuard(-1.14);flush(false)
 parent=levelSigns
 // The optional long-passage comparison uses the old inner door positions.
 function entranceDoor(p,i){
  const [ux,uz]=p.units,[a,,c]=p.rooms[0].bounds,x=p.x+p.entry
  if(!hallDoors||!(p.threshold>1.35))return {x,z:p.s*1.34,turn:0,sx:1,sz:1,dx:1.09,dz:0,ux:1,uz:1,deep:false,inPassage:()=>false}
  if(i===7){
   // Flat 8 is entered sideways, through the wall of its passage.
   const clear=(1.079-.043)*p.calibration[1]-.012,depth=1.34+(4.523-1.34)*p.scale[1]
   return {x:p.x+a,z:p.s*depth,turn:p.s*PI/2,sx:clear/1.043*uz,sz:ux,dx:0,dz:-p.s*(clear+.05)*uz,ux,uz,deep:true,side:true,
    inPassage:(u,w)=>u-p.x<a+.06&&w*p.s<p.threshold+.06}
  }
  const clear=(1.155-.043)*p.calibration[0]-.012,way=c-p.entry>=p.entry-a?1:-1
  return {x,z:p.s*p.threshold,turn:0,sx:clear/1.043*ux,sz:uz,dx:way*(clear+.05)*ux,dz:0,ux,uz,deep:true,side:false,
   inPassage:(u,w)=>w*p.s<p.threshold+.06}
 }
 for(let [i,p] of layouts.entries()){
 const hang=entranceDoor(p,i)
 let x=hang.x,z=hang.z
 let door=new T.Group();parent=door
 box(0,1.134,0,1.043,2.216,.078,0x654a38)
 // Deep, continuous grain, narrow shadow reveals and brass detailing on both faces.
 for(let s of [-1,1]){
 let outside=s===-p.s,tint=outside?0xd9ba9f:0xffeddd
 box(0,1.134,s*.04,1.017,2.193,.012,tint,'ghWalnut')
 for(let j of [-1,1]){
 box(j*.428,1.134,s*.047,.014,2.073,.005,0x634831)
 box(j*.416,1.134,s*.048,.006,2.048,.006,0xc09d6f,'brass')
 box(0,1.134+j*1.035,s*.047,.86,.012,.006,0x876947)
 }
 box(0,.079,s*.048,.998,.055,.006,0x8e7150,'brass')
 for(let yy of [.69,1.603])box(0,yy,s*.047,.82,.007,.006,0x5c3d2a)
 // Viewer and a compact mortise lever on a two-finish back plate.
 cyl(0,1.52,s*.053,.032,.018,0xc89c61,'brass',.032,PI/2)
 cyl(0,1.52,s*.064,.017,.006,0x28201c,'plain',.017,PI/2)
 if(!hang.deep){
  // A flush brass pull clears the 70 mm half-depth of a sliding pocket.
  box(-.385,1.071,s*.05,.073,.245,.011,0xb9976c,'brass')
  box(-.385,1.071,s*.056,.052,.222,.005,0x40372f)
  box(-.403,1.071,s*.06,.012,.222,.007,0xdabb87,'brass')
  continue
 }
 box(-.385,1.071,s*.057,.073,.245,.018,0xb9976c,'brass')
 box(-.385,1.071,s*.068,.061,.231,.007,0x40372f)
 cyl(-.385,1.103,s*.082,.051,.03,0xdab67c,'brass',.051,PI/2)
 cyl(-.385,1.103,s*.109,.023,.033,0xba8756,'brass',.023,PI/2)
 cyl(-.324,1.103,s*.124,.024,.145,0xdabb87,'brass',.024,0,PI/2)
 cyl(-.385,1.007,s*.074,.024,.009,0xe7c397,'brass',.024,PI/2)
  for(let y of [.273,1.11,1.995]){
   cyl(.489,y,s*.048,.013,.089,0xbfa57c,'brass')
   box(.476,y,s*.05,.032,.064,.007,0xae8f67,'brass')
 }
 box(-.385,1.007,s*.079,.003,.016,.003,metal)
 }
 flush(false);door.position.set(x,0,z);door.rotation.y=hang.turn;door.scale.set(hang.sx,hang.deep?1:real.FIXED,hang.sz);door.userData.open=0
 levelSigns.add(door);doorList.push({door,...hang})
 }
 // Swap only the first residential copy, preserving every shared instance buffer.
 const classic=[...fix.children[0].children,...decor.children[0].children].filter(m=>m.userData.classic)
 const fixedSash=roots[0].children.find(m=>m.userData.classic)
 let home=null,seated=false,bedAssist=false,showed=false
 const special=()=>home&&focus===0&&floorIndex===1&&furnished
 const bedCollider=flat.objects.find(([x,z])=>abs(x+14.09)<.001&&abs(z-2.467)<.002)
 const suiteObjects=flat.objects.slice()
 // Sofa, console and travertine table in the furnished first apartment.
 const suiteMeasures=store.layout.measures.slice()
 for(const [i,rect] of [[7,[-13.375,7.577,.445,1.13]],[8,[-15.186,7.73,.16,.85]],[9,[-14.135,7.64,.31,.31]]]){
  const [x,z,w,d]=rect
  suiteObjects[i]=[...rect,true]
  suiteMeasures[i]=[suiteMeasures[i][0],x,z,w*2,d*2]
 }
 const overBed=(x,z)=>bedCollider&&abs(x-bedCollider[0])<bedCollider[2]+.215&&abs(z-bedCollider[1])<bedCollider[3]+.215
 const feet=()=>special()&&overBed(...local(pos.x,pos.z,0))?.667:0
 function syncHome(){
  home?.set(!!special(),!!(store.gpu&&focus===0&&floorIndex===1&&!requested&&!furnished))
  for(const mesh of classic)mesh.visible=!special()&&!home?.drapes
  fixedSash.visible=!home?.drapes
  for(const mesh of serviceMeshes)mesh.visible=!!special()
  if(!special()){seated=false;bedAssist=false}
 }
 function act(kind){
  if(!special())return
  if(kind==='jump'){
   if(feet()||hop||rise)return
   bedAssist=true;jump()
  }else if(kind==='sit'&&!hop&&!rise){
   stop();seated=true;yaw=PI/2;pitch=-.045;sound?.click?.(true,false,'sit')
  }else if(kind==='stand'){seated=false;pitch=-.15}
 }
 function syncLevel(b,k){
 if(b===focus&&k===floorIndex)return
 focus=b;floorIndex=k;syncHome();renderer.shadowMap.needsUpdate=true
 for(let g of [fix,decor,stairs,levelSigns]){g.removeFromParent();if(b>=0)roots[b].add(g)}
 if(b<0)return
 fix.children.forEach((g,i)=>{g.visible=abs(i+1-k)<=1;decor.children[i].visible=i+1===k;if(decor.children[i].visible&&!store.headless)populateLevel(decor.children[i],i)})
 stairs.children.forEach((g,i)=>g.visible=abs(i+2-k)<=2)
 levelSigns.visible=k>0
 while(levelSigns.children.length>8)levelSigns.remove(levelSigns.children[8])
 if(!k)return
 parent=levelSigns;levelSigns.position.y=k*H
 layouts.forEach(({x,s,entry},i)=>sign('№ '+((k-1)*8+i+1),x+entry,2.504,s*1.22,.6,.247,s>0?PI:0,'#43372a'))
 sign(''+(k+1),1.91,2.61,1.215,.295,.182,PI,'#292824')
 sign('ЭТАЖ '+(k+1),-2.264,1.76,-3.2,1.21,.31,PI/2)
 }
 // Illustrative basement sized to the block. Reuse one instanced fit-out per visit.
let parked=false
const garage=new T.Group(),basement=[]
{
 const saved={parent,colliders,localZ,offsetX,offsetZ,turn,seed}
 parent=garage;localZ=1;offsetX=offsetZ=turn=0;colliders=basement
 const grey=0xb8b7b2,black=0x353738,yellow=0xe7a43d,slab=renderer.isWebGLRenderer?'concrete':'stone'
 box(0,-.12,0,37,.24,19,0xdbdfe0,slab)
 box(0,3.46,0,37,.22,19,0x8d9093,slab)
 for(const side of [-1,1]){
  box(side*18.3,1.66,0,.22,3.34,19,0xd8d7d2,slab)
  box(0,1.66,side*9.28,36.6,3.34,.18,0xe3dfdb,slab)
  for(const [y,h,c] of [[.41,.82,0x616562],[.945,.104,yellow]]){
   box(0,y,side*9.176,36.5,h,.033,c)
   box(side*18.178,y,0,.03,h,18.4,c)
  }
  for(let j=-6;j<=6;j++){
   const x=2.76*j
   box(x,.002,side*6.01,.082,.004,4.92,0xf7f4ec)
   if(j<6){
    box(x+1.38,.002,side*3.56,2.76,.004,.077,0xf4f0e6)
    box(x+1.38,.072,side*8.1,1.7,.139,.16,black)
    for(let u of [-1,1])box(x+1.38+u*.51,.077,side*8.1,.384,.139,.166,yellow)
    hit(x+1.38,side*8.1,1.7,.166)
    sign('P  '+(201+j+6+(side>0?12:0)),x+1.38,1.68,side*9.17,1.29,.44,side>0?PI:0,'#333e40')
   }
  }
  for(let j=-2;j<=2;j++){
   const x=j*7.92,z=side*3.19
   box(x,1.668,z,.609,3.35,.66,0xd0ccc6,slab);hit(x,z,.68,.72)
   box(x,.378,z,.637,.756,.683,0x505452)
   for(let u of [-1,1]){
    box(x+u*.296,.555,z-side*.329,.083,1.11,.075,black)
    for(let h of [.24,.57,.9])box(x+u*.296,h,z-side*.329,.089,.17,.082,yellow)
    sign(String(203+j+(side>0?5:0)),x+u*.307,1.63,z,.551,.288,u*PI/2,'#d5d4cc','#303737')
   }
   box(x,3.146,z,.72,.41,11.87,0x92928d,slab)
   shadow(x,z,1.53,1.46,.007)
  }
  for(let x=-16;x<=16;x+=4){
   const z=side*1.88
   box(x,2.729,z,1.76,.098,.228,black)
   box(x,2.674,z,1.68,.024,.192,0xfff7df,'light')
   glow(x,2.65,z,2.56,.73,0,-PI/2,0xffd698)
   for(let u of [-1,1])cyl(x+.694*u,3.059,z,.018,.586,black)
   for(let z0 of [side*7.05,side*4.35])box(x,2.81,z0,1.36,.055,.109,0xfff6dd,'light')
   box(x,3.097,side*.373,.082,.462,1.05,0x57514b)
   box(x,2.83,side*.373,.118,.08,1.19,0xb6aea5,'chrome')
  }
  for(let j=0;j<4;j++){
   const z=side*(.24+j*.19),rad=j<2?.132:.082
   cyl(0,2.948,z,rad,36.4,j===0?0x813b2a:0x4d5051,'plain',rad,0,PI/2)
   for(let x=-17;x<18;x+=5.7)cyl(x,2.948,z,rad+.023,.113,0x949593,'chrome',rad+.023,0,PI/2)
  }
  box(0,2.942,side*5.12,36.4,.32,.77,0x8b9191,'chrome')
  for(let x=-17;x<=17;x+=2.25)box(x,2.941,side*5.12,.034,.346,.796,0x535459)
 }
 for(const x of [-13,-5,5,13]){
  box(x,.004,0,1.96,.004,.172,0xf6f5e6)
  for(let s of [-1,1])box(x-.71,.005,s*.218,.765,.006,.147,0xf6f5e6,'plain',s*.65)
 }
 // Compact saloon, profile sections with rounded shoulders and a glazed cabin.
 function shell(id,rings){
  const verts=[],indices=[]
  for(const [z,r,h,t] of rings){
   for(const [x,y] of [[-.82,0],[.82,0],[1,.24],[.98,.75],[.85,.954],[.58,1],[-.58,1],[-.85,.954],[-.98,.75],[-1,.24]])verts.push(r*x,h+t*y,z)
  }
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<10;i++){
   const a=j*10+i,b=j*10+(i+1)%10;indices.push(a,b,b+10,a,b+10,a+10)
  }
  const end=(rings.length-1)*10
  for(let i=1;i<9;i++)indices.push(0,i+1,i,end,end+i,end+i+1)
  const g=geo[id]=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals()
 }
 shell('sedan',[[-2.19,.69,.22,.39],[-2.04,.847,.194,.517],[-1.58,.903,.196,.604],[-.76,.897,.192,.69],[1.49,.906,.19,.742],[2.02,.891,.213,.635],[2.16,.747,.26,.525]])
 shell('carGlass',[[-1.09,.765,.774,.034],[-.407,.734,.798,.546],[.094,.716,.83,.587],[.86,.737,.862,.517],[1.63,.779,.868,.03]])
 for(const [j,k,tint] of [[-6,-1,0x49616a],[-2,1,0xd4cfbd],[3,-1,0x98a3aa],[5,1,0x5b605f]]){
  const x=j*2.76+1.38,z=k*5.895,rot=k===1?0:PI
  hit(x,z,1.99,4.46);shadow(x,z,3.33,6.7,.008)
  part('sedan',x,0,z,1,1,1,tint,'chrome',rot)
  part('carGlass',x,0,z,1,1,1,0x28333d,'chrome',rot)
  part('soft',x,1.391,z+k*.266,1.34,.079,1.36,tint,'chrome')
  for(const u of [-1,1]){
   for(const v of [-1,1]){
    const a=x+u*.855,b=z+k*v*1.372
    cyl(a,.323,b,.642,.185,0x262728,'plain',.642,0,PI/2)
    cyl(a+u*.093,.323,b,.434,.03,0xaaa8a2,'chrome',.434,0,PI/2)
    cyl(a+u*.117,.323,b,.321,.024,black,'plain',.321,0,PI/2)
    for(let i=0;i<6;i++)box(a+u*.132,.323,b,.022,.38,.035,grey,'chrome',0,PI*i/6)
   }
   box(x+u*.693,1.092,z+.19*k,.082,.499,.102,black)
   part('soft',x+u*.951,.934,z-k*.57,.217,.121,.178,tint,'chrome')
   part('soft',x+u*.571,.612,z-k*2.099,.376,.133,.102,0xe9e6d6,'chrome',u*k*.21)
   part('soft',x+u*.581,.665,z+k*2.085,.349,.129,.127,0xb33024,'plain')
  }
  box(x,.416,z-k*2.19,1.06,.19,.032,black)
  box(x,.432,z-k*2.215,.476,.105,.024,0xf2f0e7)
 }
 for(const u of [-1,1]){
  box(18.1,1.15,u*.51,.144,2.3,1.009,0xc9bbaa,'ghChampagne')
  box(18.02,1.204,u*1.077,.216,2.409,.135,0x544e43,'chrome')
 }
 box(18.01,2.33,0,.211,.12,2.23,black)
 sign('ЛИФТ   ↑',17.867,2.54,0,1.56,.35,-PI/2)
 sign('←   P     −1',-18.145,1.62,0,3.11,.712,PI/2)
 flush(false)
 garage.visible=false
 ;({parent,colliders,localZ,offsetX,offsetZ,turn,seed}=saved)
}

 const pos=new T.Vector3(),v=new T.Vector3(),keys={},joy={x:0,y:0}
 let yaw=0,pitch=0,playing=false,then=0,aim=null,stick=null,timer,first=true
 function say(s,delay=4500){clearTimeout(timer);$('prompt').textContent=s;timer=setTimeout(()=>$('prompt').textContent='',delay)}
 const local=(x,z,i)=>{let [a,b,r]=blocks[i];return [(x-a)*cos(r)-(z-b)*sin(r),(x-a)*sin(r)+(z-b)*cos(r)]}
 function world(x,z,i){let [a,b,r]=blocks[i];return [a+x*cos(r)+z*sin(r),b-x*sin(r)+z*cos(r)]}
 function checkHit(arr,x,z,canClimb=false){
 for(const item of arr){
  if(canClimb&&item===bedCollider)continue
  const [u,w,h,d]=item
  if(abs(x-u)<h+.204*(item[5]||1)&&abs(z-w)<d+.204*(item[6]||1))return true
 }
 return false
 }
 function test(x,z,y){
 if(parked){
  const [a,c]=local(x,z,focus)
  return abs(a)>17.67||abs(c)>8.88||checkHit(basement,a,c)?null:[focus,0,-4.1]
 }
 if(abs(x)>53.6||z>46.6||z< -46.6)return null
 let b=-1,X,Z
 for(let i=0;i<4;i++){
 let [u,w]=local(x,z,i)
 if(abs(abs(u)-2.86)<.43&&abs(w-10.25)<.94 || abs(abs(u)-2.3)<.41&&abs(w-10.69)<.41)return null
 if(abs(u)<18.94&&abs(w)<10.58){
 if(y>H*.8&&abs(w)>=9.12){
  const k=Math.round(y/H)
  if(k<1||k>top||abs(y-k*H)>.17||abs(w)>10.012)return null
  const p=layouts.find(p=>p.s*w>0&&openBay(p,u-p.x))
  if(!p)return null
  const [a,,c]=terrace(p).bounds
  if(u-p.x<a+.422||u-p.x>c-.422)return null
  if(k>=7&&abs(w)>9.414&&[3.46,10.1,17.83].some(X=>abs(abs(u)-X)<.452))return null
  if(furnished&&checkHit(flat.objects,u,w))return null
  return [i,k,k*H]
 }
 if(abs(u)>18.29||w< -9.22||w>9.18&&abs(u)>1.05)return null
 b=i;X=u;Z=w;break
 }
 }
 if(b===-1)return y>.15||checkHit(outside,x,z)?null:[-1,0,0]
 if(Z>9.12&&y>.3)return null
 let k=clamp(Math.round(y/H),0,top)
 if(abs(X)<2.33&&Z<startZ){
 if(abs(X)<.284&&Z>finishZ-.24||abs(X)>2.025||Z< -9.01)return null
 let t=clamp((startZ-Z)/run,0,1)
 let height=H*t*.5
 let landing=Z<=finishZ
 let up=X<0
 let yy=landing?(Math.floor(y/H)+.5)*H:up?Math.floor(y/H)*H+height:Math.ceil(y/H)*H-height
 if(abs(yy-y)>.19||yy<0||yy>H*top)return null
 return [b,clamp(Math.round(yy/H),0,top),yy]
 }
 if(abs(y-k*H)>.17)return null
 let data=k?flat:lobby
 const one=home&&b===0&&k===1&&furnished
 if(one&&home.blocked(X+18.5,Z))return null
 if(checkHit(data.obstacles,X,Z)||furnished&&checkHit(one?suiteObjects:data.objects,X,Z,one&&hop>=.665))return null
 if(one&&overBed(X,Z)&&Z<1.984)return null
 return [b,k,k*H]
 }
 function move(dx,dz){
 let times=Math.ceil(hypot(dx,dz)/.07)
 for(let j=0;j<times;j++){
 for(let axis of [0,1]){
 let x=pos.x+(axis?0:dx/times),z=pos.z+(axis?dz/times:0)
 let result=test(x,z,pos.y)
 if(result){pos.set(x,result[2],z);syncLevel(result[0],result[1])}
 }
 }
 }
 function state(){
 if(parked)return {b:focus,floor:0,apt:-1,roomKey:null,x:pos.x,z:pos.z,yaw,room:'Паркинг'}
 let apt=-1,roomKey=null,room='Двор',k=floorIndex
 if(focus>=0){
 let [u,w]=local(pos.x,pos.z,focus)
 if(w< -2.3&&abs(u)<2.35)room='Лестница'
 else if(abs(u)<3||abs(w)<1.33)room=k?'Холл':'Вестибюль'
 else if(!k)room=u<0?'Кафе':'Магазин'
 else{
 apt=layouts.findIndex(p=>u>=p.x&&u<p.x+p.w&&w*p.s>0)
 if(apt>=0){
 let p=layouts[apt],x=u-p.x,z=abs(w)
 // The short return inside door 8 joins its foyer without another doorway.
 const foyer=apt===7&&real.flat(apt)?.t>WALL&&x<p.rooms[0].bounds[0]&&z>=real.flat(apt).t&&z<=p.threshold
 const here=foyer?p.rooms[0]:z>9.34&&openBay(p,x)?terrace(p):p.rooms.find(({bounds:[a,b,c,d]})=>x>=a&&x<=c&&z>=b&&z<=d)
 if(!here){apt=-1;room='Холл'}else{roomKey=here.id;room=here.name
 room='№ '+((k-1)*8+apt+1)+' · '+room}
 }
 }
 }else if(pos.z>20)room='Фруктовый сад'
 else if(hypot(pos.x+11,pos.z+6.5)<8)room='Детская площадка'
 else if(hypot(pos.x-14,pos.z+7)<8.5)room='Беседка'
 else if(hypot(pos.x,pos.z-1)<9.5)room='Фонтан'
 return {b:focus,floor:k+1,apt,roomKey,x:pos.x,z:pos.z,yaw,room}
 }
 function noteTarget(loc=state()){
  const {b,floor:f,apt:a,roomKey}=loc
  if(b<0||f<=1)return null
  const [X,Z]=local(pos.x,pos.z,b)
  const r=yaw-blocks[b][2]
  const here=roomKey==='j'?(a===5?'l':a===6?'b':'h'):roomKey
  let result=a<0?null:{a,b,f,id:here||'h'},best=.69
  for(const n of a<0?notes:layouts[a].notes){
   const p=layouts[n.a],x=X-p.x,z=Z*p.s
   if(a<0?n.from!==null||Math.abs(Z)>1.34:n.from!==roomKey)continue
   const dx=n.X-x,dz=n.Z-z,d=hypot(dx,dz)
   if(d>1.68||dx*n.nx+dz*n.nz>.02)continue
   const facing=-(dx*sin(r)+dz*cos(r)*p.s)/max(.001,d)
   const rank=facing-.135*d
   if(rank>best){result={a:n.a,b,f,id:n.id};best=rank}
  }
  return result
 }
 // Separate the interaction pivots from the mesh payloads. The root stays
 // attached to its own building, even when a request finishes after departure.
 const diningRooms=new Set(['0-k','1-c','2-k','3-k','3-l','4-c','5-k','6-k','7-k'])
 let homeTask=null,activeRoom='',retryAt=0,roomProbes,hinges=0
 let requested=true,activation=0
 const readyRooms=new Set()
 const scans=await modules.surfaceMaps(store,mats)
 const lighting=scene.userData.lighting={active:false}
 // Keep the same daylight slots while the pilot furnishings stream.
 // Adding two more lights on reveal would recompile every lit program.
 const lamps=new T.Group()
 if(store.gpu){
  lamps.visible=false
  lamps.position.set(-18.5,3.25,0)
  for(const [x,y,z,color,radius] of [[1.014,2.063,7.854,0xe3f2ff,4.28],[4.344,2.15,9.046,0xe0efff,4.3]]){
   const light=new T.PointLight(color,0,radius,1.7)
   light.position.set(x,y,z);lamps.add(light)
  }
  roots[0].add(lamps)
  lamps.children.forEach(real.follow)
 }
 // Seven warm fixture slots, always part of the light count on a residential
 // floor. The pilot flat drives them from its registered luminaires. In the
 // other flats they follow the current room's bedside, pendant, picture
 // and ceiling lamps, so those cast real light as they do in the pilot.
 // ?lamps=off restores the earlier behaviour (pilot only), for comparison.
 const lampsOff=new URLSearchParams(globalThis.location?.search||'').get('lamps')==='off'
 const lampSlots=store.gpu&&!lampsOff?Array.from({length:7},(_,i)=>{
  const p=new T.PointLight(0xffd6a4,0,3,1.9)
  p.name='fixture '+i;p.visible=false
  roots[0].add(p);real.follow(p)
  return p
 }):[]
 const roomLamps=new Map(),lampRig={key:'',fade:0,list:[]}
 // Table, floor, pendant and picture lamps are lit at golden hour and at
 // night only. Ceiling spots stay on: halls and bathrooms have no windows.
 const lampsOn={value:0}
 let roomGlowMaterial=null
 function roomGlow(){
  if(roomGlowMaterial)return roomGlowMaterial
  const source=mats.glow,m=roomGlowMaterial=source.clone()
  m.customProgramCacheKey=()=>source.customProgramCacheKey()+'-room'
  m.onBeforeCompile=function(shader,context){
   source.onBeforeCompile.call(this,shader,context)
   shader.uniforms.lampsOn=lampsOn
   // The soft spill of a lamp below the ceiling follows the lamp.
   shader.vertexShader='uniform float lampsOn;varying float spill;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    spill=1.;
    #ifdef USE_INSTANCING
     if(mod((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).y+.04,3.25)<2.6)spill=lampsOn;
    #endif`)
   shader.fragmentShader='varying float spill;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=spill;')
  }
  return m
 }
 function registerLamps(key,meshes){
  const list=[],shades=[],m4=new T.Matrix4(),box=new T.Box3(),size=new T.Vector3()
  for(const pass of [0,1])for(const m of meshes){
   if(!m.isInstancedMesh||m.material!==(pass?mats.light:mats.lampLinen))continue
   if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
   for(let j=0;j<m.count;j++){
    m.getMatrixAt(j,m4)
    box.copy(m.geometry.boundingBox).applyMatrix4(m4)
    const at=box.getCenter(new T.Vector3()),extent=box.getSize(size),span=max(extent.x,extent.y,extent.z)
    if(!pass){shades.push(at);list.push({at,watts:.119,range:1.97,warm:true});continue}
    // Skip the bulb inside a shade and standby indicators.
    if(span<.04||shades.some(s=>s.distanceTo(at)<.3)||list.some(l=>l.at.distanceTo(at)<.6))continue
    if(at.y>2.2&&extent.y<.05&&span>.3&&min(extent.x,extent.z)<.06)list.push({at:at.setY(at.y-.07),watts:.14,range:3.36,warm:true})
    else if(at.y>1.9)list.push({at:at.setY(at.y-.06),watts:at.y>2.2?.236:.27,range:at.y>2.2?2.77:2.28,warm:true})
    else if(at.y>.5)list.push({at,watts:.138,range:1.84,warm:true})
   }
  }
  roomLamps.set(key,list)
 }
 const lampSpot=new T.Vector3()
 function flatLamps(loc,dt){
  if(!lampSlots.length)return
  const level=focus>=0&&floorIndex>=1?decor.children[floorIndex-1]:null
  const lit=!!level
  for(const p of lampSlots)if(p.visible!==lit)p.visible=lit
  if(!lit||insidePilot(loc)){lampRig.key='';return}
  const id=loc.apt>=0?loc.apt+'-'+(loc.roomKey||'h'):''
  const key=id&&focus+'/'+floorIndex+'/'+id+'/'+(furnished?roomLamps.get(id)?.length||0:-1)
  if(key!==lampRig.key){
   lampRig.key=key;lampRig.fade=0
   const list=lampRig.list=[]
   if(id){
    if(furnished)list.push(...roomLamps.get(id)||[])
    const p=layouts[loc.apt]
    for(const [x,z] of p.rooms.find(r=>r.id===(loc.roomKey||'h'))?.lights||[])
     list.push({at:new T.Vector3(p.x+x,2.903,p.s*z),watts:.26,range:3.76})
    list.length=min(list.length,lampSlots.length)
    level.updateWorldMatrix(true,false)
    for(const [i,lamp] of list.entries()){
     const light=lampSlots[i]
     roots[0].worldToLocal(light.position.copy(lamp.at).applyMatrix4(level.matrixWorld))
     light.color.setHex(lamp.warm?0xffb777:0xffd4a4)
     light.distance=lamp.range
     light.intensity=0
     light.updateMatrixWorld(true)
    }
   }
   for(let i=list.length;i<lampSlots.length;i++)lampSlots[i].intensity=0
  }
  if(lampRig.fade<1||lampRig.climate!==climate){
   lampRig.fade=min(1,lampRig.fade+dt*2.6);lampRig.climate=climate
   const room=loc.roomKey||'h',gain=lampsOn.value*lampRig.fade*(climate===5?1.66:room==='b'||room==='t'||room==='s'?1.37:room==='l'||room==='c'?.75:1)
   for(const [i,lamp] of lampRig.list.entries())lampSlots[i].intensity=lamp.watts*gain
  }
 }
 let pilot=null
 function insidePilot(loc){return store.gpu&&focus===0&&floorIndex===1&&loc.apt===0}
 function prepareLighting(){
  return store.share('A-2-1',async()=>{
   const {bindLighting}=await import('./lighting.js?v=trace23w')
   pilot=await bindLighting({store,root:roots[0],base:fix.children[0],decor:decor.children[0],mats,settings:lighting,slots:lampSlots.length?lampSlots:null,
    changed(){doorRevision++;roomVersion++;shadowDue=performance.now()+180}})
   roots[0].traverse(o=>{if(o.isPointLight)real.follow(o)})
  })
 }
 if(store.gpu){
  const anisotropy=renderer.capabilities.getMaxAnisotropy()
  for(const id of ['parquet','wood','tile','marble','plaster','concrete','sandstone','stone','baRib','ghWash','ghMarquetry']){
   const mat=mats[id]
   for(const key of ['map','normalMap','roughnessMap','aoMap'])if(mat?.[key])mat[key].anisotropy=anisotropy
  }
 }
 let cells,field=()=>{},previous=''
 function fullTrees(){
  if(!previewTrees)return
  return store.share('trees',async()=>{
   const keys=['sprigs','botanical']
   const images=await Promise.all(keys.map(key=>atlas(key,false)))
   keys.forEach((key,i)=>assets[key]=images[i])
   for(const id of ['twig','sakura','reed','sage','tree','blossom','farTree','flower','bush','ficus']){
    if(!maps[id])continue
    const t=surface(id==='bush'?'flower':id)
    maps[id].image=t.image;maps[id].needsUpdate=true
   }
   previewTrees=false
  })
 }
 function ensureHome(){
  if(!homeTask)homeTask=Promise.all([import('./residence.js?v=render1'),store.manifest('suite')]).then(([{residence},catalog])=>
   residence({renderer,assets,mats,canvas,markEmitter,lamps,coatRoom:roomProbes?.coat,root:roots[0],camera,say,action:act,store,catalog,
    changed(load){
     doorRevision++
     if(load)shadowDue=performance.now()+180
     else{hinges++;renderer.shadowMap.needsUpdate=true}
    }})
  ).then(room=>{
   home=room;syncHome();doorRevision++;shadowDue=performance.now()+180
   return room
  }).catch(error=>{homeTask=null;throw error})
  return homeTask
 }
 function approach(loc,force=false){
  if(store.headless)return
  const key=[focus,floorIndex,parked,requested,loc.apt,loc.roomKey,Math.round(pos.x*5),Math.round(pos.z*5),Math.round(yaw*6)].join('/')
  if(!force&&key===previous)return
  previous=key
  const ticket=++activation
  activeRoom=loc.apt+'-'+loc.roomKey
  const pending=[]
  const nearFacade=focus>=0||blocks.some((_,i)=>{
   const [x,z]=local(pos.x,pos.z,i)
   return abs(x)<24&&abs(z)<17
  })
  // Upgrade exterior finishes only within reach of the facade detail.
  if(nearFacade&&!parked&&(focus<0||!floorIndex||'ov'.includes(loc.roomKey)))
   pending.push(scans.lime?.(),scans.limeDetail?.())
  const nearStone=nearFacade&&(floorIndex===0||loc.apt<0||['a','u','o','v'].includes(loc.roomKey))
  pending.push(nearStone?scans.veins?.():scans.veinsPreview?.())
  if(focus<0){
   pending.push(scans.lime?.(),scans.bench?.())
   const byMasonry=nearFacade||hypot(pos.x,pos.z-1)<8
   pending.push(fullTrees(),nearFacade?scans.facade?.():scans.facadePreview?.(),scans.pave?.(),byMasonry?scans.cement?.():scans.cementPreview?.())
   if(hypot(pos.x-14,pos.z+6)<11)pending.push(scans.timber?.())
   if(abs(pos.x)>28||abs(pos.z)>25)pending.push(scans.bitumenPreview?.())
  }else if(!floorIndex&&!parked){
   // Interior landings need stone, with exterior paving on the way out.
   const [,depth]=local(pos.x,pos.z,focus)
   pending.push(fullTrees(),scans.facade?.(),scans.cement?.(),scans.trunkOutside?.())
   if(abs(depth)>9.25)pending.push(scans.pave?.())
  }else if(!parked){
   pending.push(scans.cementPreview?.())
   const [,depth]=local(pos.x,pos.z,focus)
   // Retain complete foliage and bark on approach to the window.
   if(abs(depth)>7.94||'ov'.includes(loc.roomKey))pending.push(fullTrees(),scans.facade?.(),scans.trunkOutside?.())
  }
  if(parked)pending.push(scans.garage?.())
  else if(focus<0){
   const treeDistance=min(...treeSites.map(([x,z])=>hypot(pos.x-x,pos.z-z)))
   pending.push(treeDistance<3.4?scans.trunk?.():treeDistance<6.1?scans.trunkOutside?.():scans.trunkWindow?.())
   if(abs(pos.x)>46||abs(pos.z)>44)pending.push(scans.bitumen?.())
  }else{
   if(floorIndex>0){
    if(loc.apt>=0){
     pending.push(scans.parquet?.(),insidePilot(loc)?prepareLighting():field(),cells?.(loc.apt,insidePilot(loc)))
    }else{
     const [u,v]=local(pos.x,pos.z,focus)
     for(const [i,p] of layouts.entries()){
      if(hypot(p.x+p.entry-u,p.s*1.34-v)<2.48)pending.push(cells?.(i,focus===0&&floorIndex===1&&i===0),scans.parquet?.(),field())
     }
    }
    if(!requested&&insidePilot(loc)&&loc.roomKey==='l'&&!home?.drapes)
     pending.push(store.share('empty-drapes',async()=>{
      await (await ensureHome()).load('d')
      syncHome();renderer.shadowMap.needsUpdate=true
     }))
    if(requested){
     const [u,v]=local(pos.x,pos.z,focus)
     const dir=yaw-blocks[focus][2]
     const dx=-sin(dir),dz=-cos(dir)
     const rooms=new Set(),closeRooms=new Set([activeRoom])
     if(loc.apt<0){
      for(const [i,p] of layouts.entries()){
       const x=p.x+p.entry-u,z=p.s*1.34-v
       if(hypot(x,z)<1.88&&dx*x+dz*z>0)rooms.add(i+'-h')
      }
     }else{
      const p=layouts[loc.apt],here=loc.roomKey||'h'
      rooms.add(loc.apt+'-'+here)
      // Only pass an actual doorway. Nearby rooms behind solid partitions
      // do not share a load radius. Glazed and open connections see farther.
      for(const [a,b,at,width=.99,type] of p.gates){
       if(here!==a&&here!==b)continue
       const next=here===a?b:a
       const [x0,z0,x1,z1]=p.rooms.find(r=>r.id===a).bounds
       const [X0,Z0,X1,Z1]=p.rooms.find(r=>r.id===b).bounds
       const horizontal=z0===Z1||Z0===z1
       const x=p.x+(horizontal?at:max(x0,X0))-u,z=p.s*(horizontal?max(z0,Z0):at)-v
       const distance=hypot(x,z),ahead=dx*x+dz*z
       // Standing against the jamb does not imply a view into the room behind.
       // Prefetch when facing the opening or crossing the door plane.
       const crossing=abs(horizontal?z:x)<.14&&abs(horizontal?x:z)<width*.5
       if(distance<1.5)closeRooms.add(loc.apt+'-'+next)
       if(crossing||ahead>0&&distance<(type==='open'||'ov'.includes(next)?5:2.2)+width*.3)
        rooms.add(loc.apt+'-'+next)
      }
     }
     for(const room of rooms){
      const suite=focus===0&&floorIndex===1&&room.startsWith('0-')
      const close=suite&&closeRooms.has(room)&&['k','l','b'].includes(room.slice(2))
      if(close)home?.detail()
      const id=(suite?'interactive/':'shared/')+room
      if(readyRooms.has(id))continue
      // Keep the active room unfurnished until its shared and interactive
      // parts can be shown together. Adjacent prefetches do not hide it.
      if(room===activeRoom&&(suite||sharedRooms.has(room)))showFurniture(false,true)
      pending.push(store.share(id,async()=>{
       await Promise.all([suite?suiteServices(room):sharedRoom(room),suite&&ensureHome().then(home=>{
        if(close)home.detail()
        return home.load(room.slice(2))
       })])
       if(suite&&room==='0-l')syncHome()
       readyRooms.add(id)
      }))
     }
    }
   }
  }
  return Promise.all(pending).then(()=>{
   if(ticket!==activation||!requested||furnished)return
   if(inFurniture()){
    requested=false;showFurniture(false);warnBlocked()
   }else showFurniture(true)
  })
 }
 let destination,warmStart
 function prepare(target){
  if(store.headless)return
  if(destination&&destination.target===target)return destination.ready
  const load=approach(state(),true)
  const ready=warmStart?Promise.all([load,warmStart()]):load
  destination={target,ready}
  ready?.catch(loadError)
  return ready
 }
 function loadError(error){
  retryAt=performance.now()+5000;previous=''
  console.warn('Не удалось загрузить часть интерьера',error)
 }
 // Include the physical frame, walls and furniture in the nearest-hit check.
 const picker=new T.Raycaster()
 picker.far=4.6
 function pickPhoto(e){
  if(focus<0||!globalThis.openProjectPhoto)return false
  const rect=view.getBoundingClientRect()
  picker.setFromCamera(lensPoint(e),camera)
  const photos=[],solid=[]
  scene.traverseVisible(m=>{
   if(!m.isMesh||!m.material.depthWrite)return
   if(m.material.userData.photo!==undefined)photos.push(m)
   else if(m.geometry===geo.box||m.geometry===geo.dinePanel||m.userData.atlas)solid.push(m)
  })
  const hit=picker.intersectObjects(photos,false)[0]
  if(!hit||picker.intersectObjects(solid,false)[0]?.distance<hit.distance-.001)return false
  globalThis.openProjectPhoto(hit.object.material.userData.photo)
  return true
 }
 function pickNote(e){
  if(focus<0||!floorIndex||!globalThis.openRoomNote)return false
  const sheet=fix.children[floorIndex-1].getObjectByName('Заметки')
  if(!sheet)return false
  const rect=view.getBoundingClientRect()
  picker.setFromCamera(lensPoint(e),camera)
  let hit=picker.intersectObject(sheet,false)[0]
  if(!hit&&mobile){
   // A thumb can obscure the plaque. Expand only its touch margin by 9 CSS pixels.
   for(const [x,y] of [[0,9],[0,-9],[9,0],[-9,0]]){
    picker.setFromCamera(lensPoint({clientX:e.clientX+x,clientY:e.clientY+y}),camera)
    hit=picker.intersectObject(sheet,false)[0]
    if(hit)break
   }
  }
  if(!hit||hit.distance>3.75)return false
  const n=notes[Math.floor(hit.faceIndex/2)],loc=state()
  if(n.from===null?loc.apt!==-1:loc.apt!==n.a||loc.roomKey!==n.from)return false
  globalThis.openRoomNote({a:n.a,id:n.id,b:focus,f:floorIndex+1})
  return true
 }

 function go(target){
 destination=null
 stop();suiteLight=null;seated=bedAssist=false;hop=0;pitch=.085;let b=target?.b??-1,f=target?.f??1,a=target?.a??-1
 parked=!!target?.parking;garage.visible=parked
 if(parked){
  f=1;roots[b].add(garage);garage.position.y=-4.1
  const [x,z]=world(16.57,.18,b);pos.set(x,-4.1,z);yaw=blocks[b][2]+PI/2;pitch=-.073
 }else if(b===-1){
 let [,x,z,r]=spots[target?.spot??0]
 if(target?.spot===3){pitch=.045;r=2.37}
 if(!target){x=-1.06;z=13.8;r=-.14;pitch=.103}

 pos.set(x,0,z);yaw=r
 }else{
 let u=-.28,w=f===1?8.65:1.58;yaw=blocks[b][2];pitch=-.032
 if(f>1)u=-.89
 if(target.lift){u=.15;w=.07;yaw+=f===1?PI:PI/2}
 if(a>=0&&f>1){
  let p=layouts[a],r=p.rooms[target.room??0]||p.rooms[0]
  let [X,Z,dx,dz]=target.inspection||r.view
  if(target.inspection){
    const x=X*p.scale[0],z=1.34+(Z-1.34)*p.scale[1]
    dx+=x-X;dz+=z-Z;X=x;Z=z
  }
  if(r.id==='o'||r.id==='v'){
   // Aim through the open bay toward the courtyard.
   const [left,,right]=r.bounds
   dx=clamp((left+right)*.5+.15,X-.55,X+.55);dz=11.1
  }
  u=p.x+X;w=p.s*Z
  yaw+=Math.atan2(X-dx,(Z-dz)*p.s)
  pitch='au'.includes(r.id)?-.474:r.id==='h'?-.118:r.id==='d'?-.182:'ov'.includes(r.id)?-.301:-.236
  if(target.inspection)pitch=target.inspection[4]
 }

 let [x,z]=world(u,w,b);pos.set(x,(f-1)*H,z)
 }
 if(!store.headless&&requested&&!target?.inspection&&b===0&&f===2&&a===0){
   const r=layouts[0].rooms[target.room??0]
   if(r?.id==='k'){pos.set(...[-35.27,H,-25.229]);yaw=1.105;pitch=-.153}
   if(r?.id==='l'){pos.set(-34.035,H,-25.88);yaw=-2.578;pitch=-.214}
   if(r?.id==='b'){pos.set(-33.89,H,-27.67);yaw=-.409;pitch=-.232}
 }
 syncLevel(b,f-1);prepare(target);trackHeight=pos.y;camera.position.y=pos.y+EYES;exposureBias=b<0?0:.19
 if(first){first=false;say(mobile?'Круг слева — ходьба. Проведите пальцем для обзора.':'Щёлкните для обзора мышью · WASD — ходьба · M — карта',6500)}
 else say('',1)
 }

 let vx=0,vz=0,hop=0,rise=0
 const sound=globalThis.soundscape
 // The walking pose lives in world space. A critically damped head follows it
// without filtering the user's main aiming direction or moving the collider.
const EYES=1.675
function walkingRig(){
 const follows=[]
 function spring(w){
  const s={x:0,v:0,step(target,dt){
   const d=s.x-target,h=s.v+w*d,e=Math.exp(-w*dt)
   s.x=target+(d+h*dt)*e;s.v=(s.v-w*h*dt)*e
   return s.x
  }}
  follows.push(s);return s
 }
 const mass=spring(13),tilt=spring(14),side=spring(15),bounce=spring(31),weight=spring(20)
 const neck=spring(32),nod=spring(32),bank=spring(13),heel=spring(32),pitchKick=spring(16)
 const vertical=spring(26),lift=spring(12),activity=spring(10)
 let beat=.55,count=0,elapsed=0,variant=1,previousSpeed=0,lastForward=0,lastSide=0
 let walk=0,tempo=0,firmness=1,lookTurn=0,yawSpeed=0,blurTime=0
 const ease=(a,b,k,dt)=>a+(b-a)*(-Math.expm1(-k*dt))
 const out={x:0,y:0,z:0,roll:0,pitch:0,yaw:0}
 function reset(){
  for(const s of follows)s.x=s.v=0
  beat=.55;count=0;walk=tempo=previousSpeed=lastForward=lastSide=lookTurn=yawSpeed=0;variant=firmness=1
  blurTime=.09
 }
 function rotate(x,y,mouse=true){
  const r=cfg.inertia*.0021
  neck.x=clamp(neck.x-x*r,-.042,.042)
  nod.x=clamp(nod.x-y*r,-.029,.029)
  if(mouse)lookTurn+=x
 }
 function advance(dt,dx,dz,dy,surface,ground,fast){
  elapsed+=dt;blurTime=max(0,blurTime-dt)
  const distance=hypot(dx,dz),speed=min(2.7,distance/dt)
  const along=-(dx*sin(yaw)+dz*cos(yaw))/dt,lateral=(dx*cos(yaw)-dz*sin(yaw))/dt
  const drive=ground&&speed>.01
  const strength=surface==='rug'?.48:surface==='lawn'?.68:surface==='wood'?.79:surface==='stone'?.91:surface==='stairs'?1.04:1
  firmness=ease(firmness,strength,9,dt)
  walk=ease(walk,drive?min(1,speed/1.18):0,drive?11:17,dt)
  tempo=ease(tempo,clamp((speed-1.48)/.92,0,1),8,dt)
  // A riser is 35 cm deep. For a crossing path blend in the longer flat stride.
  const stepLength=(surface==='stairs'?.35+.33*(1-min(1,abs(dy)*2.154/max(.00001,distance))):.604+.19*min(1,speed/1.45)+.152*tempo)*variant
  if(drive)beat+=distance/stepLength
  if(beat>=1){
   beat--;count++;variant=surface==='stairs'?1:1+.024*sin(2.73*count)+.014*cos(1.37*count)
   const force=firmness*(.82+.19*tempo+.055*cos(count*2.29))*min(1,speed/.95)
   heel.v-=.312*force;pitchKick.v-=.088*force
   sound?.step(false,fast&&speed>1.66,surface,count%2?1:-1,force)
  }
  const sign=count%2?1:-1
  const phase=beat*PI,curve=phase+.057*sin(phase*2)+.041*sin(phase)*sin(count*1.127)
  const scale=walk*firmness*(1+.19*tempo)*variant
  // Stance, heel strike and toe-off use distinct phases. Idle motion is slow and uncorrelated.
  const pulse=-cos(2*curve-.51)+.148*sin(4*curve+.31)
  const shift=sign*sin(curve+.31)
  const acceleration=clamp((along-lastForward)/dt,-16,16)
  const across=clamp((lateral-lastSide)/dt,-14,14)
  lastForward=along;lastSide=lateral
  const inertia=cfg.inertia*.01,body=cfg.body*.01,bob=cfg.bob*.01
  const breath=sin(elapsed*1.396+.136*sin(.74*elapsed))+.168*sin(2.14*elapsed+.7)
  const micro=sin(elapsed*2.21)+.43*sin(3.6*elapsed)
  const cabinetView=furnished&&diningRooms.has(activeRoom)
  // After a step or a turn let the view come to rest on one set of pixels.
  const blend=activity.step(drive||abs(yawSpeed)>.02?1:0,dt)
  const sway=renderer.isWebGLRenderer&&!cabinetView&&blend>.001?blend:0
  const resting=(1-walk)*body*sway

  const transfer=weight.step(shift*scale,dt)
  const up=bounce.step(pulse*scale,dt)
  const lateralHead=side.step(-across*.0011,dt)*inertia+.0155*transfer*body+.00135*micro*resting
  const stop=mass.step(-acceleration*.0041,dt)*inertia
  const fore=clamp(stop+scale*body*(.0058*sin(curve*2-.6)+.0023*sign*cos(phase)), -.034,.038)
  out.x=lateralHead*cos(yaw)-fore*sin(yaw)
  out.z=-lateralHead*sin(yaw)-fore*cos(yaw)
  out.y=(up*.0136+heel.step(0,dt))*bob+resting*.0032*breath+lift.step(0,dt)*inertia
  out.roll=body*(.0066*transfer+bank.step(clamp(-lateral*.0041+yawSpeed*.00245,-.015,.015),dt))
  out.yaw=neck.step(0,dt)+body*(.0037*scale*sign*cos(phase-.38)+.00041*micro*max(walk,sway))
  out.pitch=nod.step(0,dt)+resting*(.00088*breath+.00021*cos(elapsed*3.2))+
   inertia*tilt.step(acceleration*.00108,dt)+bob*(pitchKick.step(0,dt)-.0038*up)
  previousSpeed=speed
 }
 return {advance,rotate,reset,out,beginFrame(dt,turn){yawSpeed=clamp(lookTurn/max(.001,dt)+turn*1.56,-4,4);lookTurn=0},get settled(){return !blurTime},
  get speed(){return previousSpeed},get steps(){return count},
  land(force){heel.v-=force*1.94;pitchKick.v-=.26*force},
  elevator(direction){lift.v=direction*.53},
  floor(y,dt){return y+vertical.step(0,dt)},changeHeight(dy){vertical.x-=dy}}
}
const rig=walkingRig()
function footing(){
 if(parked)return 'stone'
 if(focus<0)return beds.some(([x,z,w,d])=>abs(pos.x-x)<w/2&&abs(pos.z-z)<d/2)?'lawn':'pavement'
 const [X,Z]=local(pos.x,pos.z,focus)
 if(abs(X)<2.33&&Z<startZ&&Z>finishZ)return 'stairs'
 if(!floorIndex||abs(Z)<1.38||abs(X)<3)return 'stone'
 if(furnished&&rugs.some(([x,z,w,d])=>abs(X-x)<w/2&&abs(Z-z)<d/2))return 'rug'
 const p=layouts.find(q=>X>=q.x&&X<q.x+q.w&&Z*q.s>0)
 if(p?.rooms.some(({id,bounds:[a,b,c,d]})=>'auov'.includes(id)&&X>=p.x+a&&X<p.x+c&&abs(Z)>=b&&abs(Z)<=d))return 'stone'
 return 'wood'
}
let trackHeight=0,exposureBias=0
function simulate(h,x,z,fast,turn){
 const angle=h*1.56*turn
 yaw+=angle;rig.rotate(angle,0,false)
 const px=pos.x,pz=pos.z,py=pos.y,ground=rise===0&&hop<=feet()+.001&&!seated
 const surface=footing()
 const stairsHere=surface==='stairs'
 const wanted=fast?(stairsHere?1.47:2.39):stairsHere?.738:1.46
 const rate=!ground?6.8:(x||z)?9.72:13.1
 const mult=wanted/max(1,hypot(x,z))
 const tx=(cos(yaw)*x+sin(yaw)*z)*mult,tz=(-sin(yaw)*x+cos(yaw)*z)*mult
 const factor=-Math.expm1(-rate*h)
 const dx=tx*h+(vx-tx)*factor/rate,dz=tz*h+(vz-tz)*factor/rate
 vx+=(tx-vx)*factor;vz+=(tz-vz)*factor
 if(hypot(vx,vz)<.004&&!(x||z))vx=vz=0
 if(bedAssist&&hop>.665){
  const [u,w]=local(pos.x,pos.z,0)
  const d=hypot(u+14.09,w-2.87),s=min(1,h*3.75/max(.001,d))
  move((-14.09-u)*s,(2.87-w)*s)
 }else if(vx||vz){const [sx,sz]=basisAt(px,pz,true);move(dx*sx,dz*sz)}
 if(abs(pos.x-px)<.000001&&abs(dx)>.000001)vx=0
 if(abs(pos.z-pz)<.000001&&abs(dz)>.000001)vz=0
 const support=feet()
 if(rise||hop>support){
  hop+=rise*h-4.905*h*h;rise-=9.81*h
  if(hop<=support){
   hop=support;rise=0;bedAssist=false;rig.land(support?.55:1)
   if(support){home.land();sound?.click?.(false,true)}else sound?.step(true,false,surface)
  }
 }
 rig.advance(h,pos.x-px,pos.z-pz,pos.y-py,surface,ground&&!support,fast)
 rig.changeHeight(pos.y-py)
 trackHeight=rig.floor(pos.y,h)
 passThrough()
}
// A flat drawn without its passage: the colliders still have it, so a step
// into either end of the passage comes out of the other. The picture does
// not change, because the far end is drawn where the near end is.
function passThrough(){
 if(!real.active||focus<0||floorIndex<1||parked)return
 const [u,w]=local(pos.x,pos.z,focus)
 for(const f of real.list){
  const depth=w*f.s
  if(!(f.t>WALL)||depth<=WALL||depth>=f.t||u<=f.sx0||u>=f.sx1)continue
  const inward=depth-WALL<f.t-depth,step=(inward?1:-1)*(f.t-WALL)
  // Sideways the door centre is the fixed point of the flat's true size.
  const [x,z]=world(f.e+(u-f.e)*(inward?1/f.kx:f.kx),(depth+step)*f.s,focus)
  pos.x=x;pos.z=z
  return
 }
}
// The repeated landing is a spatial atlas. Undo each floor-plan transform
// in the eye basis, including when turning towards the other axis of a block.
// A true-size flat needs no eye transform: its geometry is drawn at plan
// size. Only the walking step is converted, at the inner face of its
// entrance wall, because the colliders are still in slot space.
function basisAt(x,z,walking){
 if(focus<0||floorIndex<1||parked)return [1,1]
 const [a,b]=local(x,z,focus)
 const q=layouts.find(q=>q.s*b>1.34&&a>=q.x&&a<q.x+q.w)
 if(!q)return [1,1]
 let w
 if(real.flat(layouts.indexOf(q))){
  if(!walking)return [1,1]
  w=abs(b)>WALL?1:0
 }else{
  const t=clamp((abs(b)-1.34)/.469,0,1);w=t*t*(3-2*t)
 }
 const sx=1+(q.units[0]-1)*w,sz=1+(q.units[1]-1)*w
 return focus>=2?[sz,sx]:[sx,sz]
}
// Draw at true size the flat the visitor stands in, and any whose entrance
// is close enough to open. Everything else keeps the building's outline.
function trueFlats(){
 if(!real.active)return
 let mask=0,inside=-1
 if(focus>=0&&floorIndex>=1&&!parked){
  const [u,w]=local(pos.x,pos.z,focus)
  // From the landing, every passage that opens onto it is drawn at its real
  // length, so nothing changes size in view. Within a few steps of a door
  // that is on the landing itself, only that flat is at true size on its
  // side, and inside a flat only that flat: a true-size flat is wider and
  // deeper than its slot and would stand in its neighbour's rooms, or cut
  // into what the neighbour's windows look out on.
  const sides=[[],[]],near=[-1,-1],reach=[3.3,3.3]
  let pair=-1,gap=1e9
  for(const [i,q] of layouts.entries()){
   if(!real.flat(i))continue
   if(q.s*w>1.34&&u>=q.x&&u<q.x+q.w)inside=i
   const d=hypot(u-q.x-q.entry,w-q.s*1.34),side=q.s>0?0:1
   if(!doorList[i].deep){if(d<reach[side]){reach[side]=d;near[side]=i}}
   else if(i===2||i===3){if(d<gap){gap=d;pair=i}}
   else sides[side].push(i)
  }
  if(pair>=0)sides[layouts[pair].s>0?0:1].push(pair)
  if(inside>=0&&!doorList[inside].inPassage(u,w))mask=1<<inside
  else for(const side of [0,1]){
   if(inside>=0&&(layouts[inside].s>0?0:1)===side){
    mask|=1<<inside
    for(const i of sides[side])if((i^1)!==inside)mask|=1<<i
   }else if(near[side]>=0)mask|=1<<near[side]
   else for(const i of sides[side])mask|=1<<i
  }
 }
 // A deep flat can reach past a neighbouring building. Leave that building
 // out of the picture from its rooms, rather than have a window face the
 // inside of a wall. It still casts its shadow.
 const hide=inside<0?-1:real.clash(focus,inside)[0]??-1
 // On the landing its lounge keeps its own walls (see truesize.js).
 if(real.update(max(focus,0),floorIndex*H,mask,hide,inside<0)){
  renderer.shadowMap.needsUpdate=true;roomVersion++
  // The building's ceiling follows the slots. Give each true-size flat its own.
  if(!trueLid){
   trueLid=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mats.plain,8)
   trueLid.frustumCulled=false;trueLid.receiveShadow=trueLid.castShadow=true;scene.add(trueLid)
  }
  const lids=real.ceilings(),block=max(focus,0),turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),blocks[block][2])
  lids.forEach(([u,y,v,w,h,d],k)=>{
   const [x,z]=world(u,v,block)
   trueLid.setMatrixAt(k,new T.Matrix4().compose(new T.Vector3(x,y,z),turn,new T.Vector3(w,h,d)))
   trueLid.setColorAt(k,new T.Color(ivory))
  })
  trueLid.count=lids.length;trueLid.instanceMatrix.needsUpdate=true
  if(trueLid.instanceColor)trueLid.instanceColor.needsUpdate=true
 }
 {
  // The shaders tell the landing from rooms drawn over it by where the eye is.
  const [x,z]=real.toTrue(pos.x,camera.position.y,pos.z)
  const within=inside>=0&&local(pos.x,pos.z,focus)[1]*layouts[inside].s>WALL?inside:-1
  real.look(x,camera.position.y,z,within)
 }
}
const cameraUpdate=camera.updateMatrixWorld
camera.updateMatrixWorld=function(force){
 cameraUpdate.call(this,force)
 const m=this.matrixWorld.elements
 if(real.active){
  // The pose is kept in slot space. Put the eye where that spot is drawn.
  const [x,z,flat]=real.toTrue(m[12],m[13],m[14])
  if(flat){
   // Sideways the door is the fixed point; ease in over the first half metre.
   // A flat drawn without its passage is entered already in step.
   const [,b]=local(m[12],m[14],focus),t=flat.t>WALL?1:clamp((abs(b)-WALL)/.5,0,1),k=t*t*(3-2*t)
   const [ax,az]=focus>=2?[2,0]:[0,2],v=[x,0,z]
   m[12+ax]+=(v[ax]-m[12+ax])*k;m[12+az]=v[az]
   this.matrixWorldInverse.copy(this.matrixWorld).invert()
   return
  }
 }
 const [sx,sz]=basisAt(this.position.x,this.position.z)
 if(sx===1&&sz===1)return
 for(const j of [0,4,8]){m[j]*=sx;m[j+2]*=sz}
 this.matrixWorldInverse.copy(this.matrixWorld).invert()
}
function cameraPose(dt,support){
 const off=rig.out
 // Body collision has a 21.5 cm radius. Only use the 4 cm head envelope where it also fits.
 let headX=pos.x+off.x,headZ=pos.z+off.z
 if(!test(headX,headZ,pos.y)){
  // Fit the head offset to the space left between the body and the obstacle.
  if(!test(headX,pos.z,pos.y))headX=pos.x
  if(!test(headX,headZ,pos.y))headZ=pos.z
 }
 const y=trackHeight+EYES+hop+off.y-(support?home.sag:0)
 let top=pos.y+2.84
 if(focus>=0){
  const [u,w]=local(pos.x,pos.z,focus)
  // Header clearance even while jumping through a pocket door.
  if(floorIndex>0){
   for(const [x,z,halfX,halfZ] of lintels){
    const d=max(abs(u-x)-halfX,abs(w-z)-halfZ)
    if(d<.46)top=min(top,pos.y+2.128+.712*clamp((d-.095)/.365,0,1))
   }
  }
 }
 camera.position.set(headX,min(y,top),headZ)
 if(seated)camera.position.set(-32.48+off.x,H+1.178+off.y,-24.455+off.z)
 camera.rotation.set(pitch+off.pitch,yaw+off.yaw,off.roll,'YXZ');sky.position.copy(camera.position)
}

 function jump(){
 if(!active()||rise!==0||hop>feet()+.001)return
 if(seated){act('stand');return}
 rise=feet()?2.69:special()&&state().apt===0&&state().roomKey==='b'?4.27:3.1
 }
 let mouseWalk=0,freeLook=false,lockPending=false
 const locked=()=>document.pointerLockElement===view
 const active=()=>playing&&$('shade').hidden&&!document.querySelector?.('.photoViewer[open]')
 function look(dx,dy,sensitivity){
 const scale=sensitivity*cfg.sensitivity*.01,old=pitch
 yaw-=dx*scale
 pitch=clamp(pitch-dy*scale,-1.36,1.39)
 rig.rotate(-dx*scale,pitch-old)
 }
 function releaseMouse(){
 mouseWalk=0;freeLook=false;lockPending=false;aim=null
 if(locked())document.exitPointerLock()
 }
 function stop(){bedAssist=false;hop=feet();vx=vz=rise=0;rig.reset();trackHeight=pos.y;releaseControls()}
 function releaseControls(){for(let k in keys)keys[k]=false;releaseMouse();stick=null;joy.x=joy.y=0;$('pad').firstElementChild.style.transform='none'}
 function mouseHint(){say('Двигайте мышью для обзора · Удерживайте левую кнопку, чтобы идти · Esc — вернуть курсор',4800)}
 function localLook(){
 if(!lockPending||!active()||locked())return
 lockPending=false;freeLook=true
 say('Обзор в пределах окна · Удерживайте левую кнопку, чтобы идти · Esc — выйти',4600)
 }
 document.addEventListener('pointerlockerror',localLook)
 document.addEventListener('pointerlockchange',()=>{
 if(locked()){
 if(!lockPending||!active()){releaseMouse();return}
 lockPending=false;freeLook=false;mouseHint()
 }else{
 mouseWalk=0
 if(active())say('Щёлкните, чтобы снова включить обзор мышью',2000)
 }
 })
 addEventListener('blur',stop)
 addEventListener('keydown',e=>{
 if(!active()||document.body?.classList.contains('riding'))return
 if(e.code==='Escape'){stop();say('',1);return}
 if(e.code==='KeyR'&&!e.repeat&&home?.use()){e.preventDefault();return}
 if(e.code==='Space'&&(special()||!e.target.closest?.('button'))){e.preventDefault();if(!e.repeat)jump();return}
 keys[e.code]=true;if(e.key.startsWith('Arrow'))e.preventDefault()
 })
 addEventListener('keyup',e=>keys[e.code]=false)
 addEventListener('mousemove',e=>{
 if(active()&&(locked()||freeLook&&e.target===view))look(e.movementX,e.movementY,.0026)
 })
 view.onmousedown=e=>{
 if(active()&&(locked()||freeLook))mouseWalk=(e.buttons&2?1:0)-(e.buttons&1?1:0)
 }
 addEventListener('mouseup',e=>{if(locked()||freeLook)mouseWalk=(e.buttons&2?1:0)-(e.buttons&1?1:0)})
 view.oncontextmenu=e=>{if(locked()||freeLook)e.preventDefault()}
 view.onmouseleave=()=>{if(freeLook)mouseWalk=0}
 // Open overlays on the completed click. Opening on touch pointerup lets
 // the browser deliver the same tap to the newly opened image or form.
 let tapReady=false
 view.onpointerdown=e=>{
 tapReady=false
 if(locked()||lockPending||!active())return
 if(e.pointerType==='mouse'&&(freeLook||e.button!==0))return
 view.setPointerCapture(e.pointerId)
 aim={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,drag:false}
 }
 view.onpointermove=e=>{
 if(aim?.id!==e.pointerId)return
 let dx=e.clientX-aim.x,dy=e.clientY-aim.y
 if(!aim.drag&&hypot(dx,dy)<4)return
 aim.drag=true;look(dx,dy,.0045);aim.x=e.clientX;aim.y=e.clientY
 }
 view.onpointerup=e=>{
 if(aim?.id!==e.pointerId)return
 tapReady=!aim.drag&&hypot(e.clientX-aim.startX,e.clientY-aim.startY)<5
 aim=null
 }
 view.onclick=e=>{
 if(!tapReady||!active()||locked()||freeLook)return
 tapReady=false
 const point=lensPoint(e)
 if(pickNote(e)||home?.click(point.x,point.y)||pickPhoto(e)||e.pointerType!=='mouse'||e.button!==0)return
 lockPending=true
 if(!view.requestPointerLock){localLook();return}
 try{view.requestPointerLock()?.catch(localLook)}catch{localLook()}
 }
 view.onlostpointercapture=()=>aim=null
 const pad=$('pad')
 function steer(e){if(stick!==e.pointerId)return;let r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,y=e.clientY-r.top-r.height*.5,d=max(36,hypot(x,y));joy.x=x/d;joy.y=y/d;pad.firstElementChild.style.transform='translate('+joy.x*36+'px,'+joy.y*36+'px)'}
 pad.onpointerdown=e=>{stick=e.pointerId;pad.setPointerCapture(stick);steer(e)}
 pad.onpointermove=steer;pad.onlostpointercapture=()=>{stick=null;joy.x=joy.y=0;pad.firstElementChild.style.transform='none'}
 function inFurniture(){
  if(focus<0||floorIndex<=0)return false
  const [x,z]=local(pos.x,pos.z,focus)
  return checkHit(focus===0&&floorIndex===1?suiteObjects:flat.objects,x,z)||focus===0&&floorIndex===1&&home?.blocked(x+18.5,z)
 }
 function warnBlocked(){say('Отойдите от мебели в проход, чтобы включить показ.')}
 function showFurniture(value,busy=false){
  const button=$('furn')
  button.setAttribute('aria-busy',String(busy))
  if(furnished===value){if(busy)syncHome();return}
  furnished=value;artFloor=-1;syncHome();decor.visible=value;renderer.shadowMap.needsUpdate=true
  button.querySelector('span').innerText=value?'С мебелью':'Без мебели'
  button.setAttribute('aria-pressed',value);button.style.opacity=value?1:.7
 }
 function toggle(){
  if(!requested&&inFurniture()){warnBlocked();return}
  requested=!requested;activation++;previous=''
  if(!requested||store.headless){
   showFurniture(requested)
   say(requested?'Квартиры с мебелью':'Квартиры без мебели',1800)
   return
  }
  $('furn').setAttribute('aria-busy','true')
  approach(state(),true).then(()=>{
   if(requested&&furnished)say('Квартиры с мебелью',1800)
  }).catch(loadError)
 }
 // Contact shadows and a subtle lens falloff for the architectural view
 let paint=()=>renderer.render(scene,camera)
 if(renderer.isWebGLRenderer){
 const pass=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
 // Keep the visibility of reflective fragments in the colour attachment's
 // unused alpha channel. Only upward faces of stone, paving and water write
 // zero. The depth test and MSAA resolve now cover the mask too. Neither the
 // bronze rings nor a vertical surface can inherit reflections from its height.
 const receivers=['pave','marble','ghMarquetry','parquet','stone']
 for(const id of receivers){
  const m=mats[id],compile=m.onBeforeCompile
  m.customProgramCacheKey=()=>id+'-surface-v9'
  m.onBeforeCompile=function(program,context){
   compile.call(this,program,context)
   program.vertexShader='varying float topFace;\n'+program.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 axis=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
    topFace=step(.999,axis.y);`)
   program.fragmentShader='varying float topFace;\n'+program.fragmentShader.replace('#include <dithering_fragment>',
    '#include <dithering_fragment>\ngl_FragColor.a=1.-topFace;')
  }
 }
 markEmitter(mats.light)
 store.markEmitter=markEmitter
 for(const m of Object.values(mats))if(m.transparent){
  const add=m.blending===T.AdditiveBlending
  m.blending=T.CustomBlending
  m.blendSrc=T.SrcAlphaFactor;m.blendDst=add?T.OneFactor:T.OneMinusSrcAlphaFactor
  m.blendSrcAlpha=T.ZeroFactor;m.blendDstAlpha=T.OneFactor
 }
 // Preserve highlight detail until the final display curve on capable GPUs.
 const ctx=renderer.getContext?.()
 // Renderability and multisampling are separate capabilities. Even a
 // single-sample float target retains linear peaks and emitter coverage.
 const hdr=ctx?.getExtension('EXT_color_buffer_float')||ctx?.getExtension('EXT_color_buffer_half_float')
 const sampleLimit=hdr?Math.max(0,...(ctx.getInternalformatParameter(ctx.RENDERBUFFER,ctx.RGBA16F,ctx.SAMPLES)||[])):4
 const rt=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:min(sampleLimit,mobile?2:4),type:hdr?T.HalfFloatType:T.UnsignedByteType})
 // Planar captures are geometry projected, one per actual height. Both are
 // evaluated on the same camera pose as the colour/depth pass, even during a turn.
 const [{Reflector},{waterLighting}]=await Promise.all([import('./vendor/Reflector.js'),import('./vendor/WaterLighting.js')])
 const jetBounds=new T.Sphere(new T.Vector3(0,1.56,1),3.23)
 const pool=new T.Sphere(new T.Vector3(0,.49,1),3.16)
 const frustum=new T.Frustum(),vp=new T.Matrix4()
 const receiverBox=new T.Box3()
 function seesMarble(x,z,dx,dz,y){
  const [X,Z]=world(x,z,focus)
  if(blocks[focus][2]!==0)[dx,dz]=[dz,dx]
  receiverBox.min.set(X-dx,y-.02,Z-dz);receiverBox.max.set(X+dx,y+.02,Z+dz)
  return frustum.intersectsBox(receiverBox)
 }
 function surfacePass(size,msaa=0){
 const plane=new Reflector(geo.plane,{textureWidth:size,textureHeight:size,clipBias:.00008,multisample:msaa})
 plane.rotation.x=-PI/2
 plane.beforeCapture=cam=>{
  sky.position.copy(cam.position);sky.updateMatrixWorld()
  if(plane===poolView.plane)clipOpen(cam,true)
  else clipRoom(cam)
 }
 const previous=new T.Matrix4(),projection=new T.Matrix4()
 const rim=new T.Vector3()
 const padded=new T.PerspectiveCamera(),orient=new T.Matrix4()
 // The floor pass retains a 12.5% guard band at the same texel density.
 // On a pivot all rays originate at the same reflected optical centre.
 // Reuse a capture only when all four edges fit the previous field of view.
 function covers(){
  orient.multiplyMatrices(padded.matrixWorldInverse,camera.matrixWorld)
  const p=camera.projectionMatrix.elements,q=padded.projectionMatrix.elements,m=orient.elements
  for(const u of [-1,1])for(const v of [-1,1]){
   const x=u/p[0],y=v/p[5],z=m[10]-m[2]*x-m[6]*y
   if(abs((m[0]*x+m[4]*y-m[8])*q[0])>.986*z||
      abs((m[1]*x+m[5]*y-m[9])*q[5])>.986*z)return false
  }
  return true
 }
 let fullBasin=false
 let last='',capturedAt=-Infinity
 const capture=(height,vertical)=>{
  const key=[height,vertical?.x,vertical?.z,vertical?.angle,climate,focus,floorIndex,furnished,doorRevision,activeRoom].join('/')
  const now=performance.now()
  if(last===key){
   if(previous.equals(camera.matrixWorld)&&projection.equals(camera.projectionMatrix))return
   // Rotation about the optical centre leaves the reflected rays at a
   // fixed world point invariant. The compositor uses the capture's own
   // world projection. Refresh a moving reflection for wind and sky drift.
   if(now-capturedAt<160&&(plane===poolView.plane&&fullBasin||plane===floorMirror&&covers())){
    const a=previous.elements,b=camera.matrixWorld.elements
    if(abs(a[12]-b[12])+abs(a[13]-b[13])+abs(a[14]-b[14])<.001&&
       abs(projection.elements[5]-camera.projectionMatrix.elements[5])<.0001)return
   }
   // Reproject the cached floor image for small intermediate steps only.
   // Refresh immediately on a teleport, sharp turn, change of room or zoom.
   if(plane===floorMirror&&floorIndex>0&&now-capturedAt<(fullQuality()?24:autoScale<.85?65:32)){
    const a=previous.elements,b=camera.matrixWorld.elements
    if(abs(a[12]-b[12])+abs(a[13]-b[13])+abs(a[14]-b[14])<.095&&
       a[8]*b[8]+a[9]*b[9]+a[10]*b[10]>.998&&abs(projection.elements[5]-camera.projectionMatrix.elements[5])<.01)return
   }
  }
  capturedAt=now
  if(vertical){
   plane.position.set(vertical.x,height,vertical.z)
   plane.rotation.set(0,blocks[focus][2]+vertical.angle,0)
  }else plane.position.y=height
  plane.updateMatrixWorld(true)
  const spray=airInfo.spray.mesh,visible=spray.visible
  if(fountain&&plane===poolView.plane)fountain.water.visible=false
  spray.visible=false
  if(plane===floorMirror){
   padded.copy(camera,false)
   padded.projectionMatrix.elements[0]/=1.125
   padded.projectionMatrix.elements[5]/=1.125
   padded.projectionMatrixInverse.copy(padded.projectionMatrix).invert()
  }
  try{plane.onBeforeRender(renderer,scene,plane===floorMirror?padded:camera)}
  finally{restoreRoom();sky.position.copy(camera.position);sky.updateMatrixWorld();spray.visible=visible;if(fountain)fountain.water.visible=true}
  if(plane===poolView.plane){
   fullBasin=true
   // The square encloses the complete basin plus wave displacement.
   for(const x of [-3.3,3.3])for(const z of [-2.3,4.3]){
    rim.set(x,height,z).applyMatrix4(poolView.matrix.value)
    if(rim.x<.02||rim.y<.02||rim.x>.98||rim.y>.98||rim.z<0||rim.z>1)fullBasin=false
   }
  }
  previous.copy(camera.matrixWorld);projection.copy(camera.projectionMatrix);last=key
 }
 return {plane,capture,matrix:plane.material.uniforms.textureMatrix,texture:{value:plane.getRenderTarget().texture}}
 }
 const floorView=surfacePass(mobile?576:864),poolView=surfacePass(mobile?576:896,mobile?0:2)
 // One near-field bathroom mirror is enough for the sight lines in these
 // plans. The disk remains a real mesh with a silvered backing on low-end devices.
 const bathView=surfacePass(mobile?480:896)
 const floorMirror=floorView.plane
 // Prime the real material, vertex and light combination on the same
 // linear render target, before the mesh joins an interactive group.
 const uploaded=new WeakMap()
 async function uploadRoom(mats){
  let start=performance.now(),batch=0
  for(const m of mats)for(const name of ['map','normalMap','roughnessMap','aoMap','lightMap','metalnessMap','emissiveMap']){
   const t=m[name]
   if(!t?.isTexture||t.isRenderTargetTexture||!t.image||!t.version||uploaded.get(t)===t.version)continue
   renderer.initTexture(t)
   uploaded.set(t,t.version)
   if(++batch>=3||performance.now()-start>2.5){
    await new Promise(requestAnimationFrame)
    start=performance.now();batch=0
   }
  }
 }
 store.prime=meshes=>{
  if(!meshes.length)return
  const stage=new T.Group(),previous=renderer.getRenderTarget()
  for(const obj of meshes){
   solarRig?.receiver(obj.material)
   stage.children.push(obj)
  }
  renderer.setRenderTarget(rt)
  let ready
  try{ready=renderer.compileAsync(stage,camera,scene)}
  finally{renderer.setRenderTarget(previous)}
  // Spread first-use texture uploads across frames while programs compile.
  // Leave the initial loading screen and software path alone.
  if(!playing||!store.gpu)return ready
  return Promise.all([ready,uploadRoom(new Set(meshes.map(m=>m.material)))])
 }
 // The same for a streamed room, but never let a slow or lost compile hold
 // the furniture back for long.
 store.primeRoom=async meshes=>{
  try{
   const list=meshes.filter(m=>m.isMesh&&m.material&&!Array.isArray(m.material))
   await Promise.race([store.prime(list),new Promise(done=>setTimeout(done,4000))])
  }catch(e){}
 }
 const fountain=airInfo.fountain=solarRig?(await import('./fountain.js')).fountain(scene,jetScene,jets,sprayDepth,sprayScreen,poolView,clock,weatherMode,sunDir,mobile,reflection):null
 // Build the spray shaders before the fountain first comes into view.
 {
  const previous=renderer.getRenderTarget()
  renderer.setRenderTarget(rt)
  try{renderer.compileAsync(jetScene,camera).catch(()=>{})}catch(e){}
  finally{renderer.setRenderTarget(previous)}
 }

 // The buildings and shared floors are static until a level, hinge, lighting
 // rig or door changes. A reflected eye only moves the sky sphere. Keep
 // world matrices current for raycasting as well as the colour/shadow passes.
 scene.matrixWorldAutoUpdate=false
 let transformRevision=-1,garageActive=false
 function updateWorld(){
  if(shadowDue&&(renderer.shadowMap.needsUpdate||performance.now()>=shadowDue)){
   shadowDue=0;renderer.shadowMap.needsUpdate=true
  }
  // Sliding entrance panels already updated their own descendants. They
  // invalidate reflection history without moving the other fifteen floors.
  const revision=doorRevision-slideRevision
  if(renderer.shadowMap.needsUpdate||transformRevision!==revision||garageActive!==parked){
   scene.updateMatrixWorld(true)
   transformRevision=revision;garageActive=parked
  }else sky.updateMatrixWorld()
 }

 // With the front door shut, the only lines of sight leaving a dwelling
 // pass through its facade windows. Use their full openings as portals,
 // expanded beyond the jambs and sills. Slabs and party walls are opaque.
 // Keep a conservative list of whole draws, leaving instance order,
 // shader inputs and shadow casters untouched. The mirror needs its own eye.
 const clipMatrix=new T.Matrix4(),clipFrustum=new T.Frustum(),hiddenDraws=[]
 let roomView=null,roomCache=null
 const subsets=new WeakMap(),drawRanges=[],overhangKeys=layouts.map(()=>({}))
 function selectInstances(mesh,ids,plan){
  if(ids.length===mesh.count||ids.length===0||mesh.count<5||lighting.active||
     mesh.userData.classic||mesh.material.userData.foliage)return null
  let cache=subsets.get(mesh.instanceMatrix)
  if(!cache){cache=new Map();subsets.set(mesh.instanceMatrix,cache)}
  if(!cache.has(plan)){
   const matrices=new T.InstancedBufferAttribute(new Float32Array(16*ids.length),16)
   const colors=new T.InstancedBufferAttribute(new Float32Array(3*ids.length),3)
   for(let i=0;i<ids.length;i++){
    matrices.copyAt(i,mesh.instanceMatrix,ids[i]);colors.copyAt(i,mesh.instanceColor,ids[i])
   }
   cache.set(plan,{matrices,colors,count:ids.length})
  }
  return cache.get(plan)
 }
 function roomForEye(){
  if(parked||focus<0||floorIndex<1)return null
  const [x,z]=local(camera.position.x,camera.position.z,focus)
  const height=floorIndex*H,y=camera.position.y-height
  if(y<.10||y>2.99||abs(z)<1.63||abs(z)>9.19)return null
  const i=layouts.findIndex(p=>z*p.s>0&&x>p.x+.09&&x<p.x+p.w-.09)
  if(i<0)return null
  const p=layouts[i],flat=real.flat(i)
  // The shared passage to a flat's door is open to the landing.
  if(doorList[i].inPassage(x,z))return null
  // Sight lines are tested at true size: map this unit's portals and boxes.
  const tx=v=>flat?flat.e+(v-flat.e)*flat.kx:v,tz=v=>flat&&v>WALL?WALL+(v-flat.t)*flat.kz:v
  const grown=box=>flat?box.expandByPoint(new T.Vector3(tx(box.min.x),box.min.y,tz(max(box.min.z,WALL+.001)))).expandByPoint(new T.Vector3(tx(box.max.x),box.max.y,tz(box.max.z))):box
  if(roomCache&&roomCache.streetActive===streetActive&&roomCache.p===p&&roomCache.focus===focus&&roomCache.height===height&&
     roomCache.version===roomVersion&&roomCache.furnished===furnished&&roomCache.home===home)return roomCache
  const root=roots[focus],space=root.matrixWorld.clone().invert()
  if(p.s<0)space.premultiply(new T.Matrix4().makeScale(1,1,-1))
  const toWorld=space.clone().invert()
  // The outer rail, drain and slab edge belong to the flat, even beyond
  // the facade. Include their slot positions before testing the scaled view.
  const depth=terrace(p)?10.45:9.59
  const unit=new T.Box3(new T.Vector3(p.x-.19,height-.03,1.14),new T.Vector3(p.x+p.w+.19,height+3.09,depth))
  // A recessed window can see the underside of the balcony one floor up.
  // Keep just the outer edge and tracks, separate from the active room's
  // subset because repeated floors share the same instance buffers.
  const overhang=new T.Box3(new T.Vector3(p.x-3,height+H,9.25),new T.Vector3(p.x+p.w+3,height+H+.06,10.45))
  const cuts=[0,...p.windows,p.w],windows=[]
  for(let j=0;j<cuts.length-1;j++){
   const span=cuts[j+1]-cuts[j],center=p.x+p.bays[j][0]
   const balcony=openBay(p,center-p.x),radius=balcony?span/2:p.bays[j][1]*.5+.07
   const box=new T.Box3(new T.Vector3(tx(center-radius),height+(balcony?0:.47),tz(9.29)),new T.Vector3(tx(center+radius),height+(balcony?3.06:2.71),tz(9.42))),flip=box.min.x>box.max.x
   if(flip)[box.min.x,box.max.x]=[box.max.x,box.min.x]
   windows.push({box,world:box.clone().applyMatrix4(toWorld)})
  }
  // A bedroom against the facade can only see the neighbouring rooms'
  // windows through an internal opening. Include the entire shared wall
  // for glass screens and leave a margin around each ordinary doorway.
  const enclosures=[]
  for(const r of p.rooms){
   const [a,b,c,d]=r.bounds
   if(d!==9.34||'hov'.includes(r.id))continue
   const gates=[]
   for(const [l,h,at,width=.99] of p.gates){
    if(l!==r.id&&h!==r.id)continue
    const next=p.rooms.find(o=>o.id===(l===r.id?h:l))
    const [A,B,C]=next.bounds
    const side=a===C||c===A,glass='ov'.includes(next.id)
    const u=side?max(a,A):at,v=side?at:max(b,B)
    const dx=side?.15:glass?p.w:width/2+.21,dz=side?(glass?10:width/2+.21):.15
    const lo=new T.Vector3(tx(p.x+u-dx),height-.05,tz(max(WALL+.001,v-dz)))
    const hi=new T.Vector3(tx(p.x+u+dx),height+3.12,tz(v+dz))
    gates.push(new T.Box3(lo,hi).applyMatrix4(toWorld))
   }
   if(gates.length)enclosures.push({a:p.x+a,b,c:p.x+c,d,gates,left:tx(p.x+a)-.2,right:tx(p.x+c)+.2})
  }
  const outside=[],interior=[],away=levelSigns.children.filter(m=>m!==doorList[i].door),walls=[],sections=[]
  // Solid 19.3 x 52 m gables close the ends of every wing. Project them
  // into the occupied unit's frame, accepting only front-parallel walls.
  for(const wing of roots){
   const m=new T.Matrix4().multiplyMatrices(space,wing.matrixWorld)
   if(abs(m.elements[8])<.99999)continue
   for(const end of [-18.535,18.535]){
    const center=new T.Vector3(end,0,0).applyMatrix4(m)
    if(center.z>9.65)walls.push(center)
   }
  }
  // Consider the full travel of both vestibule doors. Their fixed bounds
  // and the tree envelopes include all movement, not only this frame.
  for(const pair of vestibules){
   const bounds=new T.Box3(new T.Vector3(-2.8,-.1,9.44),new T.Vector3(2.8,2.79,9.84))
   bounds.applyMatrix4(new T.Matrix4().multiplyMatrices(space,roots[pair.b].matrixWorld))
   for(const mesh of pair.leaves)outside.push({mesh,bounds})
  }
  const crowns=(airInfo.grove?.children||[]).map(mesh=>({
   mesh,boxes:mesh.userData.siteBounds.map(box=>box.clone().applyMatrix4(space))
  }))
  const transform=new T.Matrix4(),instance=new T.Matrix4(),piece=new T.Box3()
  scene.traverseVisible(m=>{
   // Only static instance batches. Moving doors and the interactive
   // furniture have independent transforms and stay on the normal path.
   if(!m.isInstancedMesh||!m.instanceColor||m===trueLid||m.parent.parent===levelSigns||
      m.parent===levelSigns||vestibules.some(v=>v.leaves.includes(m.parent)))return
   const deck=m.parent.parent===fix||m.parent.parent===decor
   const above=deck&&m.parent.position.y===height+H
   if(deck&&!above&&m.parent.position.y!==height){away.push(m);return}
   const ranges=wingRanges.get(m)
   if(ranges){
    const groups=ranges.map(r=>{
     const bounds=r.box.clone().applyMatrix4(space)
     // Include both positions of an instance that the vertex shader can
     // move with the occupied apartment. Never portal-test its own walls.
     const near=unit.intersectsBox(bounds)
     const world=near?grown(bounds.clone()).applyMatrix4(toWorld):r.box
     return {start:r.start,size:r.size,world,near,hit:0,keep:false,bounds}
    })
    sections.push({mesh:m,groups})
    return
   }
   transform.multiplyMatrices(space,m.matrixWorld)
   if(!m.boundingBox)m.computeBoundingBox()
   const bounds=m.boundingBox.clone().applyMatrix4(transform).expandByScalar(m.material.userData.foliage?.23:.02)
   if(deck){
    // Repeated floors batch the same material across all eight units.
    // Tighten the visibility test to the instances in this one, once per visit.
    const region=above?overhang:unit
    if(!bounds.intersectsBox(region)){away.push(m);return}
    const part=new T.Box3(),ids=[]
    for(let k=0;k<m.count;k++){
     m.getMatrixAt(k,instance)
     piece.copy(m.geometry.boundingBox).applyMatrix4(instance.premultiply(transform))
     if(region.intersectsBox(piece)){part.union(piece);ids.push(k)}
    }
    if(part.isEmpty())away.push(m)
    else interior.push({mesh:m,world:grown(part.expandByScalar(.03)).applyMatrix4(toWorld),subset:selectInstances(m,ids,above?overhangKeys[i]:p)})
   }else if(!bounds.intersectsBox(unit)){
    if(bounds.max.z<9.29)away.push(m)
    else outside.push({mesh:m,bounds})
   }
  })
  const basin=pool.getBoundingBox(new T.Box3()).applyMatrix4(space)
  const center=p.x+p.entry,hung=doorList[i]
  const door=(hung.deep?new T.Box3().setFromCenterAndSize(new T.Vector3(tx(hung.x),height+1.215,tz(abs(hung.z))),
   new T.Vector3(hung.side?.6:1.6,2.59,hung.side?1.6:.6)):new T.Box3(new T.Vector3(center-.72,height-.08,1.16),new T.Vector3(center+.72,height+2.51,1.57))).applyMatrix4(toWorld)
  for(const item of outside)item.world=item.bounds.clone().applyMatrix4(toWorld)
  return roomCache={streetActive,version:roomVersion,p,height,focus,furnished,home,away,interior,outside,windows,basin,door,walls,crowns,sections,enclosures,tx,tz}
 }
 // Reuse the same GPU buffers while looking around. A stationary selection
 // needs neither a fresh upload nor a draw call for each surviving section.
 // Each pass needs its own hit mask and upload buffer. Otherwise drawing
 // a reflection invalidates the stationary camera's selection every frame.
 const wingBuffers=new WeakMap(),waterBuffers=new WeakMap()
 function clipSections(item,throughOpening,buffers=wingBuffers){
  const {mesh,groups}=item
  if(!mesh.visible)return
  const bit=buffers===wingBuffers?1:2
  let count=0,changed=false
  for(const g of groups){
   const hit=g.keep||clipFrustum.intersectsBox(g.world)&&(g.near||throughOpening(g.bounds))
   if(hit)count+=g.size
   if(hit!==!!(g.hit&bit)){g.hit^=bit;changed=true}
  }
  if(count===0){hiddenDraws.push(mesh);mesh.visible=false;return}
  if(count===mesh.count)return
  let subset=buffers.get(mesh)
  if(!subset){
   subset={matrices:mesh.instanceMatrix.clone(),colors:mesh.instanceColor.clone()}
   buffers.set(mesh,subset)
  }
  if(changed||subset.owner!==groups){
   const {matrices,colors}=subset
   let k=0
   for(const {hit,start,size} of groups)if(hit&bit){
    matrices.array.set(mesh.instanceMatrix.array.subarray(start*16,(start+size)*16),k*16)
    colors.array.set(mesh.instanceColor.array.subarray(start*3,(start+size)*3),k*3)
    k+=size
   }
   for(const a of [matrices,colors]){
    a.clearUpdateRanges();a.addUpdateRange(0,k*a.itemSize);a.needsUpdate=true
   }
   subset.owner=groups
  }
  subset.count=count;item.subset=subset
  drawSubset(item)
 }
 function drawSubset(item){
  const {mesh,subset}=item
  if(!subset||!mesh.visible)return
  subset.original=mesh.instanceMatrix;subset.tints=mesh.instanceColor;subset.total=mesh.count
  mesh.instanceMatrix=subset.matrices;mesh.instanceColor=subset.colors;mesh.count=subset.count
  drawRanges.push(item)
 }
 // The lift lounge, stairs and corridor on a residential floor are enclosed.
 // Only a visible open apartment can give this eye a view of the courtyard.
 // Evaluate the mirror separately and leave both shadow cascades untouched.
 let landingCache
 const hallBox=new T.Box3()
 function clipLanding(eye){
  if(focus<0||!floorIndex||parked||streetActive||passages)return
  const [x,z]=local(camera.position.x,camera.position.z,focus)
  if(abs(z)>1.24||abs(x)>18.25)return
  const y=floorIndex*H,root=roots[focus]
  clipFrustum.setFromProjectionMatrix(clipMatrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
  for(const d of doorList){
   if(d.door.userData.open<=.001)continue
   hallBox.min.set(d.x-.6,y,d.z-.1);hallBox.max.set(d.x+.6,y+2.34,d.z+.1)
   if(clipFrustum.intersectsBox(hallBox.applyMatrix4(root.matrixWorld)))return
  }
  if(landingCache?.root!==root||landingCache.floor!==floorIndex||landingCache.version!==roomVersion){
   const away=[]
   // Keep lights in the render list so programs and exposure do not change.
   scene.traverseVisible(m=>{
    if(!m.isMesh||m===sky||m===trueLid)return
    let parent=m
    while(parent.parent!==scene&&parent.parent!==root&&parent.parent)parent=parent.parent
    if(parent.parent===root){
     if(parent===fix||parent===stairs||parent===levelSigns)return
     if(fixedWings.includes(parent)&&(floorIndex===1||parent.name.startsWith('entry-flight')))return
    }
    away.push(m)
   })
   landingCache={root,floor:floorIndex,version:roomVersion,away}
  }
  for(const mesh of landingCache.away)if(mesh.visible){hiddenDraws.push(mesh);mesh.visible=false}
  return true
 }
 // Only the basin samples this reflection. Enclose its full waterline, waves
 // and filtering footprint. Tighten the visibility test, never the capture
 // camera or the texture. Keep the full frustum if it crosses the eye plane.
 const waterPoint=new T.Vector3()
 function waterBounds(eye){
  const project=poolView.matrix.value,q=project.elements
  const distance=eye.position.distanceTo(pool.center)
  let l=1,b=1,r=0,t=0
  for(const x of [-3.7,3.7])for(const z of [-2.7,4.7]){
   if(q[3]*x+q[7]*.4875+q[11]*z+q[15]<.1)return
   const p=waterPoint.set(x,.4875,z).applyMatrix4(project)
   l=min(l,p.x);b=min(b,p.y);r=max(r,p.x);t=max(t,p.y)
  }
  const pad=.055+.82/(distance-3)
  l=max(0,l-pad);b=max(0,b-pad);r=min(1,r+pad);t=min(1,t+pad)
  if(l>=r||b>=t)return
  const m=clipMatrix.elements
  for(let i=0;i<16;i+=4){
   m[i]=(m[i]-(l+r-1)*m[i+3])/(r-l)
   m[i+1]=(m[i+1]-(b+t-1)*m[i+3])/(t-b)
  }
 }
 // Balconies and the pool mirror do not have a single
 // window portal. Test static batches against the actual eye for each pass.
 // The true-size vertex shader can move a whole floor beyond its slot.
 let openCache
 function clipOpen(eye,water=false){
  if(parked||renderer.shadowMap.needsUpdate)return
  // At the fountain the reflection fills most of the view and testing
  // individual runs costs more than drawing the original street batches.
  if(water){
   if(eye.position.distanceToSquared(pool.center)<144)return
  }else if(eye!==camera||focus<0||!streetActive)return
  if(!openCache||openCache.focus!==focus||openCache.floor!==floorIndex||openCache.version!==roomVersion||
     openCache.streetActive!==streetActive||openCache.furnished!==furnished||openCache.home!==home){
   const zone=new T.Box3(),height=floorIndex*H
   if(real.active&&focus>=0&&floorIndex>0){
    zone.min.set(-19.2,height-.2,-11.7);zone.max.set(19.2,height+3.4,11.7)
    zone.applyMatrix4(roots[focus].matrixWorld)
   }
   const draws=[],sections=[],others=[]
   scene.traverseVisible(mesh=>{
    if(!mesh.isMesh||!mesh.frustumCulled||mesh.children.length||mesh===sky)return
    const ranges=wingRanges.get(mesh)
    if(ranges){
     sections.push({mesh,groups:ranges.map(r=>({start:r.start,size:r.size,world:r.box,near:true,hit:0,keep:zone.intersectsBox(r.box)}))})
     return
    }
    const parent=mesh.parent
    if(!mesh.isInstancedMesh||!mesh.instanceColor||
       parent!==scene&&!roots.includes(parent)&&!fixedWings.includes(parent)&&
       parent.parent!==fix&&parent.parent!==decor&&parent.parent!==stairs){
     others.push(mesh);return
    }
    if(!mesh.boundingBox)mesh.computeBoundingBox()
    const box=mesh.boundingBox.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.26)
    if(zone.intersectsBox(box))others.push(mesh)
    else draws.push({mesh,box})
   })
   openCache={focus,floor:floorIndex,version:roomVersion,streetActive,furnished,home,draws,sections,others}
  }
  clipMatrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
  if(water)waterBounds(eye)
  clipFrustum.setFromProjectionMatrix(clipMatrix)
  if(water)for(const mesh of openCache.others)if(mesh.visible&&!clipFrustum.intersectsObject(mesh)){
   hiddenDraws.push(mesh);mesh.visible=false
  }
  for(const {mesh,box} of openCache.draws)if(mesh.visible&&!clipFrustum.intersectsBox(box)){
   hiddenDraws.push(mesh);mesh.visible=false
  }
  const buffers=water?waterBuffers:wingBuffers
  for(const item of openCache.sections)clipSections(item,null,buffers)
 }
 function clipRoom(eye,origin=eye.position){
  if(renderer.shadowMap.needsUpdate)return
  if(!roomView){
   if(clipLanding(eye))return true
   return clipOpen(eye)
  }
  const {p,away,interior,outside,windows}=roomView
  // An opening entrance requires the hall only inside the door's sight cone.
  // Expand the portal on all sides to keep trim and oblique views intact.
  const entry=doorList[layouts.indexOf(p)]
  const [slotX,slotZ]=local(origin.x,origin.z,focus),y=origin.y,{tx,tz}=roomView
  // The walking eye is kept in slot space; mirror eyes are already at true size.
  const slot=eye===camera
  const x=slot?tx(slotX):slotX,depth=slot?tz(p.s*slotZ):p.s*slotZ,d=tz(9.35)-depth,glass=tz(9.29)
  clipFrustum.setFromProjectionMatrix(clipMatrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
  if(entry.door.userData.open>.001&&clipFrustum.intersectsBox(roomView.door)){if(eye===camera)roomView.seesBasin=true;return}
  const room=slot&&roomView.enclosures.find(r=>slotX>r.a+.16&&slotX<r.c-.16&&
   p.s*slotZ>r.b+.16&&p.s*slotZ<r.d-.1&&!r.gates.some(g=>clipFrustum.intersectsBox(g)))
  for(const w of windows){
   w.active=clipFrustum.intersectsBox(w.world)&&(!room||w.box.min.x<room.right&&w.box.max.x>room.left)
   w.l=(w.box.min.x-x)/d;w.r=(w.box.max.x-x)/d
   w.b=(w.box.min.y-y)/d;w.t=(w.box.max.y-y)/d
   // A whole portal is blocked only when every corner ray meets the
   // opaque inset rectangle. Test each reflected eye independently.
   w.limit=Infinity
   for(const wall of roomView.walls){
    const k=wall.z-depth
    if(x+w.l*k>wall.x-9.4&&x+w.r*k<wall.x+9.4&&y+w.b*k>.12&&y+w.t*k<51.88)
     w.limit=min(w.limit,k+.14)
   }
  }
  function throughOpening(box){
   const front=max(glass,box.min.z)-depth,back=box.max.z-depth
   if(back<front)return false
   for(const w of windows){
    if(!w.active||front>w.limit)continue
    if(box.max.x<x+w.l*(w.l>0?front:back)||box.min.x>x+w.r*(w.r>0?back:front))continue
    if(box.max.y<y+w.b*(w.b>0?front:back)||box.min.y>y+w.t*(w.t>0?back:front))continue
    return true
   }
   return false
  }
  function omit(m){if(m.visible){hiddenDraws.push(m);m.visible=false}}
  for(const m of away)omit(m)
  // Mirror views have their own frusta. Keep the full instance attributes
  // for a partially visible mirror batch so the main selection stays cached.
  for(const item of roomView.sections){
   if(eye===camera)clipSections(item,throughOpening)
   else if(!item.groups.some(g=>clipFrustum.intersectsBox(g.world)&&(g.near||throughOpening(g.bounds))))omit(item.mesh)
  }
  for(const item of interior){
   const {mesh,world}=item
   if(!clipFrustum.intersectsBox(world)){omit(mesh);continue}
   drawSubset(item)
  }
  for(const item of outside)if(!clipFrustum.intersectsBox(item.world)||!throughOpening(item.bounds))omit(item.mesh)
  for(const {mesh,boxes} of roomView.crowns)if(!boxes.some(throughOpening))omit(mesh)
  const basinVisible=throughOpening(roomView.basin)
  if(!basinVisible&&fountain)omit(fountain.water)
  if(eye===camera)roomView.seesBasin=basinVisible
 }
 function clipBeds(eye){
  for(const {mesh,range} of bedsForEye){
   const b=mesh.boundingSphere
   if(mesh.visible&&b&&eye.position.distanceToSquared(b.center)>(b.radius+range)**2){
    hiddenDraws.push(mesh);mesh.visible=false
   }
  }
 }
 function restoreRoom(){
  for(const {mesh,subset} of drawRanges){
   mesh.instanceMatrix=subset.original;mesh.instanceColor=subset.tints;mesh.count=subset.total
  }
  drawRanges.length=0
  for(const mesh of hiddenDraws)mesh.visible=true
  hiddenDraws.length=0
 }
 const disk=new T.Vector4(),diskNormal=new T.Vector2(1,0),probe=new T.Sphere()
 // From outside a bathroom, a reflection is possible only through its
 // entrance. Test the full diameter against the jambs with a margin.
 function mirrorExposed(m,x,z){
  if(roomView&&roomView.p!==m.plan)return false
  if(!m.room)return true
  const p=m.plan,[a,b,c,d]=m.room.bounds
  x-=p.x;z*=p.s
  if(x>a-.14&&x<c+.14&&z>b-.14&&z<d+.14)return true
  const tx=m.x-p.x,tz=m.z*p.s
  for(const [l,r,center,w=.99] of p.gates){
   if(l!==m.room.id&&r!==m.room.id)continue
   const [A,B,C,D]=p.rooms.find(o=>o.id===(l===m.room.id?r:l)).bounds
   const side=a===C||c===A
   const delta=side?tx-x:tz-z
   if(abs(delta)<.001)return true
   const t=(side?max(a,A)-x:max(b,B)-z)/delta
   if(t<-.065||t>1.065)continue
   const along=side?z+t*(tz-z):x+t*(tx-x)
   const pad=.12+m.radius*(1+abs((side?tz-z:tx-x)/delta))
   if(abs(along-center)<w*.5+pad)return true
  }
  return false
 }
 function mirrorInView(level){
  disk.w=0
  if(!level||focus<0)return
  const [x,z]=local(camera.position.x,camera.position.z,focus)
  let nearest=3.95,selected
  for(const m of vanityDisks){
   const dx=x-m.x,d=hypot(dx,z-m.z)
   if(dx*m.nx+(z-m.z)*m.nz<=.02||d>=nearest||!mirrorExposed(m,x,z))continue
   const [X,Z]=world(m.x,m.z,focus)
   probe.center.set(X,level+1.622,Z);probe.radius=m.radius
   if(!frustum.intersectsSphere(probe))continue
   nearest=d;selected=m
  }
  if(!selected)return
  const {x:u,z:v,radius}=selected,[slotX,slotZ]=world(u,v,focus),[X,Z]=real.toTrue(slotX,level+1.622,slotZ)
  disk.set(u,level+1.622,v,radius)
  diskNormal.set(selected.nx,selected.nz)
  bathView.capture(disk.y,{x:X,z:Z,angle:Math.atan2(selected.nx,selected.nz)})
 }
 if(store.gpu)field=store.progressive('field',['-lo',''],async suffix=>{
  effects.floorLight.value=await store.texture('field',suffix)
 }).bind(null,1)
 // Furniture visibility also controls the floor contact and task light fields.
 const contact=null
 // Irradiance volume baked from the furnished floor, shared by repeating storeys.
 // Decode only on residential visits. Keep the existing analytic lighting on failure.
 const transport={value:null},transportReady={value:0}
 // First angular moments of the sky and practical lights, and the chromatic
 // contribution of the surfaces they strike. Three filtered 3D lookups.
 const flux={value:null},dayAxis={value:null},lampAxis={value:null},angular={value:0}
 const lampPlan={value:null},lampDepth={value:null},fittings={value:0}
 function legacyField(){
  return store.share('fallback-field',async()=>{
   const map=await new T.TextureLoader().loadAsync('lighting/rooms.webp?v=trace23')
   map.flipY=false;map.minFilter=map.magFilter=T.LinearFilter
   map.generateMipmaps=false;map.needsUpdate=true;transport.value=map
  })
 }
 const effects={lampPlan,lampDepth,fittings,flux,dayAxis,lampAxis,angular,transport,transportReady,contact:{value:contact},curtain:{value:0},wetVisible:{value:1},floorLight:{value:indirectMap},hasFurniture:{value:1},vanityNormal:{value:diskNormal},vanityDisk:{value:disk},vanityProject:bathView.matrix,vanityGlass:bathView.texture,entry:{value:0},floorLevel:{value:0},wetMirror:floorView.texture,wetProject:floorView.matrix,
 waterMirror:poolView.texture,waterProject:poolView.matrix,clock,weatherMode,sunVec:{value:sunDir},
 shadeTex:{value:null},shadeMatrix:{value:sun.shadow.matrix},shadeStep:{value:1/sun.shadow.mapSize.x}}
 if(store.gpu){
  const fetchCell=(await import('./lighting-cells.js')).lightingCells(store,effects)
  cells=typeof DecompressionStream==='function'&&renderer.capabilities.maxTextureSize>=2496&&renderer.capabilities.maxTextures>=14?(i,pilot)=>fetchCell(i,pilot).catch(err=>{console.warn(err);return legacyField()}):legacyField
 }
 const uniforms={...effects,lampsOn,trueGate:real.uniform,trueEye:real.eye,truePlans:real.plans,traceMap:{value:null},traceMatrix:{value:new T.Matrix4()},traceOn:{value:0},lacquer:{value:0},lowCost:{value:false},sampleShift:{value:new T.Vector2()},cam:{value:camera.matrixWorld},section:{value:new T.Vector4()},pic:{value:rt.texture},depthImg:{value:rt.depthTexture},pixel:{value:new T.Vector2()},fovScale:{value:1}}
 const shader=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D pic,depthImg;
 uniform bool lowCost;
 uniform vec2 pixel;
 uniform float fovScale;
 uniform vec2 sampleShift;
 uniform mat4 cam;
 uniform vec4 section;
 varying vec2 coord;
 uniform sampler2D wetMirror,waterMirror,shadeTex,vanityGlass;
 uniform mat4 vanityProject;
 uniform vec4 vanityDisk;
 uniform vec2 vanityNormal;
 uniform sampler2D floorLight,contact,transport;
 uniform float transportReady,angular,weatherMode;
 uniform highp sampler3D flux,dayAxis,lampAxis;
 vec3 bounceLight(vec2 pos,float y,vec3 n,float strip,float bedside,float cove){
  vec3 uv=vec3(pos/vec2(38.4,19.2)+.5,y/3.2);
  vec4 amount=texture(flux,uv),sky=texture(dayAxis,uv),bulb=texture(lampAxis,uv);
  vec3 tint=(vec3(amount.w,sky.w,bulb.w)-.5)*.5;
  float occlusion=smoothstep(.16,.88,amount.r);
  float sunPower=weatherMode>4.5?.063:weatherMode>3.5?.76:weatherMode>2.5?.86:1.;
  float broad=clamp(1.+.69*dot(n,sky.xyz*2.-1.),.41,1.63);
  float spot=clamp(1.+.81*dot(n,bulb.xyz*2.-1.),.36,1.72);
  float ambientSky=amount.g*sunPower;
  float lamp=amount.b*(.31+.69*amount.b);
  vec3 radiance=vec3(.201,.192,.181)+occlusion*vec3(.177,.172,.166);
  // A clear sky is cooler than the direct beam. Low sun warms window-facing
  // walls, while the artificial light keeps its own colour temperature.
  vec3 skyTint=weatherMode>4.5?vec3(.47,.76,1.34):weatherMode>3.5?vec3(1.08,1.,.92):
    abs(weatherMode-1.)<.4?vec3(1.12,.96,.79):vec3(.95,1.,1.051);
  radiance+=ambientSky*broad*skyTint*vec3(1.58,1.55,1.51);
  radiance+=lamp*spot*vec3(1.193,.891,.633);
  radiance+=vec3(.52,.307,.152)*(.48*strip+.43*bedside+.75*cove);
  return radiance*(1.+clamp(tint*1.34,vec3(-.135),vec3(.136)));
 }
 vec3 volumeSlice(vec2 uv,float i){
  return texture2D(transport,(uv+vec2(mod(i,9.),floor(i/9.)))/vec2(9.,3.)).rgb;
 }
 vec3 irradianceAt(vec2 pos,float y){
  const vec2 inset=.5/vec2(320.,160.);
  vec2 uv=clamp(pos/vec2(38.4,19.2)+.5,inset,1.-inset);
  float h=clamp(y/.12-.5,0.,25.999);
  return mix(volumeSlice(uv,floor(h)),volumeSlice(uv,floor(h)+1.),fract(h));
 }
 uniform float hasFurniture,wetVisible,curtain,lampsOn;
 // Lamps are in floor coordinates. The packed texture has four indices per
 // cell. Each index selects an actual recessed light and its polar depth map.
 uniform sampler2D lampPlan,lampDepth;
 uniform float fittings;
 float clearLamp(vec2 tile,vec3 v,float cosine){
  vec2 uv=tile+92.+92.*v.xz/(length(v)+v.y);
  ivec2 a=ivec2(floor(uv-.5));
  vec2 f=fract(uv-.5);
  vec4 h=vec4(texelFetch(lampDepth,a,0).r,texelFetchOffset(lampDepth,a,0,ivec2(1,0)).r,
              texelFetchOffset(lampDepth,a,0,ivec2(0,1)).r,texelFetchOffset(lampDepth,a,0,ivec2(1,1)).r)*3.1875;
  float bias=.021+.046*(1.-cosine)*v.y;
  vec4 pass=smoothstep(vec4(v.y-bias-.045),vec4(v.y-bias+.012),h);
  return mix(mix(pass.x,pass.y,f.x),mix(pass.z,pass.w,f.x),f.y);
 }
 vec3 downLights(vec2 p,float y,vec3 n,vec3 sight){
  if(y>2.94||y<0.)return vec3(1.);
  vec2 cell=(p+.032*n.xz)/vec2(.075,.05)+vec2(256.,193.);
  ivec4 ids=ivec4(texelFetch(lampPlan,ivec2(clamp(cell,vec2(0.,1.),vec2(511.,384.))),0)*255.+.5);
  float direct=0.,blocked=0.,glint=0.;
  for(int k=0;k<4;k++){
   int idx=k==0?ids.x:k==1?ids.y:k==2?ids.z:ids.w;
   if(idx==0)break;
   vec4 addr=floor(texelFetch(lampPlan,ivec2(idx,0),0)*255.+.5);
   vec2 light=(addr.xz+256.*addr.yw)*.001-vec2(20.,10.);
   vec3 v=vec3(light.x-p.x,2.966-y,light.y-p.y);
   float d2=dot(v,v);
   vec3 L=v*inversesqrt(d2);
   float ndl=max(0.,dot(n,L));
   float flood=smoothstep(.34,.94,L.y);
   float watts=(.085+.64*flood+.54*flood*flood)*ndl/(.59+d2);
   if(watts<.0015||L.y<.055)continue;
   vec2 tile=vec2((idx-1)%11,(idx-1)/11)*184.;
   float vis=hasFurniture>.5?clearLamp(tile,v,ndl):1.;
   direct+=watts*vis;
   blocked+=watts*(1.-vis);
   float eye=max(dot(reflect(-L,n),sight),0.);
   glint+=vis*pow(eye,28.)*min(.21,watts);
  }
  float litRoom=weatherMode>4.5?1.32:weatherMode<.5?.87:1.;
  float penumbra=min(.24,.63*blocked);
  vec3 gain=vec3(1.-penumbra)+vec3(1.,.813,.614)*litRoom*(.67*direct+.21*glint);
  return min(gain,vec3(1.75,1.58,1.43));
 }

 uniform mat4 shadeMatrix,wetProject,waterProject;
 uniform vec3 sunVec;
 uniform float clock,entry,floorLevel,shadeStep;
 #include <packing>
 ${waterLighting}
 vec2 projectSurface(mat4 matrix,vec3 p){
  vec4 h=matrix*vec4(p,1.);
  return clamp(h.xy/max(.00001,h.w),.002,.998);
 }
 float lit(vec2 uv,float depth){
  return smoothstep(-.00016,.00016,unpackRGBAToDepth(texture2D(shadeTex,uv))-depth+.00007);
 }
 float beam(vec3 p){
  vec3 t=(shadeMatrix*vec4(p,1.)).xyz;
  if(any(lessThan(t,vec3(0.)))||any(greaterThan(t,vec3(1.))))return 0.;
  vec2 uv=t.xy/shadeStep-.5;
  vec2 base=(floor(uv)+.5)*shadeStep,f=fract(uv);
  return mix(mix(lit(base,t.z),lit(base+vec2(shadeStep,0.),t.z),f.x),
    mix(lit(base+vec2(0.,shadeStep),t.z),lit(base+vec2(shadeStep),t.z),f.x),f.y);
 }
 // Analytic gradients of damped outgoing gravity waves, in metres, with
 // longer cross-ripples. No screen-space noise or per-frame random offsets.
 vec2 waveSlope(vec2 q,float pixelWidth){
  float r=max(.01,length(q)),t=clock;
  vec2 outward=q/r;
  float a=15.2*r-12.21*t+.24*sin(4.*q.y+1.3*t);
  float b=29.3*r-16.96*t+.41*sin(3.*q.x+1.2*t);
  float attenuation=(1.-smoothstep(.028,.135,pixelWidth))/(1.+r*1.65);
  vec2 slopes=outward*(.058*cos(a)+.031*cos(b))*attenuation;
  slopes+=vec2(.009,.013)*cos(dot(q,vec2(6.2,9.3))-t*5.4);
  slopes+=vec2(.006,-.004)*cos(dot(q,vec2(18.7,-12.1))+t*7.9)*attenuation;
  return slopes;
 }
 float distanceAt(vec2 p){float v=texture2D(depthImg,p).r;return 26.52/(340.-v*339.922);}
 // Short reflected rays for contact reflections. March this frame's depth
 // and read radiance from the previous resolved frame, which already holds
 // the baked light and its own reflections. Planar and probe reflections
 // remain the fallback for every ray that leaves the screen or misses.
 uniform sampler2D traceMap;
 uniform mat4 traceMatrix;
 uniform float traceOn,lacquer;
 vec3 toScreen(vec3 point){
  vec3 v=(point-cam[3].xyz)*mat3(cam);
  return vec3(.5+v.xy/max(.0001,-v.z)*(pixel*fovScale)-pixel*sampleShift,-v.z);
 }
 vec4 traceSurface(vec3 point,vec3 r,float reach,float cone){
  if(traceOn<.5)return vec4(0.);
  float before=.006,hit=-1.;
  for(int i=1;i<=18;i++){
   float t=reach*pow(float(i)/18.,1.7);
   vec3 s=toScreen(point+r*t);
   if(s.z<.09||any(lessThan(s.xy,vec2(.002)))||any(greaterThan(s.xy,vec2(.998))))break;
   float behind=s.z-distanceAt(s.xy);
   if(behind>.003){
    if(behind<.05+.22*t)hit=t;
    break;
   }
   before=t;
  }
  if(hit<0.)return vec4(0.);
  for(int i=0;i<4;i++){
   float mid=.5*(before+hit);
   vec3 s=toScreen(point+r*mid);
   if(s.z-distanceAt(s.xy)>.003)hit=mid;else before=mid;
  }
  vec3 at=point+r*hit;
  vec4 h=traceMatrix*vec4(at,1.);
  if(h.w<=0.)return vec4(0.);
  vec2 uv=h.xy/h.w*.5+.5;
  if(any(lessThan(uv,vec2(.004)))||any(greaterThan(uv,vec2(.996))))return vec4(0.);
  // Reject history that shows another surface at this point.
  float seen=toScreen(at).z;
  float past=texture2D(traceMap,uv).a;
  float stored=26.52/(340.-(1.-past*past)*339.922);
  if(abs(stored-seen)>.06+.04*seen)return vec4(0.);
  // A rough surface widens the lobe with the length of the path.
  vec2 spread=cone*hit/max(.2,seen)*fovScale*pixel;
  vec3 c=texture2D(traceMap,uv).rgb*.4;
  c+=(texture2D(traceMap,uv+spread*vec2(.92,.31)).rgb+texture2D(traceMap,uv+spread*vec2(-.31,.92)).rgb
   +texture2D(traceMap,uv-spread*vec2(.92,.31)).rgb+texture2D(traceMap,uv-spread*vec2(-.31,.92)).rgb)*.15;
  vec2 border=min(uv,1.-uv);
  float fade=smoothstep(.004,.05,min(border.x,border.y))*(1.-smoothstep(.55,1.,hit/reach));
  return vec4(min(c,vec3(2.6)),fade);
 }
 ${real.glsl}
 void main(){
 vec4 visible=texture2D(pic,coord);
 vec3 color=visible.rgb;
 float coverage=clamp(1.-visible.a,0.,1.);
 float z=distanceAt(coord);
 vec2 p=coord-.5+pixel*sampleShift;
 vec3 world=(cam*vec4(z*p/(pixel*fovScale),-z,1.)).xyz;
 vec2 q=world.xz-section.xy;
 vec2 localPos=vec2(dot(q,vec2(section.z,-section.w)),dot(q,section.wz));
 // world is where the surface is drawn. The bakes are indexed in slot space.
 localPos=slotAt(localPos,world.y);
 vec3 origin=cam[3].xyz,ray=world-origin,dir=normalize(ray);
 vec3 grad=cross(dFdx(world),dFdy(world));
 vec3 surf=grad*inversesqrt(max(1.e-16,dot(grad,grad)));
 if(dot(surf,dir)>0.)surf=-surf;
 if(floorLevel< -1.){
  vec3 q=vec3(localPos.x,world.y+4.1,localPos.y);
  vec2 d=vec2(abs(mod(q.x+2.,4.)-2.),abs(abs(q.z)-1.88));
  float hotspot=exp(-.326*dot(d,d));
  float ceiling=1.-smoothstep(2.6,3.34,q.y);
  float strip=exp(-1.4*pow(abs(abs(q.z)-5.3),2.));
  float wall=.17*exp(-.69*pow(abs(abs(q.z)-9.),2.));
  color=color*(.21+(.93*hotspot+.54*strip+.19)*ceiling+wall)*vec3(.967,.994,1.017);
  if(!lowCost&&abs(world.y-floorLevel)<.019){
   vec2 uv=projectSurface(wetProject,origin+dir*((floorLevel-origin.y)/min(-.0001,dir.y)));
   color+=textureLod(wetMirror,uv,3.32).rgb*.109;
  }
 }else if(abs(localPos.x)<18.53 && abs(localPos.y)<9.59 && z<26.){
 float floorY=mod(world.y+.04,3.25);
 float reach=clamp(abs(localPos.y)/9.5,0.,1.);
 vec2 tile=mod(localPos+vec2(1.3,1.65),vec2(2.6,3.3))-vec2(1.3,1.65);
 float warm=1./(1.+1.32*dot(tile,tile)+1.5*pow(abs(floorY-2.86),2.));
 float bounce=.405+.67*reach*reach+.44*warm;
 float lampX=abs(abs(localPos.x)-1.61);
 float lampZ=abs(mod(localPos.y-3.825,1.65)-.825);
 float spill=exp(-1.93*(lampX*lampX+lampZ*lampZ));
 bounce+=.23*spill;
 if(abs(localPos.y)<1.38)bounce+=.29*exp(-1.45*localPos.y*localPos.y);
 if(floorY>2.42)bounce+=.37*spill*smoothstep(2.42,2.99,floorY);
 if(abs(localPos.x)<2.95&&localPos.y>1.34){
  float wallDist=min(2.93-abs(localPos.x),abs(localPos.y-1.3));
  float corner=1.-smoothstep(.0,.32,max(0.,wallDist));
  bounce*=1.-.29*corner*(1.-smoothstep(.02,.64,min(floorY,abs(3.04-floorY))));
  float poolX=abs(localPos.x)-1.61;
  float poolZ=min(abs(localPos.y-2.),abs(mod(localPos.y-3.825,1.65)-.825));
  bounce+=.34*exp(-1.55*(poolX*poolX+poolZ*poolZ))*(1.-smoothstep(0.,1.7,floorY));
 }
 if(abs(localPos.x)<3.1){
  float v=abs(abs(localPos.x)-2.7);
  float strip=1./(1.+8.*v*v+9.*pow(min(abs(localPos.y-4.1),abs(localPos.y-8.53)),2.));
  bounce+=strip*.42;
 }
 if(curtain>=0.&&localPos.x< -12.8&&localPos.y>1.30&&world.y>3.21&&world.y<6.35){
  // Keep the switchable atlas and add only the colour and orientation
  // response of nearby surfaces in the interactive suite.
  if(angular*hasFurniture>0.){
   vec3 n=vec3(dot(surf.xz,vec2(section.z,-section.w)),surf.y,dot(surf.xz,section.wz));
   vec3 reflected=bounceLight(localPos+.115*n.xz,floorY-.04+.115*n.y,n,0.,0.,0.);
   color*=mix(vec3(1.),clamp(reflected,vec3(.58),vec3(1.45)),.31*angular);
  }
  // The active apartment receives real light maps. Retain direct sunlight,
  // room lamps, reflections and contact AO without a second indirect field.
  if(hasFurniture>.5){
   // Supplemental near-field ambient occlusion for the movable set. Actual
   // object footprints and support heights in metres, measured on the GLB.
   vec3 a=vec3(localPos.x+18.5,world.y-3.25,localPos.y);
   float distanceToBase=1.,height=1.,density=.62;
   if(a.x<.83&&a.z>5.){
    height=.922;
    float can=length(vec2(a.x-.432,abs(a.z-6.83)-.0825))-.065;
    float oil=length(a.xz-vec2(.344,7.031))-.034;
    float pot=length(a.xz-vec2(.348,5.573))-.052;
    float coffee=length(max(abs(a.xz-vec2(.467,5.932))-vec2(.18,.176),vec2(0.)));
    float kettle=length(a.xz-vec2(.437,6.342))-.086;
    distanceToBase=min(kettle,min(min(can,oil),min(pot,coffee)));
   }else if(a.x<1.75&&a.z>4.2&&a.z<4.79){
    height=.808;
    density=.42;
    float plate=length(vec2(abs(a.x-1.335)-.23,a.z-4.575))-.108;
    float cup=length(vec2(abs(a.x-1.41)-.23,a.z-4.384))-.042;
    float bowl=length(a.xz-vec2(.529,4.473))-.096;
    distanceToBase=min(length(a.xz-vec2(.787,4.453))-.061,min(bowl,min(plate,cup)));
   }else if(a.x>4.05&&a.x<4.68&&a.z>7.33&&a.z<7.95){
    height=.423;
    float vase=length(a.xz-vec2(4.233,7.785))-.033;
    float saucer=length(a.xz-vec2(4.46,7.797))-.036;
    float books=length(max(abs(a.xz-vec2(4.343,7.551))-vec2(.114,.128),vec2(0.)));
    distanceToBase=min(books,min(vase,saucer));
   }else if(a.x>3.12&&a.x<3.49&&a.z>6.85&&a.z<8.61){
    height=.686;
    float plant=length(a.xz-vec2(3.36,8.35))-.07;
    float vase=length(a.xz-vec2(3.331,7.239))-.04;
    float glaze=length(a.xz-vec2(3.291,7.06))-.041;
    distanceToBase=min(plant,min(vase,glaze));
   }else if(a.x>3.21&&a.z<1.8){
    height=.553;
    float lamp=length(vec2(abs(a.x-4.461)-.995,a.z-1.581))-.067;
    vec2 book=abs(vec2(abs(a.x-4.295)-.995,a.z-1.676));
    distanceToBase=min(lamp,length(max(book-vec2(.081,.119),vec2(0.))));
   }
   float d=max(0.,distanceToBase);
   color*=1.-density*(1.-smoothstep(.002,.012,abs(a.y-height)))/(1.+1350.*d*d);
  }
 }else if(world.y>3.21&&abs(localPos.x)>3.02&&abs(localPos.y)>1.34){
  vec4 li=texture2D(floorLight,localPos/vec2(38.4,19.2)+.5);
  float atFloor=1.-smoothstep(.08,.96,floorY);
  float lamps=li.g*(.37+.63*smoothstep(.45,2.94,floorY));
  vec3 props=texture2D(contact,localPos/vec2(38.4,19.2)+.5).rgb*hasFurniture;
  float touch=props.r*(1.-smoothstep(.08,.34,floorY));
  float falloff=(1.-.21*li.b)*(1.-.23*atFloor*props.r)*(1.-.47*touch);
  vec3 indirect=vec3(.675,.659,.629)+vec3(.694,.772,.878)*li.r*(weatherMode>4.5?.22:1.)+lamps*vec3(.661,.488,.302);
  float strip=lampsOn*props.g*exp(-6.4*(floorY-1.25)*(floorY-1.25));
  float bedside=lampsOn*props.b*exp(-2.8*(floorY-1.03)*(floorY-1.03));
  float cove=li.b*max(0.,1.-abs(floorY-3.)*2.56);
  indirect+=vec3(.53,.32,.14)*(strip+.66*bedside+.72*cove);
  indirect+=vec3(.133,.048,.006)*li.r;
  if(max(transportReady,angular)*hasFurniture>0.){
   // Offset towards free space to reduce light leaking across walls and cabinets.
   vec3 n=vec3(dot(surf.xz,vec2(section.z,-section.w)),surf.y,dot(surf.xz,section.wz));
   float edge=1.-smoothstep(9.02,9.58,abs(localPos.y));
   if(angular<1.){
   vec3 cell=irradianceAt(localPos+.082*n.xz,floorY-.04+.082*n.y);
   float openness=smoothstep(.17,.87,cell.r);
   float sky=cell.g*(weatherMode>4.5?.07:weatherMode>3.5?.78:weatherMode>2.5?.86:1.);
   float exposure=.784+.343*n.z*sign(localPos.y)+.139*n.y;
   float bulb=cell.b*(.27+.73*cell.b);
   vec3 light=vec3(.288,.253,.216)+openness*vec3(.212,.195,.177);
   light+=sky*exposure*vec3(1.84,1.721,1.575);
   light+=bulb*vec3(1.29,.803,.437)+vec3(.47,.28,.112)*(.63*strip+.45*bedside+.68*cove);
   indirect=mix(indirect,light,transportReady*edge);
   }
   if(angular>0.){
    vec3 incident=bounceLight(localPos+.115*n.xz,floorY-.04+.115*n.y,n,strip,bedside,cove);
    indirect=mix(indirect,incident,angular*edge*.94);
   }
  }
  color=mix(color,color*indirect*falloff+vec3(.014,.009,.004)*lamps,entry);
 }else{
  color=mix(color,color*bounce*vec3(1.027,.997,.978)+vec3(.085,.053,.025)*warm,entry);
 }
 // The interactive suite already has switchable point lights. Keep them
 // authoritative, including the dark state when the resident turns them off.
 if(fittings>0.&&world.y>3.21&&abs(localPos.x)>3.02&&abs(localPos.y)>1.34&&
    !(curtain>=0.&&localPos.x< -12.8&&localPos.y>1.30&&world.y<6.35)){
  mat2 basis=mat2(section.z,section.w,-section.w,section.z);
  vec2 axis=basis*surf.xz,eye=-basis*dir.xz;
  vec3 light=downLights(localPos,floorY-.04,vec3(axis.x,surf.y,axis.y),vec3(eye.x,-dir.y,eye.y));
  color*=mix(vec3(1.),light,entry*fittings*(1.-smoothstep(12.,23.,z)));
 }
 }else if(z<185.){
 if(weatherMode>4.5){
  float windowGlow=smoothstep(.34,1.38,color.r)*smoothstep(.12,.41,color.r-color.b);
  color*=mix(vec3(1.),vec3(.225,.285,.38),entry*(1.-windowGlow)*smoothstep(1.,4.,z));
 }
 float sunHeight=clamp(world.y/31.,0.,1.);
 color*=mix(vec3(1.,.99,.95),vec3(1.1,1.042,1.),sunHeight);
 if(floorLevel>2.&&weatherMode<4.5){
  vec2 eyeXZ=origin.xz-section.xy;
  float nearWindow=smoothstep(7.17,9.35,abs(slotAt(vec2(dot(eyeXZ,vec2(section.z,-section.w)),dot(eyeXZ,section.wz)),origin.y).y));
  float adaptation=entry*smoothstep(2.,9.,z)*(1.-.62*nearWindow);
  // Eyes adapted to the room see brighter daylight through its windows.
  // Ease towards exterior metering as the eye reaches a loggia.
  // Retain the contrast of frames against the sky. Raising the black
  // point as the observer entered a room made the glazing look milky.
  color*=1.+adaptation*mix(.19,.04,nearWindow);
 }
 }

 if(!lowCost){
 vec2 poolPos=world.xz-vec2(0.,1.);
 float distanceEye=length(ray);
 if(vanityDisk.w>0.&&abs(dot(localPos-vanityDisk.xz,vanityNormal))<.0017&&length(vec3(localPos-vanityDisk.xz,world.y-vanityDisk.y))<vanityDisk.w){
  vec3 reflectedRoom=textureLod(vanityGlass,projectSurface(vanityProject,world),.41).rgb;
  float radius=length(vec3(localPos-vanityDisk.xz,world.y-vanityDisk.y))/vanityDisk.w;
  float opacity=.976*(1.-smoothstep(3.,3.94,distanceEye));
  reflectedRoom*=1.095-.14*smoothstep(.945,1.,radius);
  color=mix(color,reflectedRoom*vec3(1.,.973,.953)+vec3(.024,.026,.024),opacity);
 }
 // Intersect the camera ray with the actual plane in metres. A depth
 // quantisation error during yaw should never translate the ripples.
 float footprint=min(.4,distanceEye/max(1.,fovScale*abs(dir.y)));
 bool waterSurface=coverage>.001&&abs(world.y-.4875)<.012&&length(poolPos)<2.876&&distanceEye<52.;
 bool rainy=abs(weatherMode-3.)<.4;
 bool polished=wetVisible>.5&&coverage>.001&&entry>0.&&abs(world.y-floorLevel)<.008&&distanceEye<21.&&
 ((abs(localPos.x)<2.94&&localPos.y>1.27&&localPos.y<9.42)||(abs(localPos.y)<1.3&&abs(localPos.x)<18.43));
 bool satinOak=wetVisible>.5&&coverage>.001&&entry>0.&&floorLevel>2.&&distanceEye<10.&&abs(world.y-floorLevel-.0185)<.006&&abs(localPos.x)>3.04;
 // The floor capture serves parquet and recessed tile at their own heights.
 bool porcelainTile=wetVisible>.5&&coverage>.001&&entry>0.&&floorLevel>2.&&distanceEye<9.&&
    abs(localPos.x)>3.04&&abs(localPos.y)>1.34&&abs(world.y-floorLevel-.041)<.009;
 if(porcelainTile){
  vec2 uv=projectSurface(wetProject,origin+dir*((floorLevel-origin.y)/min(-.0001,dir.y)));
  float grazing=pow(1.-clamp(abs(dir.y),0.,1.),3.);
  vec3 reflected=textureLod(wetMirror,uv,2.12+smoothstep(.6,6.,distanceEye)).rgb;
  float amount=(.119+.355*grazing)*coverage*(1.-smoothstep(5.,9.,distanceEye));
  color=mix(color,min(reflected,vec3(1.54)),amount);
 }
 if(satinOak){
  vec2 uv=projectSurface(wetProject,origin+dir*((floorLevel-origin.y)/min(-.0001,dir.y)));
  float grain=.5+.5*sin(238.*dot(localPos,vec2(.707,.707))+.21*sin(8.*localPos.x));
  float blur=2.46-.95*lacquer+.73*smoothstep(1.,6.,distanceEye)+.18*grain;
  vec3 reflected=textureLod(wetMirror,uv,blur).rgb;
  color=mix(color,min(reflected,vec3(1.64)),coverage*(.075+.035*lacquer+(.35+.13*lacquer)*pow(1.-clamp(abs(dir.y),0.,1.),3.))*(1.-smoothstep(5.,10.,distanceEye)));
 }
 // Worktops, tables and sills: hard level surfaces above the floor mark
 // their sheen in the coverage channel and reflect what stands on them
 // and the wall behind.
 float raised=world.y-floorLevel;
 if(traceOn>.5&&coverage>.001&&entry>0.&&floorLevel>2.&&surf.y>.985&&raised>.2&&raised<1.45&&distanceEye<6.5&&abs(localPos.x)>3.04){
  vec4 top=traceSurface(world,reflect(dir,vec3(0.,1.,0.)),.95,.045);
  float glance=pow(1.-clamp(abs(dir.y),0.,1.),3.);
  color=mix(color,top.rgb,top.a*coverage*(.085+.5*glance)*(1.-smoothstep(4.5,6.5,distanceEye)));
 }
 float horizonLight=pow(1.-clamp(abs(dir.y),0.,1.),3.);
 if(polished){
  vec2 uv=projectSurface(wetProject,origin+dir*((floorLevel-origin.y)/min(-.0001,dir.y)));
  vec3 satin=textureLod(wetMirror,uv,1.67+1.12*smoothstep(2.,16.,distanceEye)).rgb;
  float weight=coverage*entry*(.133+.266*horizonLight)*(1.-smoothstep(14.,21.,distanceEye));
  color=mix(color,min(satin,vec3(.84)),weight);
 }
 bool road=coverage>.001&&rainy&&!polished&&floorLevel<.2&&abs(world.y+.005)<.011&&distanceEye<37.;
 bool evening=abs(weatherMode-1.)<.4;
 vec3 solar=evening?vec3(1.,.5,.175):vec3(1.,.86,.61);
 if(waterSurface){
  vec3 surface=origin+dir*((.4875-origin.y)/min(-.0001,dir.y));
  vec2 q=surface.xz-vec2(0.,1.);
  float r=length(q);
  vec2 slope=waveSlope(q,footprint);
  if(rainy){
   // Staggered concentric rings from small individual impacts.
   vec2 cell=floor(3.*q);
   float phase=fract(clock*.94+fract(dot(cell,vec2(.75487,.56984))));
   vec2 local=fract(3.*q)-.5;
   float radius=length(local);
   float ripple=sin(56.*(radius-.49*phase))*(1.-smoothstep(.02,.15,abs(radius-.43*phase)));
   slope+=.019*ripple*local/max(radius,.01)*(1.-phase)*(1.-smoothstep(.34,.48,radius));
  }
  vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
  // Move samples in the surface plane so a head turn cannot rotate the waves.
  vec2 deformed=surface.xz-slope*min(.61,.235+.046*distanceEye);
  vec2 uv=projectSurface(waterProject,vec3(deformed.x,.4875,deformed.y));
  float roughness=(rainy?1.95:1.11)+1.27*smoothstep(3.,29.,distanceEye);
  vec3 reflection=min(textureLod(waterMirror,uv,roughness).rgb,vec3(.84));
  vec3 diffuse=vec3(0.),specular=vec3(0.);
  float openSky=(weatherMode<1.5||abs(weatherMode-4.)<.4)?beam(world+vec3(0.,.04,0.)):0.;
  sunLight(solar,normal,-dir,49.,.098,.044,diffuse,specular);
  float f=fresnelWater(-dir,normal);
  float inner=1.-smoothstep(.18,.72,r);
  float foam=inner*(.56+.18*sin(23.*r-clock*10.+sin(q.x*21.)+cos(q.y*18.)));
  // Subtle refracted light along rounded wave crests. All features are
  // evaluated at a world position so panning never moves the pattern.
  float caustic=sin(14.8*r-6.8*clock+sin(14.*q.x-2.*clock))*.5+
    .5*cos(dot(q,vec2(13.,-18.))+3.1*clock+sin(9.*q.y+clock));
  // Project into the shallow basin, offsetting the refracted ray by the wave slope.
   vec2 bottom=q+.27*dir.xz/max(.75,abs(dir.y))+slope*.53;
   vec2 joint=abs(fract(bottom*6.25)-.5);
   float grout=smoothstep(.452,.494,max(joint.x,joint.y))*(1.-smoothstep(.005,.025,footprint));
   float tileTint=fract(dot(floor(bottom*6.25),vec2(.217,.819)));
   vec3 bed=(vec3(.014,.106,.124)+color*.29+diffuse*openSky)*(1.-.18*grout+.063*tileTint);
   if(weatherMode>4.5)bed*=vec3(.23,.42,.49);
  bed+=vec3(.092,.148,.14)*pow(max(caustic,0.),4.)*openSky*(1.-smoothstep(.025,.08,footprint));
  vec3 waterColor=mix(bed,reflection,min(.84,.149+.91*f));
  waterColor+=vec3(.21,.265,.25)*foam+specular*openSky;
  color=mix(color,waterColor,coverage*(1.-smoothstep(37.,52.,distanceEye)));
 }else if(road){
  vec2 p=origin.xz+dir.xz*((-.005-origin.y)/min(-.0001,dir.y));
  float puddle=smoothstep(.01,.93,.38+.28*sin(p.x*1.65+sin(p.y))+.25*sin(p.y*1.1+p.x));
  float fade=coverage*(1.-smoothstep(19.,37.,distanceEye))*(1.-smoothstep(.003,.011,abs(world.y+.005)));
  vec2 uv=projectSurface(wetProject,vec3(p.x,floorLevel,p.y));
  vec3 reflectedLight=textureLod(wetMirror,uv,2.24+.92*smoothstep(4.,22.,distanceEye)).rgb;
  float amount=.062+(.167+.124*horizonLight)*puddle;
   vec2 cell=floor(p*2.);
   float age=fract(1.46*clock+fract(dot(cell,vec2(.478,.731))));
   vec2 w=fract(p*2.)-.5;
   float pulse=sin(122.*(length(w)-age*.41))*exp(-80.*abs(length(w)-age*.41))*(1.-age);
   color+=vec3(.083,.103,.123)*pulse*puddle*(1.-smoothstep(3.,14.,distanceEye));
  color=mix(color,mix(color*.76,min(reflectedLight,vec3(.82)),amount),fade);
 }
 if(rainy)color*=vec3(.87,.943,1.035);
 if(weatherMode>4.5&&z<125.&&floorLevel>=0.){
  vec2 at=vec2(abs(world.x),world.z);
  float dz=min(min(abs(at.y+18.),abs(at.y+5.)),min(abs(at.y-7.),min(abs(at.y-21.),abs(at.y-32.))));
  float lowZ=min(min(abs(at.y+14.4),abs(at.y+8.7)),min(abs(at.y-11.3),min(abs(at.y-16.4),min(abs(at.y-24.5),abs(at.y-29.)))));
  float pathDist=length(vec2(at.x-2.55,dz));
  float lowDist=length(vec2(at.x-3.32,lowZ));
  float lamps=3.86*exp(-.16*pathDist*pathDist)+3.24*exp(-1.52*lowDist*lowDist);
  float courtyard=1.-smoothstep(2.7,5.,world.y);
  float timber=length((world.xz-vec2(14.,-7.))*vec2(.43,.84));
  float shine=courtyard*(lamps+3.45*exp(-.67*timber*timber));
  float edge=min(abs(abs(world.z)-21.1),abs(abs(world.x)-26.2));
  shine+=2.51*exp(-edge*edge*.64)*courtyard;
  float litPath=1.-step(abs(localPos.x),18.56)*step(abs(localPos.y),9.46);
  color+=litPath*(min(color,vec3(.173))+.015)*shine*vec3(1.,.665,.34);
  if(litPath<.5)color*=vec3(1.07,.89,.716);
}

 if(evening&&z<120.){
  color*=vec3(1.084,.987,.937);
  // Pendant strings over the two outdoor tables.
  if(world.y>=0.&&world.y<3.1){
   vec2 pt=abs(world.xz-vec2(14.,-7.));
   float spill=exp(-.31*pow(abs(pt.x-2.25),2.)-.48*pt.y*pt.y);
   color+=(min(color,vec3(.29))+.049)*vec3(.92,.53,.237)*spill;
  }
 }
 }
 // A thin leg can be narrower than a few baked texels. Its measured
 // footprint also occludes the last centimetres of the floor reflection.
 if(curtain>=0.&&hasFurniture>.5&&abs(world.y-3.276)<.012){
  vec2 at=localPos+vec2(18.5,0.);
  float occlusion=0.;
  if(at.x>4.63&&at.x<5.66&&at.y>6.38&&at.y<8.78){
   vec2 d=abs(at-vec2(5.12617,7.56701))-vec2(.2985,.9985);
   float height=at.x>5.12617?.0185:.035;
   float edge=length(max(abs(d)-vec2(.0122,.016),vec2(0.)));
   occlusion=.66*(1.-smoothstep(.001,.005,abs(world.y-3.25-height)))/(1.+3900.*edge*edge);
  }else if(at.x>.77&&at.x<1.91&&at.y>4.35&&at.y<5.21){
   // The upholstered chairs have different front and rear leg rake.
   // Distances are to the deployed contact patches, in local metres.
   vec2 d=at-(at.x<1.335?vec2(1.105,4.727):vec2(1.565,5.012));
   d.x=abs(d.x);
   vec2 front=abs(d-vec2(.16500,-.2160))-vec2(.0150,.0132);
   vec2 rear=abs(d-vec2(.15218,.1410))-vec2(.0150,.0132);
   float edge=min(length(max(front,vec2(0.))),length(max(rear,vec2(0.))));
   occlusion=.54*(1.-smoothstep(.001,.004,abs(world.y-3.2685)))/(1.+5400.*edge*edge);
  }
  color*=1.-occlusion;
 }
 // Use the sun's shadow map for the direct component. Curtains, furniture
 // and the building opposite can interrupt the beam. Keep the shaded side
 // cooler and leave the baked indirect light and evening lamps in place.
 if(entry>.01&&floorLevel>2.&&abs(localPos.x)>3.04&&abs(localPos.x)<18.5&&
    abs(localPos.y)>1.4&&abs(localPos.y)<9.35&&world.y>=floorLevel&&world.y<floorLevel+3.05&&
    (weatherMode<1.5||abs(weatherMode-4.)<.4)&&visible.a<=1.){
  float facing=clamp(dot(surf,sunVec),0.,1.);
  float direct=facing>0.?beam(world+.026*surf)*facing:0.;
  vec3 sunny=weatherMode<.5?vec3(.74,.56,.33):vec3(.61,.36,.16);
  color*=mix(vec3(1.),vec3(.95,.967,.99)+sunny*direct,entry);
 }
 // Work in linear light until the film pass. Match the outside illuminant
 // continuously over the existing entrance transition. The warm fixtures
 // share one response across weather, with their own highlight headroom.
 float emitter=clamp(visible.a-1.,0.,1.);
 // By day a lamp below the ceiling is switched off: its shade and bulb
 // keep their colour without the glow.
 if(emitter>0.&&lampsOn<.5&&world.y>3.21&&abs(localPos.x)>3.02&&abs(localPos.x)<18.53&&
    abs(localPos.y)>1.34&&abs(localPos.y)<9.59&&mod(world.y+.04,3.25)<2.6){
  color*=mix(1.,.66,emitter);emitter=0.;
 }
 color=max(vec3(0.),color);
 float luma=dot(color,vec3(.2126,.7152,.0722));
 color=mix(vec3(luma),color,.91);
 color*=mix(vec3(.94,.99,1.045),vec3(1.035,1.012,.985),smoothstep(.035,.54,luma));
 color=pow(color,vec3(1.218))*1.19;
 float exterior=1.-entry;
 vec3 response=vec3(1.);
 if(weatherMode<.5){
  response=mix(vec3(.981,1.135,1.31),vec3(1.014,1.134,1.24),smoothstep(.21,1.18,luma));
 }else if(weatherMode<1.5){
  response=vec3(.299,.536,.598);
 }
 color*=mix(vec3(1.),response,exterior*(1.-emitter));
 color*=1.+emitter*mix(1.32,weatherMode<.5?.86:2.75,exterior);
 gl_FragColor=vec4(color,1.);
 }`})
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 const capture=new T.WebGLCubeRenderTarget(mobile?128:256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const courtCamera=new T.CubeCamera(.16,340,capture)
 courtCamera.position.set(0,5,4)
 if(store.gpu&&hdr)roomProbes=(await import('./reflections.js?v=render1')).rooms({
  renderer,scene,sky,camera,roots,mats,clip:clipRoom,restore:restoreRoom,
  // Probe boxes and eyes follow the rooms to where they are drawn.
  place:v=>{const [x,z]=real.toTrue(v.x,v.y,v.z);v.x=x;v.z=z;return v}})
 function refreshRooms(){
  const loc=state(),p=layouts[loc.apt]
  if(!p){roomProbes.release();return}
  const suite=insidePilot(loc)
  const loaded=id=>readyRooms.has((suite?'interactive/':'shared/')+loc.apt+'-'+id)
  const ready=requested===furnished&&(!requested||loaded(loc.roomKey||'h'))&&
   (!suite||lighting.active)&&!store.refining&&abs(suiteLight-Number(suite))<.01
  const version=ready&&[climate,furnished,suite&&hinges,suite&&home?.drapes,
   mats.marble.normalMap?.id,mats.stone.normalMap?.id,mats.parquet.map?.id,
   suite&&lighting.daylight,suite&&lighting.practical,suite&&lighting.lightMapIntensity,
   suite&&lighting.fixtures.map(l=>l.level)].join('/')
  roomProbes.update(loc,p,fix.children[floorIndex-1].matrixWorld,version,loaded,roomKey=>{
   if(suite){
    pilot.update(true,{roomKey},furnished,home?.dimmer||0,climate)
    roots[0].updateMatrixWorld(true)
    solarRig.syncFixtures()
   }
  },suite&&home?.drapes&&home.sashEdge,doorList[loc.apt].door.userData.open,roomVersion+readyRooms.size,then,suite)
 }
 if(roomProbes)store.coat=roomProbes.coat
 // Composite jets before the lens to keep refraction, reflections and spray registered.
// A depth-reprojected shutter uses the previous pose, never the previous colour.
// No history trails on swinging doors, or jitter while reading wall labels.
const composed=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:hdr?T.HalfFloatType:T.UnsignedByteType})
const finish=ctx?await (await import('./camera-finish.js?v=5')).cameraFinish(renderer,scene,camera,rt,mobile):null
const finalPass=new T.Scene(),previous=new T.Matrix4(),current=new T.Matrix4(),inverse=new T.Matrix4()
let historyReady=false
const optics={...uniforms,source:{value:composed.texture},surface:{value:rt.texture},reproject:{value:new T.Matrix4()},
 lensFx:{value:new T.Vector4()},displayFx:{value:new T.Vector4()},settle:{value:0}}
const lensMaterial=new T.ShaderMaterial({uniforms:optics,depthTest:false,depthWrite:false,
 vertexShader:shader.vertexShader,
 fragmentShader:`
 varying vec2 coord;
 uniform sampler2D source,depthImg,surface;
 uniform vec2 pixel;
 uniform mat4 reproject;
 uniform vec4 lensFx,displayFx;
 uniform vec2 sampleShift;
 uniform float settle;
 vec3 sampleAt(vec2 uv){return texture2D(source,uv).rgb;}

 void main(){
  vec2 q=2.*coord-1.;
  float r2=dot(q*q,displayFx.xy);
  // The resolved image sits on the unjittered grid. Depth and the emitter
  // mask stay where the subpixel shift drew them.
  vec2 plain=.5+.5*q*(1.+lensFx.x*(r2-1.)),uv=plain-pixel*sampleShift,still=mix(uv,plain,settle);
  vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
  vec3 c=sampleAt(still),n=sampleAt(still+y),s=sampleAt(still-y),e=sampleAt(still+x),w=sampleAt(still-x);
  vec3 mean=(n+s+e+w)*.25;
  vec3 lo=min(min(n,s),min(e,w)),hi=max(max(n,s),max(e,w));
  float range=luminance(max(hi,c)-min(lo,c));
  // A bright isolated sample on a moving rail needs less sharpening.
  // Only blend the high-contrast outliers, using the existing four taps.
  float spike=abs(luminance(c-mean));
  float edge=smoothstep(.038,.18,spike)*smoothstep(.05,.28,range);
  c+=clamp(c-mean,-.052,.052)*lensFx.z*(1.-smoothstep(.115,.42,range))*(1.-edge);
  c=mix(c,mean,edge*.29);
  if(lensFx.y>0.){
   float z=texture2D(depthImg,uv).r;
   vec4 old=reproject*vec4(still*2.-1.,z*2.-1.,1.);
   vec2 motion=(old.xy/max(.001,old.w)*.5+.5-still)*lensFx.y;
   float pixels=length(motion/pixel);
   motion*=min(1.,displayFx.w/max(.001,pixels));
   if(pixels>.38&&old.w>0.){
    vec2 dir=motion*.41;
    vec3 trail=sampleAt(still-dir)+sampleAt(still+dir);
    trail+=sampleAt(still-dir*.47)+sampleAt(still+dir*.47);
    c=mix(c,trail*.25,.58*smoothstep(.38,1.55,pixels));
   }
  }
  float sourceMask=clamp(texture2D(surface,uv).a-1.,0.,1.);
  gl_FragColor=vec4(max(vec3(0.),c*lensFx.w),sourceMask);
 }`})
finalPass.add(new T.Mesh(new T.PlaneGeometry(2,2),lensMaterial))
// Temporal resolve is optional. Keep freshly revealed edges and moving leaves
// within the range of the current neighbourhood, reject disoccluded pixels.
const taaPass=new T.Scene()
let previousRT,currentRT,sequence=0,taa=false,continuous=false,traceValid=false,historyDoors=-1
const subpixel=new T.Vector2()
const temporal={
 colorBuffer:{value:composed.texture},depthImg:uniforms.depthImg,pixel:uniforms.pixel,
 history:{value:null},reproject:optics.reproject,weight:{value:0},steady:{value:0},settle:optics.settle,sampleShift:uniforms.sampleShift}
const temporalMaterial=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:temporal,vertexShader:shader.vertexShader,
 fragmentShader:`
 varying vec2 coord;
 uniform sampler2D colorBuffer,depthImg,history;
 uniform mat4 reproject;
 uniform float weight,steady,settle;
 uniform vec2 pixel,sampleShift;
 void main(){
   // History is kept on the unjittered grid: read this frame where its
   // subpixel shift drew the pixel. A still view then lands on the same
   // texel every frame and settles, instead of outlines shimmering.
   vec2 p=coord-pixel*sampleShift*settle,dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
   float z=texture2D(depthImg,p).r;
   vec3 c=texture2D(colorBuffer,p).rgb;
   vec4 old=reproject*vec4(coord*2.-1.,z*2.-1.,1.);
   vec3 at=old.xyz/max(.0001,old.w)*.5+.5;
   if(weight>0.&&old.w>0.&&all(greaterThan(at.xy,vec2(.001)))&&all(lessThan(at.xy,vec2(.999)))){
    vec4 h=texture2D(history,at.xy);
    vec3 u=texture2D(colorBuffer,p+dy).rgb,d=texture2D(colorBuffer,p-dy).rgb;
    vec3 l=texture2D(colorBuffer,p-dx).rgb,r=texture2D(colorBuffer,p+dx).rgb;
    vec3 lower=min(c,min(min(u,d),min(l,r))),upper=max(c,max(max(u,d),max(l,r)));
    vec3 past=clamp(h.rgb,lower,upper);
    float disocclusion=smoothstep(.014,.058,abs(h.a-sqrt(max(0.,1.-at.z))));
    float motion=length((at.xy-coord)/pixel);
    float diff=length(h.rgb-past);
    // Hold more history while the view is at rest, the usual amount in motion.
    float hold=mix(max(weight,steady),weight,smoothstep(.22,1.35,motion));
    float s=hold*(1.-.67*smoothstep(2.,21.,motion))*(1.-smoothstep(.055,.27,diff));
    c=mix(c,past,s*(1.-disocclusion));
   }
   gl_FragColor=vec4(c,sqrt(max(0.,1.-z)));
 }`})
taaPass.add(new T.Mesh(new T.PlaneGeometry(2,2),temporalMaterial))
const fullQuality=()=>cfg.quality==='high'||cfg.quality==='ultra'
const classicLook=new URLSearchParams(globalThis.location?.search||'').get('look')==='classic'
// The resolve settles on a still view, so outlines stop shimmering.
// ?taa=plain or ?look=classic keeps the earlier resolve for comparison.
const steadyResolve=!classicLook&&new URLSearchParams(globalThis.location?.search||'').get('taa')!=='plain'
const adaptiveHigh=(w,h)=>cfg.quality==='auto'&&!constrained&&!mobile&&autoScale===1&&w*h<=2400000
function prepareImage(w,h){
 const adaptive=adaptiveHigh(w,h)
 taa=!!renderer.getContext&&(fullQuality()||adaptive)&&!lowMotion
 if(taa){
  if(!currentRT){
   currentRT=new T.WebGLRenderTarget(w,h,{depthBuffer:false,type:hdr?T.HalfFloatType:T.UnsignedByteType})
   previousRT=currentRT.clone()
  }
  if(currentRT.width!==w||currentRT.height!==h){
   for(let t of [currentRT,previousRT])t.setSize(w,h)
   continuous=traceValid=false
  }
  // Keep the depth, reflection cameras and colour samples on one grid.
  // Alternating the projection exposed opposing sides of thin frames.
  if(steadyResolve)subpixel.set(0,0)
  else{
   const n=sequence++%4
   subpixel.set([-.125,.375,-.375,.125][n],[.375,.125,-.125,-.375][n])
   if(adaptive)subpixel.multiplyScalar(.73)
  }
 }else{
  if(previousRT){previousRT.dispose();currentRT.dispose();previousRT=currentRT=null}
  subpixel.set(0,0);continuous=traceValid=false
 }
 uniforms.sampleShift.value.copy(subpixel)
 camera.projectionMatrix.elements[8]=subpixel.x*2/w
 camera.projectionMatrix.elements[9]=subpixel.y*2/h
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}
function resolveImage(){
 if(!taa){optics.source.value=composed.texture;return}
 temporal.history.value=previousRT.texture
 // Camera reprojection cannot track a handle sliding across a stationary
 // wall. Limit history during hinge and door motion, even at a still eye.
 const moving=historyDoors!==doorRevision
 historyDoors=doorRevision
 temporal.weight.value=historyReady&&continuous&&rig.settled?(moving?.18:fullQuality()?.674:.52):0
 temporal.steady.value=steadyResolve&&!moving?.9:0
 renderer.setRenderTarget(currentRT);renderer.render(taaPass,ortho)
 optics.source.value=currentRT.texture
 continuous=traceValid=true
 const swap=previousRT;previousRT=currentRT;currentRT=swap
}

function finishFrame(dt){
 // Reproject between unjittered views, matching the resolved history.
 const lens=camera.projectionMatrix.elements,shiftX=lens[8],shiftY=lens[9]
 if(steadyResolve)lens[8]=lens[9]=0
 current.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 lens[8]=shiftX;lens[9]=shiftY
 optics.settle.value=taa&&steadyResolve?1:0
 inverse.copy(current).invert()
 optics.reproject.value.multiplyMatrices(previous,inverse)
 previous.copy(current)
 resolveImage()
 const fast=lowQuality()||(mobile&&!fullQuality())
 const shutter=historyReady&&rig.settled&&dt>.0001&&dt<.079?min(.76,.010/dt)*cfg.blur*.01:0
 historyReady=true
 const aspect=camera.aspect,weight=aspect*aspect/(1+aspect*aspect)
 optics.lensFx.value.set(distortion(),shutter,cfg.sharp*.008,Math.pow(2,exposureBias+cfg.ev/10))
 optics.displayFx.value.set(weight,1-weight,0,fast?2.8:5.6)
 renderer.setRenderTarget(finish?.ping||null);renderer.render(finalPass,ortho)
 finish?.display(composed,dt)
}

 // Queue material programs in parallel while the loading view is still
 // interactive. The receiver hooks and light count must match the first draw.
 if(ctx&&renderer.extensions.has('KHR_parallel_shader_compile'))warmStart=async()=>{
  warmStart=null
  solarRig?.update()
  const list=[],seen=new Set()
  scene.traverseVisible(m=>{
   if(!m.isMesh||!m.material||seen.has(m.material)||Array.isArray(m.material))return
   seen.add(m.material);list.push(m)
  })
  await store.prime(list)
 }
 let probeWeather=-1,previousMode
 // ?perf=msaa2,mirror2,... switches single costs off, to measure them.
 const perf=new Set((new URLSearchParams(globalThis.location?.search||'').get('perf')||'').split(','))
 let perfFrame=0
 paint=dt=>{let {width:w,height:h}=view
 if(lampDepth.value&&fittings.value<1)fittings.value=min(1,fittings.value+dt*2.4)
 if(flux.value&&angular.value<1)angular.value=min(1,angular.value+dt*2.15)
 if(transport.value&&transportReady.value<1)transportReady.value=min(1,transportReady.value+dt*2.5)
 if(probeWeather!==climate||previousMode!==cfg.quality||!rig.settled)historyReady=continuous=false
 previousMode=cfg.quality
 const eco=uniforms.lowCost.value=lowQuality()
 // Reduce multisample storage under sustained load. Keep manual High and
 // Ultra at four samples and retain the full desktop temporal resolve.
 let count=eco?0:min(sampleLimit,fullQuality()?4:autoScale<=.7?0:mobile||cfg.quality==='balanced'||autoScale<1?2:4)
 if(perf.has('msaa2'))count=min(count,2)
 if(perf.has('msaa0'))count=0
 if(rt.samples!==count){rt.dispose();rt.samples=count}
 if(composed.width!==w||composed.height!==h){composed.setSize(w,h);historyReady=false}
 if(fountain)fountain.water.material.uniforms.inexpensive.value=eco
 const shafts=(fullQuality()||adaptiveHigh(w,h))&&!parked&&!perf.has('noshafts')
 wingBatches()
 elevations?.update(roots[focus],floorIndex)
 solarRig?.update()
 solarRig?.motes(shafts)
 updateWorld()
 if(probeWeather!==climate&&renderer.coordinateSystem!==undefined){
  // Avoid a feedback loop while rendering into the same texture.
  reflection.value=null
  sky.position.copy(courtCamera.position);sky.updateMatrixWorld()
  try{courtCamera.update(renderer,scene);probeWeather=climate}
  finally{reflection.value=capture.texture;sky.position.copy(camera.position);sky.updateMatrixWorld()}
 }
 if(rt.width!==w||rt.height!==h)rt.setSize(w,h)
 prepareImage(w,h)
 const [cx,cz,angle]=scene.userData.indoor||[800,800,0]
 uniforms.curtain.value=lighting.active?(home?.dimmer||0):-1;uniforms.entry.value=airInfo.entry;uniforms.hasFurniture.value=furnished?1:0
 uniforms.section.value.set(cx,cz,cos(angle),sin(angle))
 uniforms.pixel.value.set(1/w,1/h);uniforms.fovScale.value=h*camera.projectionMatrix.elements[5]*.5
 thinLine.value=2.8/h
 roomView=renderer.shadowMap.needsUpdate?null:roomForEye()
 camera.updateMatrixWorld()
 if(roomProbes&&renderer.shadowMap.needsUpdate===false)refreshRooms()
 renderer.setRenderTarget(rt)
 let enclosed=false
 try{
  enclosed=clipRoom(camera)
  if(!renderer.shadowMap.needsUpdate){
    if(streetActive&&focus<0){
     clipFrustum.setFromProjectionMatrix(clipMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
     for(const item of streetSections)clipSections(item)
    }
   clipBeds(camera)
   elevations?.select(camera)
  }
  renderer.render(scene,camera)
 }finally{elevations?.restore();restoreRoom()}
 // Use the fine shadow texels for mullions and sills, the district map
 // for wet streets. Match the transform and tap spacing to the same map.
 const shadow=solarRig&&floorIndex>0&&!parked?solarRig.near.shadow:sun.shadow
 uniforms.shadeTex.value=shadow.map.texture
 uniforms.shadeMatrix.value=shadow.matrix
 uniforms.shadeStep.value=1/shadow.mapSize.x
 frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 const floor=uniforms.floorLevel.value=parked?-4.1:floorIndex*H
 const courtVisible=!enclosed&&(!roomView||roomView.seesBasin)
 const seesPool=courtVisible&&frustum.intersectsSphere(pool)&&camera.position.distanceToSquared(pool.center)<55*55
 const seesSpray=courtVisible&&frustum.intersectsSphere(jetBounds)&&camera.position.distanceToSquared(pool.center)<55*55
 const particleCount=fountain?.update(dt,eco,seesSpray)||0
 if(eco){disk.w=0;uniforms.wetVisible.value=0}else{
 mirrorInView(floor)
 // Cull using the complete marble areas. A partial sphere at the nearest door
 // misses oblique views of the corridor and causes highlights to switch on yaw.
 const here=focus<0?null:local(camera.position.x,camera.position.z,focus)
 const nearHall=here&&(abs(here[0])<3.3||abs(here[1])<1.55)
 const needFloor=!perf.has('nomirror')&&(parked||(floorIndex>0&&(fullQuality()||adaptiveHigh(w,h)))||(climate===3&&floorIndex===0)||(airInfo.entry>0&&(
  !here||nearHall||seesMarble(0,0,18.53,1.36,floor)||seesMarble(0,5.35,3.04,4.15,floor))))
 uniforms.wetVisible.value=needFloor?1:0
 if(needFloor&&!(perf.has('mirror2')&&perfFrame++%2))floorView.capture(floor)
 if(seesPool)poolView.capture(.4875)
 }
 // Full-screen passes overwrite their destination. SMAA explicitly clears
 // its edge attachment for pixels discarded by edge detection.
 const auto=renderer.autoClear
 renderer.autoClear=false
 try{
 if(finish){
  uniforms.pic.value=finish.shade(eco||perf.has('lowfx'),lighting.active)
  if(shafts&&solarRig)uniforms.pic.value=solarRig.shafts(finish.ping,rt.depthTexture,airInfo.entry)
 }
 // Contact reflections read the last resolved frame and its view.
 const traced=taa&&traceValid&&!!previousRT&&!eco&&classicLook===false
 uniforms.traceOn.value=traced?1:0
 uniforms.lacquer.value=classicLook?0:.4
 if(traced){uniforms.traceMap.value=previousRT.texture;uniforms.traceMatrix.value.copy(previous)}
 renderer.setRenderTarget(composed);renderer.render(pass,ortho)
 // Translucent streams test the current depth buffer but are neither reflected
 // nor composited as a patch of water at the back of the basin.
 if(airInfo.spray.n||particleCount){
 sprayDepth.value=rt.depthTexture;sprayScreen.value.set(1/w,1/h)
 renderer.render(jetScene,camera)
 }
 finishFrame(dt)
 }finally{renderer.autoClear=auto}
 }

 }
 // Ease from courtyard to lobby across the approach, including just outside the door.
 let suiteLight
 function entryLighting(dt=0){
 let b=focus,amount=focus>=0?1:0
 if(focus<0)for(let i=0;i<blocks.length;i++){
  const [x,z]=local(pos.x,pos.z,i)
  if(z<=9.18)continue
  const q=clamp(1-hypot(max(0,abs(x)-1.15)*2,max(0,z-10.58),max(0,10.58-z)*5)/7,0,1)
  if(q>amount){b=i;amount=q}
 }
 const mix=airInfo.entry=amount*amount*(3-2*amount)
 scene.userData.indoor=blocks[b]
 const ext=[.83,.82,1.85,1.49,1.37,.21][climate]
 ambient.intensity=ext+([1.74,1.82,2.07,2.13,1.97,1.94][climate]-ext)*mix
 const suite=lighting.active?1:0
 suiteLight=suiteLight==null||!dt?suite:suiteLight+(suite-suiteLight)*(-Math.expm1(-dt*4.4))
 ambient.intensity*=1-.58*suiteLight
 const skyGain=lighting.active?lighting.daylight:1
 ambient.intensity*=skyGain;sun.intensity=solarGain*skyGain;scene.environmentIntensity=reflectionGain*skyGain
 if(parked)ambient.intensity=1.63
 }
 let lastLabel=''
 const survey=store.headless?null:globalThis.roomSurvey({
  T,layouts,objects:()=>focus===0&&floorIndex===1?suiteMeasures:store.layout.measures,fixtures,camera,H,active,
  // Footprints are outlined where the furniture is drawn.
  world:(x,z,b)=>{const [u,v]=world(x,z,b);return real.toTrue(u,floorIndex*H+.065,v)}
 })
 // One frame request at a time. A jump from the map pauses and resumes within
 // a single frame; without the handle the old request survived and every
 // jump added one more full render per frame.
 let frameRequest=0
 function render(time){
 if(!playing)return
 frameRequest=requestAnimationFrame(render)
 const dt=clamp((time-then)/1000,0,.1);then=time
 if(!active())return
 let key=k=>keys[k]?1:0
 monitor(dt);const turnKey=key('ArrowLeft')-key('ArrowRight')
 let x=key('KeyD')-key('KeyA')+joy.x,z=key('KeyS')-key('KeyW')+key('ArrowDown')-key('ArrowUp')+joy.y+mouseWalk
 if(seated&&(x||z))act('stand')
 const fast=key('ShiftLeft')||key('ShiftRight')
 rig.beginFrame(dt,turnKey)
 const parts=Math.ceil(dt*120-1e-7)
 for(let step=0;step<parts;step++)simulate(dt/parts,x,z,fast,turnKey)
 const support=feet(),surface=footing()
 const loc=state()
 trueFlats()
 sound?.update(pos,yaw,focus>=0,surface==='stone'||surface==='stairs',surface==='lawn',climate===3&&!parked,climate===5,parked,
  loc.roomKey,loc.apt===0&&special()?(home.windowOpening||0)*(loc.roomKey==='l'?1:.28):0)
 if(focus>=0&&floorIndex){
 let [X,Z]=local(pos.x,pos.z,focus)
 // Steps since the last frame, to tell walking up to a door from standing
 // near one. A jump from the map is not a step.
 const [lastX,lastZ,lastSpot]=doorList.last||[X,Z,''],spot=focus+'/'+floorIndex
 const stepX=X-lastX,stepZ=Z-lastZ,jumped=lastSpot!==spot||hypot(stepX,stepZ)>1.5
 doorList.last=[X,Z,spot]
 // Doors on the landing answer to where the visitor is drawn.
 const [shownX,shownZ]=real.toTrue(pos.x,pos.y+1.2,pos.z),[seenX,seenZ]=local(shownX,shownZ,focus)
 for(let {x,z,door,dx,dz,ux,uz,deep} of doorList){
  const d=deep?hypot((X-x)/ux,(Z-z)/uz):hypot(seenX-x,seenZ-z),state=door.userData
  let target
  if(deep){
   // A door at the end of a passage stays shut until someone walks up to
   // it, and shuts again behind them: from the hall it is a closed front
   // door, not a view down the passage.
   const pace=d>.01&&dt>0?((x-X)*stepX/(ux*ux)+(z-Z)*stepZ/(uz*uz))/(d*dt):0,was=state.want||0
   if(d<.5)state.want=1
   else if(d>1.9||jumped)state.want=0
   else if(pace>.25)state.want=1
   else if(pace<-.25&&d>.75)state.want=0
   target=state.want||0
   if(target!==was&&(target||d<2.8))sound?.entrance?.(!!target,true)
  }else{
   target=clamp((2.4-d)/1.3,0,1)
   // Play once per pass, with hysteresis when standing in the doorway.
   if(d<2.18&&!state.audible){state.audible=true;sound?.entrance?.(true,true)}
   if(d>2.36&&state.audible){state.audible=false;if(d<2.8)sound?.entrance?.(false,true)}
  }
  const delta=target-state.open
  if(abs(delta)<.00032)continue
  const open=state.open+=delta*min(dt*(deep?9:14),1)
  door.position.set(x+dx*open,0,z+dz*open)
  door.updateMatrixWorld(true);slideRevision++;doorRevision++
 }
 }
 approachEntrances(dt)
 if(time>retryAt)approach(loc)?.catch(loadError)
 nearbyArt()
 globalThis.onRoomNote?.(noteTarget(loc))
 let {room}=loc,label=parked?blocks[focus][3]+' · −1 · Паркинг':focus<0?room:blocks[focus][3]+' · '+(floorIndex+1)+' этаж · '+room
 if(label!==lastLabel){$('furn').hidden=focus<0||floorIndex===0;$('loc').innerText=lastLabel=label;$('lift').hidden=focus<0}
 cameraPose(dt,support)
 if(home){
  const [u,w]=local(pos.x,pos.z,0)
  home.update(dt,loc,u+18.5,w,seated,!!support,locked()||freeLook,climate,lighting)
  if(special()&&loc.apt===0&&!showed){showed=true;say(mobile?'Коснитесь мебели, штор или окна':'Нажмите на предмет · В режиме обзора нажмите R',3900)}
 }
 lighting.onFloor=store.gpu&&focus===0&&floorIndex===1
 lighting.lampsOn=lampsOn.value=climate===1||climate===5?1:0
 pilot?.update(insidePilot(loc),loc,furnished,home?.dimmer||0,climate)
 flatLamps(loc,dt)
 lamps.visible=lighting.active
 airInfo.furnished=furnished;airInfo.floor=floorIndex;airInfo.doorRevision=doorRevision;water(time);entryLighting(dt)
 const targetEV=airInfo.entry*(climate===0?.075:.203)+[.0,.04,.014,.01,.04,.19][climate]
 exposureBias+=(targetEV-exposureBias)*(1-Math.exp(-dt*(targetEV>exposureBias?1.86:3.8)))
 airInfo.quality=cfg.quality
 if(!renderer.isWebGLRenderer&&view.style)view.style.filter='brightness('+Math.pow(2,(cfg.ev/10+exposureBias)*.5).toFixed(3)+')'
 paint(dt)
 survey?.(loc,requested)
 }
 return {go,state,stop,toggle,weather,jump,prepare,noteTarget,elevator:rig.elevator,releaseControls,play(){if(!playing){playing=true;then=performance.now();cancelAnimationFrame(frameRequest);frameRequest=requestAnimationFrame(render)}},pause(){playing=false;cancelAnimationFrame(frameRequest);stop()}}
}
