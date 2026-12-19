// Building A, first residential level. Distances and pivot positions are metres.
import * as T from './vendor/three.module.min.js'
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v))
const mid=new T.Vector2(),pi=Math.PI
const $=id=>document.getElementById(id)
export async function residence({renderer,assets,mats,canvas,markEmitter,lamps,coatRoom,root,camera,say,changed,action,store,catalog}){
 const gpu=renderer.isWebGLRenderer
 const {groups,parts}=catalog
 let open=false,windowsOnly=false,here=false,target=null,room='',seated=false,nowX=0,nowZ=0
 const list=Object.values(groups),assembly=new T.Group(),ray=new T.Raycaster()
 const frame=new T.Group()
 frame.name='windowFrame';assembly.add(frame)
 const maps={},bindings=new Map()
 const channelMaps=new WeakMap()
 function mapped(t,index){
  if(!index)return t
  if(!channelMaps.has(t)){
   const tiled=t.clone();tiled.channel=index
   channelMaps.set(t,tiled)
  }
  return channelMaps.get(t)
 }
 function channel(mat,key,name,index=0){
  mat[key]=mapped(maps[name],index)
  if(!bindings.has(name))bindings.set(name,[])
  bindings.get(name).push([mat,key,index])
 }
 // A distant view through the hall gets full geometry with small complete
 // material sets. Resolve all their fine channels at the doorway or inside.
 const levels=new Set()
 let close=false
 function detail(){
  if(close)return
  close=true
  for(const next of levels)next(1)
 }
 function loadMap(name){
  return store.share('finish-'+name,async()=>{
   const next=store.progressive('suite-'+name,['-lo',''],async suffix=>{
    maps[name]=await store.texture(name,suffix,name==='oak'?6:4)
    for(const [mat,key,index] of bindings.get(name)||[])mat[key]=mapped(maps[name],index)
   })
   levels.add(next)
   await next(close?1:0)
  })
 }
 // The CPU renderer samples a canvas, without normal or roughness channels.
 async function softwareMaps(){
 const im=assets.veneer,linen={image:new Image()}
 linen.image.src='rough_linen-Diffuse.jpg'
 await linen.image.decode()
 maps.oak=canvas(1024,1024,c=>{
  c.drawImage(im,0,0,1024,1024);c.fillStyle='#f9ede34a';c.fillRect(0,0,1024,1024)
 })
 maps.oak.anisotropy=6
 const textile=canvas(512,512,c=>{
  c.filter='grayscale(1) brightness(1.17) contrast(2.1)';c.drawImage(linen.image,0,0,512,512)
  c.filter='none'
  for(let i=0;i<512;i+=2){
   c.fillStyle='rgba(74,65,51,'+(.045+.024*Math.cos(i*1.317))+')';c.fillRect(i,0,1,512)
   c.fillStyle='rgba(255,251,240,.15)';c.fillRect(0,i,512,1)
  }
 })
 maps.linen=textile
 }
 const tvPic=canvas(1024,576,c=>{const a=assets.gh10,scale=Math.max(1024/a.width,576/a.height)
  c.drawImage(a,(1024-a.width*scale)/2,(576-a.height*scale)/2,a.width*scale,a.height*scale)})
 const screenOff=new T.MeshStandardMaterial({color:0x171c20,metalness:.24,roughness:.22})
 coatRoom?.(screenOff,'tv')
 const screenOn=new T.MeshBasicMaterial({map:tvPic})
 // Packed linear ORM. r180 reads red as occlusion, green as roughness
 // and blue as the metal mask. A single UV channel is shared by all three.
 function orm(m,name,amount,index=0){
  for(const slot of ['aoMap','roughnessMap','metalnessMap'])channel(m,slot,name,index)
  m.aoMapIntensity=amount
 }
 function coat(m,kind){
  // A pigment coat attenuates the substrate's reflectance variation.
  // The constant term represents its diffuse contribution in linear light.
  const blend={sage:'.868+.285*sampledDiffuseColor.rgb',
    enamel:'.852+.444*sampledDiffuseColor.rgb',
    brushed:'.415+.72*sampledDiffuseColor.rgb',weave:'.34+.72*sampledDiffuseColor.rgb'}[kind]
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
    T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;','diffuseColor.rgb*='+blend+';'))
  }
  m.customProgramCacheKey=()=>kind
 }
 const emitters=[]
 const finishes=new Map()
 const fabricMaps=new Map()
 function material(item,source,geometry,key){
  const {kind,color,roughness,metalness,lamp}=item
  const hex=parseInt(color,16)
  if(kind==='tv')return screenOff
  if(kind==='glass'){
   const pane=new T.MeshBasicMaterial({color:hex,transparent:true,opacity:.095,depthWrite:false,
    blending:T.CustomBlending,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
   coatRoom?.(pane,kind)
   return pane
  }
  if(kind==='light'){
   const shade=item.asset.startsWith('ReadingShade')
   const m=shade&&gpu?new T.MeshStandardMaterial({color:0xcbb691,roughness:.9,emissive:hex,side:T.DoubleSide}):new T.MeshBasicMaterial({color:hex,side:T.DoubleSide})
   if(m.emissive){
    channel(m,'emissiveMap','linen')
    channel(m,'map','linen')
    orm(m,'linen-r',.45)
    m.normalMap=maps.shadeNormal;m.normalScale.setScalar(.27)
    m.metalness=0
    coat(m,'weave')
    m.emissiveIntensity=1.4
   }
   markEmitter?.(m)
   const output=m.emissive||m.color
   emitters.push({output,lamp,tint:output.clone(),shade:!!m.emissive})
   return m
  }
  if(kind==='cloth'||kind==='linen'){
   const m=gpu?source.clone():new T.MeshStandardMaterial()
   m.color.setHex(hex)
   m.side=T.DoubleSide
   if(gpu){
    if(!m.isMeshPhysicalMaterial||m.sheen<=0)throw Error(item.asset+' requires KHR_materials_sheen')
    m.sheen=item.sheen??.64
    m.sheenRoughness=item.sheenRoughness??.68
    m.vertexColors=!!geometry.attributes.color
    m.roughness=1
    m.normalScale.setScalar(kind==='cloth'?1.48:.96)
    if(kind==='cloth'){
     // Baked folds stay on the seam islands. Woven albedo and roughness
     // use the same orientation at a metric repeat independent of the atlas.
     const uv=item.weaveUV===1?geometry.attributes.uv1:geometry.attributes.uv
     const v=new T.BufferAttribute(new Float32Array(2*uv.count),2)
     for(let i=0;i<uv.count;i++)v.setXY(i,uv.getX(i)*item.uvScale[0],uv.getY(i)*item.uvScale[1])
     geometry.setAttribute('uv2',v)
     channel(m,'map','linen',2)
     orm(m,'linen-r',.59,2)
     m.normalMap=fabricMaps.get(key)
    }else{
     channel(m,'map','linen')
     channel(m,'normalMap','linen-n')
     orm(m,'linen-r',.59)
    }
    m.metalness=0
    coat(m,'weave')
   }else m.map=maps.linen
   return m
  }
  const id=kind+'-'+color
  if(finishes.has(id))return finishes.get(id)
  const m=new T.MeshStandardMaterial({color:hex,roughness:roughness??.44,
   metalness:metalness??(kind==='brass'?.81:kind==='metal'?.44:.01),side:T.DoubleSide})
  if(kind==='oak'){
   channel(m,'map','oak')
   m.color.lerp(new T.Color(0xb9a68d),.28).multiplyScalar(1.3)
  }
  if(kind==='stone')m.map=mats.marble.map
  if(gpu){
   if(kind==='metal'||kind==='brass'){
    channel(m,'map','alloy')
    channel(m,'normalMap','alloy-n')
    orm(m,'alloy-orm',.78)
    coat(m,'brushed')
    m.normalScale.setScalar(.34)
    m.roughness=Math.min(1,m.roughness*2.65)
    m.envMapIntensity=1.47
   }else if(kind==='stone'){
    m.normalMap=mats.marble.normalMap
    m.normalScale.setScalar(.24)
    m.roughnessMap=m.metalnessMap=m.aoMap=mats.marble.roughnessMap
    m.aoMapIntensity=.55;m.metalness=0;m.roughness=.71
   }else if(kind==='porcelain'){
    // Glaze over a neutral mineral body. Reuse the registered fine white
    // plaster scan at its physical scale, with subtle transmitted relief.
    channel(m,'map','lime')
    channel(m,'normalMap','lime-n')
    orm(m,'lime-orm',.24)
    coat(m,'enamel')
    m.normalScale.setScalar(.044)
    m.metalness=0
    m.roughness*=1.1
   }else{
    if(kind!=='oak'){channel(m,'map','oak');coat(m,'sage')}
    channel(m,'normalMap','oak-n')
    orm(m,'oak-r',.67)
    m.normalScale.setScalar(kind==='oak'?.50:.09)
    m.metalness=0
    m.roughness=Math.min(.98,m.roughness*1.56)
   }
  }
  if(['metal','brass','porcelain','stone'].includes(kind))coatRoom?.(m,kind)
  finishes.set(id,m)
  return m
 }
 assembly.position.set(-18.5,3.25,0);assembly.visible=false
 for(const [id,g] of Object.entries(groups)){
  const node=g.node=new T.Group();node.position.fromArray(g.p);node.name=id;assembly.add(node)
  g.value=0;g.goal=0;g.id=id
  g.room=/^closet|bedding/.test(id)?'b':/^(media|tv|sofa|curtain|casement)/.test(id)?'l':'k'
 }
 let picture
 function load(key){
  if(key==='l')return Promise.all([loadPart('l'),loadPart('d')])
  if(['k','b','d'].includes(key))return loadPart(key)
 }
 function frameSubset(geometry){
  // The original metal batch includes two retired media accessories.
  // The actual fixed casement is independent of every furnishing state.
  const index=geometry.index.array,position=geometry.attributes.position
  const ids=new Map(),triangles=[]
  for(let i=0;i<index.length;i+=3)if(position.getZ(index[i])>9.3){
   for(let j=i;j<i+3;j++){
    const id=index[j]
    if(!ids.has(id))ids.set(id,ids.size)
    triangles.push(ids.get(id))
   }
  }
  if(triangles.length!==752*3)throw Error('Living frame mismatch')
  const part=new T.BufferGeometry()
  for(const [k,a] of Object.entries(geometry.attributes)){
   const b=new T.BufferAttribute(new Float32Array(ids.size*a.itemSize),a.itemSize)
   for(const [id,to] of ids)b.copyAt(to,a,id)
   part.setAttribute(k,b)
  }
  part.setIndex(triangles);part.computeBoundingBox();part.computeBoundingSphere()
  return part
 }
 function loadPart(key){
  return store.share('suite-room-'+key,async()=>{
   const files=['suite-'+key]
   if(key==='b'||key==='l')files.push('suite-'+key+'-cloth')
   if(key!=='b')files.push('suite-'+key+'-fixed')
   const [{items},...sets]=await Promise.all([store.manifest('A-2-1-'+key),...files.map(store.model)])
   const entries=sets.flat().map(({name,geometry,material:source})=>{
    let item=items[name]
    if(!item){
     const tag=Number(name.slice(6)),[pivot,finish]=parts[tag]
     const [kind,color]=finish.split(':')
     item={name,pivot,kind,color,tag}
    }
    return {item,name,geometry,source}
   })
   if(gpu){
    const channels=new Set(),jobs=[]
    const bind=(name,suffix='')=>jobs.push(store.texture(name,suffix).then(t=>{maps[name]=t}))
    for(const name of ['alloy','alloy-n','alloy-orm'])bind(name)
    if(key!=='d'){
     for(const n of ['oak','oak-n','oak-r'])channels.add(n)
     for(const name of ['lime','lime-n','lime-orm'])bind(name)
    }
    if(key==='b')jobs.push(store.texture('linen-n','-lo').then(t=>{maps.shadeNormal=t}))
    for(const n of ['linen','linen-r'])channels.add(n)
    if(key==='k')channels.add('linen-n')
    else jobs.push(store.texture('sewn-'+key+'-n').then(t=>{fabricMaps.set(key,t)}))
    await Promise.all([...jobs,...[...channels].map(loadMap)])
   }else await store.share('cpu-suite',softwareMaps)
   const mounts=[]
   for(const {item,name,geometry,source} of entries){
    const {pivot,tag,kind,position,asset}=item,g=groups[pivot]
    // The bedroom uses the same hinged wardrobe as the other flats (collection key 0-bw).
    if(key==='b'&&(String(asset||'').startsWith('Robe')||String(pivot).startsWith('closet')))continue
    const surface=material(item,source,geometry,key)
    const mount=geo=>{
     const mesh=new T.Mesh(geo,surface)
     mesh.name=name;mesh.userData.tag=tag
     if(asset){
      mesh.userData.asset=asset
      mesh.userData.assetTag=item.assetTag??tag
      mesh.userData.source=item.donor||'Blender Cloth'
      mesh.position.fromArray(position).sub(g.node.position)
      mesh.rotation.y=item.yaw*Math.PI/180
     }
     mesh.castShadow=surface.depthWrite&&!surface.isMeshBasicMaterial
     mesh.receiveShadow=true
     if(kind==='tv')picture=mesh
     if(item.rug&&gpu)store.rugs.set(key,mesh)
     mounts.push([key==='d'&&pivot==='room'?frame:g.node,mesh])
    }
    const shown=key==='d'&&tag===59?frameSubset(geometry):geometry
    if(!gpu&&shown.attributes.position.count>768){
     const flat=shown.toNonIndexed()
     for(let start=0;start<shown.index.count;start+=768){
      const chunk=new T.BufferGeometry()
      for(const [field,attr] of Object.entries(flat.attributes)){
       const size=attr.itemSize
       chunk.setAttribute(field,new T.BufferAttribute(attr.array.subarray(start*size,(start+768)*size),size,attr.normalized))
      }
      mount(chunk)
     }
    }else mount(shown)
   }
 // A concealed hinge belongs to its own leaf, and the drawer channels
 // travel with the drawer. Batch all the fittings of one pivot together.
 const hardware=new T.BoxGeometry()
 const metalFit=new T.MeshStandardMaterial({roughness:.39,metalness:.49,color:0xd4c8b0})
 for(const g of list){
  if(g.room!==key)continue
  const pieces=[]
  if(g.kind==='hinge'){
   const side=Math.sign(g.edge[1]),sx=g.id.startsWith('cold')?1:-1
   const end=Math.min(.111,(g.height[1]-g.height[0])*.17)
   for(let i of [-1,1]){
    const y=g.height[(i+1)/2]-g.p[1]-i*end
    pieces.push([sx*.019,y,side*.03,.009,.055,.036],[sx*.026,y,side*.016,.017,.026,.061],[sx*.019,y,side*.004,.022,.033,.013])
   }
  }else if(g.kind==='slideX'&&!g.id.startsWith('closet')){
   for(let i of [-1,1])pieces.push([-.258,-.098,.331*i,.44,.021,.006],[-.411,-.096,.335*i,.121,.013,.004])
  }else continue
  const fittings=new T.InstancedMesh(hardware,metalFit,pieces.length)
  for(const [i,[x,y,z,w,h,d]] of pieces.entries())fittings.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
  fittings.receiveShadow=true
  fittings.raycast=()=>{}
  mounts.push([g.node,fittings])
 }
   await store.prime?.(mounts.map(m=>m[1]))
   for(const [node,mesh] of mounts)node.add(mesh)
   changed(true)
  })
 }
 groups.bedding.kind='jump';groups.bedding.label='кровать'
 const [kitchenLight,windowLight]=lamps.children
 // Reject misses before testing individual triangles. Bounds are in local
 // coordinates so cabinet and curtain transforms keep working as they move.
 assembly.traverse(m=>{if(m.isMesh)m.geometry.computeBoundingBox()})
 root.add(assembly)
 const control=$('interact'),point=$('aimPoint')
 const direction=new T.Vector2()
 function at(x,z){
  if(!here)return null
  ray.setFromCamera(direction.set(x,z),camera)
  ray.far=3.97
  const first=ray.intersectObject(assembly,true).find(hit=>hit.object.parent.visible)
  if(!first)return null
  const g=groups[first.object.parent.name]
  return g?.kind&&g.room===room?g:null
 }
 function title(g){
  if(seated&&g?.kind!=='screen')return 'Встать с дивана'
  if(!g)return ''
  if(g.kind==='jump')return 'Запрыгнуть на кровать'
  if(g.kind==='sit')return 'Сесть на диван'
  if(g.kind==='screen')return g.goal?'Выключить телевизор':'Включить телевизор'
  if(g.kind==='curtain')return g.goal?'Раздвинуть шторы':'Задвинуть шторы'
  return (g.goal?'Закрыть ':'Открыть ')+g.label
 }
 function toggle(g){
  if(!here)return false
  if(seated&&g?.kind!=='screen'){action('stand');return true}
  if(!g)return false
  if(g.kind==='jump'||g.kind==='sit'){action(g.kind);return true}
  let next=1-g.goal
  if(g.kind==='curtain'){
   if(next)groups.casement.goal=0
   groups['curtain-1'].goal=groups.curtain1.goal=next
  }else if(g.kind==='window'&&next)groups['curtain-1'].goal=groups.curtain1.goal=0
  if(g.id.startsWith('closet')&&next)groups[g.id==='closet1'?'closet-1':'closet1'].goal=0
  g.goal=next
  if(g.kind==='screen')picture.material=next?screenOn:screenOff
  globalThis.soundscape?.click?.(next,false,g.kind)
  changed()
  return true
 }
 // Collision against the actual leaf segment, including the opening sweep.
 function obstacle(g,s,x,z){
  s=s*s*(3-2*s)
  const dx=x-g.p[0],dz=z-g.p[2]
  let ax=0,az=0,bx=0,bz=0
  if(g.kind==='hinge'){
   bx=Math.sin(g.t*s)*g.edge[1];bz=Math.cos(g.t*s)*g.edge[1]
  }else if(g.kind==='window'){bx=.722*Math.cos(g.t*s);bz=-.722*Math.sin(g.t*s)}
  else if(g.id.startsWith('drawer')){ax=bx=g.t*s;az=-.34;bz=.34}
  else return false
  const t=clamp(((dx-ax)*(bx-ax)+(dz-az)*(bz-az))/((bx-ax)**2+(bz-az)**2))
  return Math.hypot(dx-ax-t*(bx-ax),dz-az-t*(bz-az))<.17
 }
 function blocked(x,z){
  if(x>5.8||z<1.34)return false
  if(z>4.18&&z<5.39&&x<1.962)return true
  if(x>3.774&&x<5.65&&z>4.473&&z<5.29)return true
  if(x>3.04&&x<3.679&&z>6.662&&z<8.79)return true
  return list.some(g=>g.value>0&&obstacle(g,g.value,x,z))
 }
 let press=0,velocity=0,untilAim=0,priorRoom=''
 function update(dt,loc,x,z,seat,onBed,lookMode,climate,lighting){
  nowX=x;nowZ=z;seated=seat
  here=open&&loc.apt===0
  room=loc.roomKey
  let dirty=false
  if(open)for(const g of list){
   if(g.goal===g.value)continue
   if(g.goal&&(g.kind==='window'&&groups.curtain1.value>.04||g.kind==='curtain'&&groups.casement.value>.04))continue
   let val=clamp(g.value+Math.sign(g.goal-g.value)*dt*1.82)
   if(obstacle(g,val,x,z)&&!obstacle(g,g.value,x,z)){
    g.goal=g.goal?0:1;say('Отойдите на шаг, чтобы освободить место',1800);continue
   }
   dirty=true;g.value=val
   const k=val*val*(3-2*val)
   if(g.kind==='hinge'||g.kind==='window')g.node.rotation.y=g.t*k
   if(g.kind==='slideX')g.node.position.x=g.p[0]+g.t*k
   if(g.kind==='curtain')g.node.scale.x=1+(g.t-1)*k
  }
  if(open&&(onBed||Math.abs(velocity)+Math.abs(press)>.00001)){
   const goal=onBed?.024:0
   for(let i=0;i<5;i++){velocity+=((goal-press)*265-velocity*13)*dt/5;press+=velocity*dt/5}
   if(Math.abs(groups.bedding.node.position.y+press)>.0001){groups.bedding.node.position.y=-press;dirty=true}
  }
  for(const {output,lamp,tint,shade} of emitters){
   const fixture=lighting.fixtures?.find(f=>f.id===lamp)
   // A shade whose lamp is off by day keeps only a trace of transmitted daylight.
   const lit=shade&&fixture&&!fixture.fixed&&!(lighting.lampsOn??1)?.3:1
   output.copy(tint).multiplyScalar(here&&fixture?lighting.practical*fixture.level*lit:lit)
  }
  if(windowLight){
   const daylight=here?([1,.63,.78,.56,.71,.035][climate]??1)*(lighting.daylight??1):0
   windowLight.intensity=daylight*(5.06-4.58*groups.curtain1.value)
   kitchenLight.intensity=4.08*daylight
  }
  if(dirty)changed()
  untilAim-=dt
  if(here&&(untilAim<=0||dirty||room!==priorRoom)){
   untilAim=1/40;priorRoom=room
   assembly.updateMatrixWorld(true);camera.updateMatrixWorld(true)
   const g=at(0,0)
   target=seated&&g?.kind==='screen'&&!lookMode?null:g
   if(onBed&&target?.kind==='jump')target=null
  }else if(!here){target=null;untilAim=0}
  const titleText=here?title(target):''
  control.hidden=!titleText
  if(control.firstElementChild.textContent!==titleText)control.firstElementChild.textContent=titleText
  point.hidden=!here||!lookMode
 }
 control.onclick=()=>{toggle(target);control.blur()}
 return {load,detail,update,blocked,set(enabled,empty=false){
   open=assembly.visible=enabled||empty
   windowsOnly=empty
   for(const g of list)g.node.visible=!windowsOnly||g.kind==='curtain'||g.kind==='window'
   if(!enabled){target=null;here=false;control.hidden=point.hidden=true}
  },
  get drapes(){return open&&groups.curtain1.node.children.length>0},
  get windowOpening(){return here?groups.casement.value:0},
  get sashEdge(){return groups.casement.p[0]},
  get dimmer(){return open?groups.curtain1.value:0},land(){velocity=.83},
  use:()=>toggle(at(0,0)),click:(x,z)=>toggle(at(x,z)),get sag(){return press}}
}
