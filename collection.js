import * as T from './vendor/three.module.min.js'
import {grain} from './grain.js'

// Positive quarter turns follow the plan's +X, +Z, -X, -Z convention.
const palette={
 bayLeaf:[0x49653b],clayPot:[0xb76e4e],inkBook:[0x404d58],linenBook:[0xe8d5b7],lemon:[0xf3c139],peach:[0xd9803d],bread:[0xc98b48],oat:[0xefd196],
 ebony:[0x624938],rush:[0xc49962,'linen'],
 creamWool:[0xf4efe6,'linen'],softOak:[0xe2cab0,'ash'],blackOak:[0x897d72,'walnut'],ashGrey:[0xaeb2ae,'linen'],
 damask:[0xfff7ed,'damask'],thorHob:[0xffffff,'thorHob'],oven:[0xffffff,'oven'],
 ivoryAsh:[0xfff4e6,'ash'],moss:[0x42594f,'linen'],ochre:[0xae704a,'linen'],indigo:[0x34485c,'linen'],
 walnutDark:[0xab8c74,'walnut'],oyster:[0xe8dfc9],oxide:[0x915840],lagoon:[0x375b59],graphite:[0x545357],biscuit:[0xe0bb93,'linen'],wine:[0x874d47,'linen'],ink:[0x445769,'linen'],oliva:[0x6a7757,'linen'],
 hobTrim:[0xdbd7cd],bronze:[0x746658],nickel:[0xdbd7cd],smoke:[0x262729],glass:[0x24282b],silk:[0xded6c7],case:[0x9a8165,'ash'],
 kOak:[0xfff0da,'kOak'],scandiOak:[0xe6ccb0,'scandi'],scandiFrame:[0x907e6d,'scandi'],
 miele:[0xffffff,'miele'],hob:[0xf2f2f2,'hob'],lightstrip:[0xffedbe],
 saddle:[0xe1c3ae,'leather'],rialtoWood:[0xfce6ce,'rialto'],boardOak:[0xe8d6c5,'board'],nyjoOak:[0xfff7e6,'nyjo'],
 sage:[0x919c8c],taupe:[0xb0a193],citrus:[0xe6b448],leaf:[0x748552],
 velvet:[0xb28f77,'linen'],brass:[0xc6a97d],marble:[0xfff9ed,'marble'],leather:[0xcfaa88],ash:[0xf2e4ce,'ash'],lacquer:[0xdad3c4],
 denim:[0x758c9e,'linen'],shell:[0xe4d2b7,'linen'],fern:[0x859278,'linen'],saffron:[0xd8a14e,'linen'],clay:[0xc58569,'linen'],
 flax:[0xffffff,'linen'],walnut:[0xe6dacc,'walnut'],timber:[0xd9c7b4,'timber'],
 iron:[0x5c5852],hide:[0x685548],edge:[0xb19a80],stone:[0xbbb5a6,'linen'],
 rust:[0xd78058,'linen'],percale:[0xfffefa,'linen'],quilt:[0x9eaaaa,'linen'],throw:[0x62716d,'linen']
}
const softParts=new Set(['rust','percale','quilt','throw'])
// Motifs are painted once in object UVs. Mipmaps filter fine brushwork at a distance.
const glazes={
 dishOlive:['#f7f2df','#758256','#c4a15b',1],oliveGlaze:['#c4c6a0','#758256','#f7f2df',1],
 dishFern:['#fff9ef','#2b5546','#91a674',2],fernGlaze:['#789a85','#2b5546','#fff9ef',2],
 dishSand:['#f1e0c6','#965c39','#e7b875',3],sandGlaze:['#d6b088','#965c39','#f1e0c6',3],
 dishWave:['#fbf5e7','#164e67','#339699',4],blueGlaze:['#256779','#164e67','#fbf5e7',4],
 dishCopper:['#f8e2c9','#963d1c','#da8743',5],copperGlaze:['#b66541','#963d1c','#f8e2c9',5],
 dishMist:['#e8ece9','#3e505f','#9ab1b9',6],mistGlaze:['#7c959c','#3e505f','#e8ece9',6],
 dishHoney:['#fff4d3','#c17b21','#677648',7],honeyGlaze:['#e2ad49','#c17b21','#fff4d3',7],
 dishInk:['#fffbeb','#163d72','#3c81a2'],dishOchre:['#fff5dd','#a94223','#db9443'],
 dishLeaf:['#eaeedb','#15504f','#609684'],inkGlaze:['#faf6e6','#183d6d','#417799'],
 jadeGlaze:['#589688','#165753','#94c2ac'],ivoryGlaze:['#fff3d7','#735540','#be9952'],
 rustGlaze:['#b65933','#54281f','#eca95a']
}
function paint(id){
 const [base,ink,accent]=glazes[id],tile=document.createElement('canvas')
 tile.width=tile.height=512
 const c=tile.getContext('2d'),tau=2*Math.PI
 c.fillStyle=base;c.fillRect(0,0,512,512)
 const ring=(r,w,col)=>{
  c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 function leaf(x,y,w,h,a,col){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=col
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-w,-h*.35,-w*.38,-h*.75,0,-h)
  c.bezierCurveTo(w*.6,-h*.66,w,-h*.2,0,0);c.fill();c.restore()
 }
 if(id.startsWith('dish')){
  c.translate(256,256)
  const style=glazes[id][3]
  if(style){
   // Fine olive sprigs, jade palm leaves, stoneware, waves, diamonds, pinstripes and citrus.
   ring(249,8,ink);ring(235,3,accent)
   if(style===1||style===2){
    ring(197,3,ink)
    for(let j=0;j<24;j++){
     c.rotate(tau/24)
     leaf(0,-197,14,style===1?36:50,.68,ink)
     leaf(0,-197,11,29,2.1,accent)
    }
    if(style===2)for(let j=0;j<6;j++){c.rotate(tau/6);leaf(0,0,46,133,.4,ink)}
   }else if(style===3||style===6){
    for(const r of style===3?[222,206]:[228,218,208,176,167,56])ring(r,style===3?6:3,r%4?ink:accent)
   }else if(style===4){
    c.lineWidth=7
    for(let i=0;i<4;i++){
     c.beginPath();c.strokeStyle=i%2?ink:accent
     for(let j=0;j<=180;j++){
      const a=tau*j/180,r=135+i*25+14*Math.sin(a*10)
      c.lineTo(r*Math.cos(a),r*Math.sin(a))
     }
     c.closePath();c.stroke()
    }
   }else if(style===5){
    for(let j=0;j<18;j++){
     c.rotate(tau/18);c.fillStyle=j%2?ink:accent
     c.beginPath();c.moveTo(0,-224);c.lineTo(29,-175);c.lineTo(0,-121);c.lineTo(-29,-175);c.fill()
    }
    ring(108,4,ink)
   }else{
    for(let j=0;j<8;j++){
     c.rotate(tau/8);leaf(0,-185,22,62,1.24,accent)
     c.beginPath();c.arc(0,-175,29,0,tau);c.fillStyle=ink;c.fill()
    }
   }
  }else{
  ring(252,9,'#a47434');ring(239,8,ink);ring(227,3,accent);ring(167,5,ink);ring(156,2,ink)
  const count=id==='dishInk'?8:id==='dishLeaf'?12:6
  for(let j=0;j<count;j++){
   c.rotate(tau/count)
   leaf(0,-15,49,131,.08,ink);leaf(0,-43,15,84,.06,base)
   leaf(0,-24,20,95,.42,accent);leaf(-7,-52,13,80,-.4,accent)
  }
  for(let j=0;j<32;j++){
   c.rotate(tau/32);leaf(0,-171,23,50,.14,j%2?ink:accent)
  }
  ring(22,9,ink);ring(7,12,accent)
  }
 }else{
  for(const [y,w,col] of [[0,13,ink],[20,6,'#c0964e'],[35,3,accent],[450,9,ink],[469,5,accent],[502,12,ink]]){
   c.fillStyle=col;c.fillRect(0,y,512,w)
  }
  if(glazes[id][3]){
   const n=glazes[id][3]
   if(n===4||n===6||n===3){
    for(let j=0;j<4;j++){c.fillStyle=j%2?accent:ink;c.fillRect(0,69+j*17,512,5)}
   }else for(let j=0;j<16;j++){
    leaf(32*j,403,17,n===7?145:267,n===5?0:.22,j%2?ink:accent)
   }
  }else if(id==='inkGlaze'||id==='rustGlaze'){
   for(let j=0;j<8;j++){
    const x=j*64
    leaf(x,419,32,209,-.19,ink);leaf(x,419,22,131,.38,accent)
    for(let k=0;k<6;k++)leaf(x,158,18,55,tau*k/6,j%2?ink:accent)
   }
  }else{
   c.fillStyle=accent;c.globalAlpha=.24
   for(let j=0;j<64;j++)c.fillRect(j*8,48,3,389)
  }
 }
 c.resetTransform()
 let seed=127
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let j=0;j<6800;j++){
  c.fillStyle=j%2?ink:'#fff8e9';c.globalAlpha=rand()*.25
  c.fillRect(rand()*512,rand()*512,1+rand()*2,1+rand()*2)
 }
 const t=new T.CanvasTexture(tile)
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 return t
}
function tableFinish(store,id){
 const gpu=!!store.gpu
 if(glazes[id]){
  const slip=id==='rustGlaze'||id==='sandGlaze'||id==='copperGlaze',porcelain=id.startsWith('dish')||id==='inkGlaze'
  const mat=new T.MeshStandardMaterial({map:store.headless?null:paint(id),vertexColors:gpu,
   color:gpu?0xfffdfa:glazes[id][0],roughness:slip?.4:porcelain?.23:.29,
   side:T.DoubleSide,emissive:porcelain?0x171409:0x080602})
  if(gpu&&store.coat)store.coat(mat,slip?'stone':'porcelain')
  return mat
 }
 if(id==='caseLight'){
  const m=new T.MeshBasicMaterial({color:0xffdfad})
  store.markEmitter?.(m)
  return m
 }
 if(id==='satin'||id==='tea')return new T.MeshStandardMaterial({color:id==='tea'?0x753408:0xd9ad65,
  roughness:id==='tea'?.23:.37,metalness:id==='tea'?0:.53,vertexColors:gpu,side:T.DoubleSide})
 if(id==='vitrine'||id==='crystal'||id==='smokeCup'){
  const pane=id==='vitrine',amber=id==='smokeCup'
  if(!gpu)return new T.MeshStandardMaterial({color:amber?0xb47943:0x95b5bb,side:T.DoubleSide})
  const mat=new T.MeshStandardMaterial({color:amber?0xa95b23:0xc1dbdf,
   roughness:pane?.32:.22,transparent:true,depthWrite:false,side:T.FrontSide,
   blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
   blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
  // Preserve the postprocessor's coverage channel. Use a soft grazing highlight, with
  // no dependency on camera jitter, the previous frame or the order of back faces.
  mat.customProgramCacheKey=()=>id+'-fresnel'
  mat.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 Vg=normalize(vViewPosition);
    float edge=pow(1.-clamp(dot(Vg,normal),0.,1.),2.6);
    vec3 reflected=transpose(mat3(viewMatrix))*reflect(-Vg,normal);
    float light=smoothstep(.16,.85,reflected.y)*.24;
    outgoingLight=outgoingLight*(.47+.48*edge)+vec3(.079,.083,.089)*light;
    diffuseColor.a=clamp(${pane?'.062+.24*edge+.071*light':amber?'.43+.42*edge+.17*light':'.136+.61*edge+.28*light'},0.,1.);
    #include <opaque_fragment>`)
  }
  store.coat?.(mat,pane?'vitrine':'crystal')
  return mat
 }
}

function geometry(data,indices){
 const g=new T.BufferGeometry()
 for(const [name,array,n] of data)g.setAttribute(name,new T.BufferAttribute(array,n))
 g.setIndex(new T.BufferAttribute(indices,1))
 g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
function unpack(buffer,gpu){
 const size=new DataView(buffer).getUint32(0,true)
 const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
 let p=size+4
 const groups=[]
 for(const [finish,count,length,scale] of meta.parts){
  const a=new Int16Array(buffer,p,count*9)
  p+=a.byteLength
  const index=new Uint16Array(buffer,p,length)
  p+=index.byteLength
  const attributes=[['position',new Float32Array(count*3),3],['normal',new Float32Array(count*3),3],
                     ['uv',new Float32Array(count*2),2],['color',new Float32Array(count*3),3]]
  for(let i=0;i<count;i++){
   // Lift baked occlusion on bevels where the room also supplies contact shadows.
   // Leave exposed faces at full albedo and preserve creases in fabric.
   const baked=a[9*i+8]/32767
   const shade=baked+(1-baked)*.21
   for(let j=0;j<3;j++){
    attributes[0][1][3*i+j]=a[9*i+j]/20000
    attributes[1][1][3*i+j]=a[9*i+3+j]/32767
    attributes[3][1][3*i+j]=shade
   }
   for(let j=0;j<2;j++)attributes[2][1][2*i+j]=a[9*i+6+j]/scale
  }
  if(gpu||count<=768)groups.push([finish,geometry(attributes,index)])
  else{
   // The offline CPU rasterizer has a fixed per-draw vertex scratchpad.
   for(let start=0;start<length;){
    const remap=new Map(),ids=[]
    while(start<length&&remap.size<=765)for(let j=0;j<3;j++){
     const k=index[start++]
     if(!remap.has(k))remap.set(k,remap.size)
     ids.push(remap.get(k))
    }
    const compact=attributes.map(([name,values,n])=>{
     const subset=new Float32Array(n*remap.size)
     for(const [k,j] of remap)subset.set(values.subarray(k*n,k*n+n),j*n)
     return [name,subset,n]
    })
    groups.push([finish,geometry(compact,new Uint16Array(ids))])
   }
  }
 }
 if(p!==buffer.byteLength)throw Error('Furniture record length')
 return {groups,size:meta.size}
}
// Flat 1's cloth-simulated bedding, fitted to the catalogue beds of the other
// flats. `fit` takes the pilot bed (metres in flat 1) to the bed model's own
// frame: width scale about the bed axis, lift, where the pillows' backs
// rest, and length scale. A bed keeps its frame, and its own mattress
// unless `mattress` brings the pilot one.
const draped={
 '4-b':{bed:'fjord',drop:['quilt','throw','rust','flax','shell'],fit:[1.077,-.035,-.87,1],
  tint:{Laurel_throw:0x6c7a62,Linen_A:0xc9bfa6,Linen_B:0x8c987f}},
 '6-b':{bed:'willow',drop:['quilt','throw','rust','flax','fern','biscuit'],fit:[1.119,-.03,-.93,1],
  tint:{Laurel_throw:0xa9735c,Linen_A:0xcfc3ab,Linen_B:0xc08f79}},
 '7-b':{bed:'garden',drop:['quilt','throw','rust','flax','shell','fern'],fit:[1.161,-.03,-.96,1],
  tint:{Laurel_throw:0xb48f4f,Linen_A:0xcabfa5,Linen_B:0x8c987f}},
 '2-b':{bed:'gaudi',drop:['quilt','throw','rust','flax','shell'],fit:[1.3,-.02,-.93,1],
  tint:{Laurel_throw:0x62768a,Linen_A:0xcdc2aa,Linen_B:0x8a9aa8}},
 '1-b':{bed:'stanley',drop:['quilt','throw','rust','percale'],mattress:true,fit:[1.063,-.01,-1,1.1],
  tint:{Laurel_throw:0x5f7388,Linen_A:0xcdc2aa,Linen_B:0xc9a05c}},
 '5-b':{bed:'opera',drop:['quilt','throw','rust','percale'],mattress:true,fit:[1.09,-.01,-.9,1],
  tint:{Laurel_throw:0x62768a,Linen_A:0xcdc2aa,Linen_B:0xb98672}}
}
const drapedPieces=['Cotton_sateen','Laurel_throw','Oxford_A','Oxford_B','Linen_A','Linen_B','Muslin_mattress']
// The cloth export uses apartment 1's coordinates. Anchor the shared copy
// at its bed centre so true-size room selection sees the same apartment
// as the frame, even after the bed is rotated. Keep the original for jumping.
const bedX=4.4105,bedZ=2.467,pillowBack=1.528
function bedding(store){
 return store.share('draped-bedding',async()=>{
  const [{items},set,linen,rough,folds]=await Promise.all([store.manifest('A-2-1-b'),store.model('suite-b-cloth'),
   store.texture('linen','',4),store.texture('linen-r','',4),store.texture('sewn-b-n')])
  // Woven albedo and roughness repeat in metres on the second UV set. The
  // baked folds stay on the seam islands of the first.
  const tiled=t=>{const c=t.clone();c.channel=2;return c}
  const weave=tiled(linen),orm=tiled(rough)
  return drapedPieces.map(name=>{
   const {geometry:original,material:source}=set.find(m=>m.name===name),item=items[name]
   const geometry=original.clone().translate(-bedX,0,-bedZ)
   const uv=item.weaveUV===1?geometry.attributes.uv1:geometry.attributes.uv
   const v=new T.BufferAttribute(new Float32Array(2*uv.count),2)
   for(let i=0;i<uv.count;i++)v.setXY(i,uv.getX(i)*item.uvScale[0],uv.getY(i)*item.uvScale[1])
   geometry.setAttribute('uv2',v)
   return {name,geometry,item,surface(hex){
    const m=source.clone()
    m.color.setHex(hex??parseInt(item.color,16))
    m.side=T.DoubleSide
    m.sheen=item.sheen??.64;m.sheenRoughness=item.sheenRoughness??.68
    m.vertexColors=!!geometry.attributes.color
    m.roughness=1;m.metalness=0
    m.normalMap=folds;m.normalScale.setScalar(1.48)
    m.map=weave;m.aoMap=m.roughnessMap=m.metalnessMap=orm;m.aoMapIntensity=.59
    // A pigment coat attenuates the weave's reflectance variation, as in flat 1.
    m.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;','diffuseColor.rgb*=.34+.72*sampledDiffuseColor.rgb;'))
    }
    m.customProgramCacheKey=()=>'weave'
    return m
   }}
  })
 })
}
export async function collection(store,key,pivot=null,hinges=null){
 const layout=await store.share('collection',()=>store.manifest('collection'))
 const rows=layout[key]||[]
 if(!rows.length)return []
 const batch=new Map()
 // ?beds=plain keeps the catalogue bedding, for comparison.
 const drapes=[],plainBeds=new URLSearchParams(globalThis.location?.search||'').get('beds')==='plain'
 function map(name){
  if(store.headless)return null
  return store.share('weave-'+name,async()=>{
   const im=new Image()
   im.src='furniture/'+name+'.jpg'
   await im.decode()
   const tile=document.createElement('canvas')
   tile.width=tile.height=store.gpu?(name.startsWith('boucle-')?im.width:768):512
   tile.getContext('2d').drawImage(im,0,0,tile.width,tile.height)
   const t=new T.CanvasTexture(tile)
   t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=store.gpu&&!matchMedia('(pointer:coarse)').matches?16:4
   if(!['weave','boucle-nor_gl','boucle-Rough'].includes(name))t.colorSpace=T.SRGBColorSpace
   if(name.startsWith('boucle-'))t.repeat.setScalar(1.6)
   else if(store.gpu&&(name==='linen'||name==='weave'))t.repeat.setScalar(2.1)
   return t
  })
 }
 function material(id){
  return store.share('collection-material-'+id,async()=>{
   const finish=tableFinish(store,id)
   if(finish)return finish
   const [color,tex]=palette[id],metal=['bronze','iron','brass','nickel'].includes(id),cloth=tex==='linen'||tex==='damask'
   const wool=store.gpu&&['creamWool','shell','biscuit','stone','fern','throw','ashGrey'].includes(id)
   const [diffuse,normal,roughnessMap]=await Promise.all(wool?
    [map('boucle-Diffuse'),map('boucle-nor_gl'),map('boucle-Rough')]:
    [tex?map(tex):null,cloth&&store.gpu?map('weave'):null,null])
   const gain=wool?.64:id==='percale'?.235:.375
   const fabric=cloth&&store.gpu
   const Material=fabric?T.MeshPhysicalMaterial:T.MeshStandardMaterial
   const mat=new Material({color,map:diffuse,normalMap:normal,roughnessMap,normalScale:new T.Vector2(gain,gain),
    ...(fabric?{sheen:wool?.29:.19,sheenColor:color,sheenRoughness:.82}:{}),
    vertexColors:!!store.gpu,emissive:id==="lightstrip"?0xffd697:0,roughness:metal?.33:wool?1:cloth?.86:["glass","hob","miele","oven","thorHob"].includes(id)?.2:.47,metalness:metal?.65:0,side:T.DoubleSide})
   const glass=['glass','oven','hob','miele','thorHob','smoke'].includes(id)
   if(glass)mat.roughness=id==='smoke'?.24:.17
   if(store.gpu){
    const wood=['ash','walnut','timber','kOak','board','scandi','nyjo','rialto'].includes(tex)
    const painted=['lacquer','oyster','sage','graphite','oxide','lagoon','taupe'].includes(id)
    if(wood||tex==='leather'||tex==='marble'){
     // Match pores and veins to the actual UVs. Reuse the colour sampler so
     // streaming a desk doesn't require another full-resolution image.
     mat.bumpMap=diffuse
     mat.bumpScale=wood?.00185:tex==='leather'?.00225:.00048
     mat.roughness=wood?.425:tex==='leather'?.54:.255
     mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
       '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.12*(.36-dot(sampledDiffuseColor.rgb,vec3(.21,.72,.07))),.19,.76);')
      // The 768 px sheets carry the figure. Fibres, pebble and crystal come from the shared fine field.
      grain(shader,wood?{kind:'fibre',tiles:[2,2],tint:.62,depth:.0005,turn:tex==='timber'||tex==='board'}:
       tex==='leather'?{kind:'pebble',tiles:[4,4],tint:.3,depth:.0004}:{kind:'crystal',tiles:[2,2],tint:.4,depth:.00012})
     }
    }
    if(painted)mat.roughness=['sage','taupe','oxide','oyster'].includes(id)?.418:.315
    if(['leather','hide'].includes(id)){
     mat.map=await map('leather');mat.bumpMap=mat.map;mat.bumpScale=.0012;mat.roughness=.505
    }
    if(!store.headless&&['lemon','peach','bread','oat','clayPot','bayLeaf'].includes(id)){
     const fruit=id==='lemon'||id==='peach'
     const tile=document.createElement('canvas');tile.width=tile.height=128
     const c=tile.getContext('2d');c.fillStyle='#f5eee1';c.fillRect(0,0,128,128)
     let seed=19
     function sample(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
     for(let i=0;i<2650;i++){
      c.fillStyle=i%3?'#79594538':'#ffffffa8'
      c.fillRect(sample()*128,sample()*128,fruit?1:1.5,fruit?1:2)
     }
     if(id==='bayLeaf'){
      c.fillStyle='#e2ebb6';c.fillRect(62,0,3,128)
      for(let i=0;i<9;i++)for(const sign of [-1,1]){
       c.strokeStyle='#90a87299';c.beginPath();c.moveTo(64,i*18)
       c.quadraticCurveTo(64+sign*23,i*18-2,64+sign*64,i*18-32);c.stroke()
      }
     }
     const t=new T.CanvasTexture(tile);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace
     mat.map=mat.bumpMap=t;mat.bumpScale=.0007;mat.roughness=fruit?.39:.69
    }
    if(metal){mat.metalness=id==='iron'?.64:.78;mat.roughness=id==='nickel'?.224:id==='brass'?.278:.36}
   }
   if(id==='lightstrip')store.markEmitter?.(mat)
   // Level tops of hard finishes report their sheen in the coverage channel,
   // where the compositor adds traced contact reflections.
   const sheen=!store.gpu||cloth||softParts.has(id)?0:tex==='marble'||glass?1:metal?.8:
    ['ash','walnut','timber','kOak','board','scandi','nyjo','rialto'].includes(tex)?.6:
    ['lacquer','oyster','sage','graphite','oxide','lagoon','taupe'].includes(id)?.7:0
   if(sheen){
    const inner=mat.onBeforeCompile,key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'-top'
    mat.onBeforeCompile=function(shader,renderer){
     inner.call(this,shader,renderer)
     shader.uniforms.topSheen={value:sheen}
     shader.vertexShader='uniform float topSheen;varying float topFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 topAxis=normal;
      #ifdef USE_INSTANCING
       topAxis=mat3(instanceMatrix)*topAxis;
      #endif
      topFace=step(.999,normalize(mat3(modelMatrix)*topAxis).y)*topSheen;`)
     shader.fragmentShader='varying float topFace;\n'+shader.fragmentShader.replace('#include <dithering_fragment>',
      '#include <dithering_fragment>\ngl_FragColor.a=1.-topFace;')
    }
   }
   if(!cloth&&!['lightstrip','leaf','lemon','peach','bread','oat','clayPot','bayLeaf'].includes(id)&&store.coat)
    store.coat(mat,glass?'glass':metal?'metal':id==='marble'?'marble':'wood')
   return mat
  })
 }
 const models=await Promise.all(rows.map(([name])=>store.share('object-'+name,async()=>
  unpack(await store.bytes('furniture/'+name+'.bin'+(store.headless?'':'?v=sunprint20')),store.gpu))))
 for(const [i,[name,x,z,d,w,h,l,y]] of rows.entries()){
  const {groups,size}=models[i]
  const transform=new T.Matrix4().makeRotationY((1-d)*Math.PI/2)
    .scale(new T.Vector3(w/size[0],h/size[1],l/size[2])).setPosition(x,y,z)
  if(pivot)transform.setPosition(x+18.5-pivot[0],y-pivot[1],z-pivot[2])
  const drape=store.gpu&&!store.headless&&!pivot&&!hinges&&!plainBeds&&draped[key]?.bed===name?draped[key]:null
  if(drape)drapes.push([drape,transform])
  for(const [label,src] of groups){
   const [joint,finish]=label.includes('@')?label.split('@'):['',label]
   if(finish==='vitrine'&&!store.gpu)continue
   const leaf=joint&&(key==='0-k'||key==='0-l')
   if(hinges&&!leaf)continue
   if(drape?.drop.includes(finish))continue
   if(name==='kitchen06'&&w>2.8&&finish.startsWith('hob'))continue
   // Keep oven and sink bays at their designed widths. Only stretch the centre storage.
   let geo=src
   if(name==='kitchen06'&&Math.abs(w-2.716)>.001){
    geo=src.clone()
    const p=geo.attributes.position
    for(let n=0;n<p.count;n++){
     const u=(p.getX(n)/size[0]+.5)*2.716
     const a=u<.64?u:u>2.072?w-(2.716-u):.64+(u-.64)*(w-1.284)/1.432
     p.setX(n,(a/w-.5)*size[0])
    }
    geo.computeBoundingBox();geo.computeBoundingSphere()
   }
   let pose=transform
   // Marble slabs share their top face with the wooden body in these models. Lift them clear.
   if(finish==='marble'&&['night7','night5','media7'].includes(name))pose=transform.clone().setPosition(x,y+.003,z)
   if(hinges){
    const [a,b,c]=hinges[joint].p
    pose=transform.clone().setPosition(x+18.5-a,y-b,z-c)
   }
   const interactive=key==='0-l'&&name==='arbour'||key==='0-b'&&name==='spencer'&&softParts.has(finish)
   if(pivot&&!interactive)continue
   if(!batch.has(geo))batch.set(geo,{finish,joint,interactive:interactive||leaf||key==='0-k'&&finish==='case',transforms:[]})
   batch.get(geo).transforms.push(pose)
  }
 }
 const cloths=drapes.length?bedding(store).then(pieces=>drapes.flatMap(([{fit:[sx,dy,back,sz],tint,mattress},pose])=>{
  const seat=pose.clone().multiply(new T.Matrix4().makeScale(sx,1,sz).setPosition(0,dy,back+(bedZ-pillowBack)*sz))
  return pieces.filter(p=>mattress||p.name!=='Muslin_mattress').map(({name,geometry,surface})=>{
   const mesh=new T.InstancedMesh(geometry,surface(tint?.[name]),1)
   mesh.name='draped '+name
   mesh.setMatrixAt(0,seat);mesh.setColorAt(0,new T.Color(0xffffff))
   mesh.castShadow=mesh.receiveShadow=true
   mesh.userData.room=key;mesh.userData.joint=''
   mesh.computeBoundingBox();mesh.computeBoundingSphere()
   return mesh
  })
 })):[]
 return (await Promise.all([cloths,...Array.from(batch,async([geo,{finish,joint,interactive,transforms}])=>{
  const accent={
   '3-b':{biscuit:'oliva',quilt:'flax',rust:'fern'},'5-l':{damask:'wine',shell:'biscuit'},
   '2-l':{ink:'indigo'},
   '1-c':{taupe:'graphite',velvet:'fern'},'5-k':{taupe:'oyster',kOak:'walnut'},'4-c':{kOak:'blackOak',ink:'moss'},'7-k':{oxide:'softOak',kOak:'graphite'},'6-k':{sage:'ivoryAsh',saffron:'biscuit',kOak:'sage'},'3-l':{clay:'wine',lagoon:'lagoon',kOak:'walnut'},'2-k':{kOak:'softOak',case:'oyster'},
   '1-t':{quilt:'denim',rust:'saffron',throw:'shell'},'1-s':{quilt:'shell',rust:'fern',throw:'clay'},
   '2-b':{quilt:'shell',rust:'denim',throw:'fern'},'3-k':{quilt:'shell',throw:'denim',rust:'saffron'},
   '4-b':{quilt:'fern',rust:'shell'},'5-b':{quilt:'denim',rust:'shell',throw:'clay'},
   '6-b':{quilt:'shell',rust:'clay'},'7-b':{quilt:'fern',rust:'saffron',throw:'shell'},
   '7-l':{flax:'shell'}
  }
  const upper={'1-c':'sage','2-k':'oyster','3-l':'lagoon','4-c':'taupe','5-k':'graphite','6-k':'oyster','7-k':'oxide'}
  const style=[
   {},{hide:'walnutDark',lacquer:'sage',leather:'saddle',timber:'ash',case:'oyster'},
   {flax:'ink',stone:'denim',hide:'saddle',lacquer:'oyster',leather:'saddle',case:'lagoon'},
   {flax:'biscuit',lacquer:'lagoon',hide:'walnutDark',stone:'fern',case:'taupe'},
   {lacquer:'taupe',case:'oyster',hide:'saddle',stone:'clay'},
   {velvet:'wine',leather:'hide',lacquer:'oyster',stone:'biscuit',case:'taupe'},
   {lacquer:'sage',stone:'oliva',case:'sage',leather:'saddle'},
   {lacquer:'taupe',case:'oyster',stone:'biscuit',leather:'hide',ash:'timber'}
  ][Number(key[0])]
  const mat=await material(finish==='silk'&&joint.startsWith('wall')&&upper[key]?upper[key]:accent[key]?.[finish]||style?.[finish]||finish)
  const mesh=new T.InstancedMesh(geo,mat,transforms.length)
  for(const [i,matrix] of transforms.entries()){
   mesh.setMatrixAt(i,matrix)
   mesh.setColorAt(i,store.gpu?new T.Color(0xffffff):mat.color)
  }
  mesh.castShadow=mesh.receiveShadow=!mat.transparent
  if(mat.transparent)mesh.renderOrder=finish==='vitrine'?4:3
  mesh.userData.room=key;mesh.userData.joint=joint;mesh.userData.classic=!!(interactive&&!pivot&&!hinges)
  mesh.computeBoundingBox();mesh.computeBoundingSphere()
  return mesh
 })])).flat()
}
