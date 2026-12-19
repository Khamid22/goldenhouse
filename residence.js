// Building A, first residential level. Distances and pivot positions are metres.
import {collection} from './collection.js'
import * as T from './vendor/three.module.min.js'
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v))
const mid=new T.Vector2(),pi=Math.PI
const $=id=>document.getElementById(id)
export async function residence({renderer,assets,mats,canvas,root,camera,say,changed,action,store,catalog}){
 const gpu=renderer.isWebGLRenderer
 const {groups,parts}=catalog
 let open=false,windowsOnly=false,here=false,target=null,room='',seated=false,nowX=0,nowZ=0
 const list=Object.values(groups),assembly=new T.Group(),ray=new T.Raycaster()
 const frame=new T.Group()
 frame.name='windowFrame';assembly.add(frame)
 let framePart,whole,frameOnly
 const maps={},bindings=new Map()
 function channel(mat,key,name){
  mat[key]=maps[name]
  if(!bindings.has(name))bindings.set(name,[])
  bindings.get(name).push([mat,key])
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
    for(const [mat,key] of bindings.get(name)||[])mat[key]=maps[name]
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
 // The two handwoven textiles use UVs in metres, with a staggered
 // diamond border and a restrained herringbone on the folded runner.
 const woven=(kind)=>canvas(512,512,(c,w,h)=>{
  c.drawImage(textile.image,0,0,w,h)
  if(kind==='ikat'){
   for(let y=0;y<h;y++){
    for(let x=0;x<w;x+=2){
     const drift=2.18*Math.cos(x*2.3)+3.4*Math.sin(x*.325)+4.9*Math.cos(x*.072)
     const v=(y+drift)*Math.PI/64,u=x*Math.PI/32
     const band=Math.cos(u)+Math.cos(v)
     if(Math.abs(band)<.33)c.fillStyle='rgba(255,244,211,.81)'
     else if(Math.abs(band)>1.84)c.fillStyle='#b3895aba'
     else if(Math.abs(band)>1.39)c.fillStyle='#9c735537'
     else if(Math.abs(band)<.51)c.fillStyle='#46241445'
     else continue
     c.fillRect(x,y,2,1)
    }
   }
  }else{
   for(let y=-16;y<h;y+=4)for(let j=0;j<32;j++){
    const x=16*j
    c.beginPath();c.moveTo(x,y+j%2*13);c.lineTo(x+16,y+(1-j%2)*13)
    c.lineWidth=1.6;c.strokeStyle=y%8?'#7a756b35':'#fae5c152';c.stroke()
   }
  }
 })
 Object.assign(maps,{linen:textile,'linen-ikat':woven('ikat'),'linen-runner':woven('runner')})
 }
 const tvPic=canvas(1024,576,c=>{const a=assets.gh10,scale=Math.max(1024/a.width,576/a.height)
  c.drawImage(a,(1024-a.width*scale)/2,(576-a.height*scale)/2,a.width*scale,a.height*scale)})
 const screenOff=new T.MeshStandardMaterial({color:0x171c20,metalness:.24,roughness:.22})
 const screenOn=new T.MeshBasicMaterial({map:tvPic})
 const matsByName={}
 function material(name){
  if(matsByName[name])return matsByName[name]
  const [kind,hex]=name.split(':'),color=parseInt(hex,16)
  const map=kind==='stone'?mats.marble.map:null
  const m=kind==='tv'?screenOff:kind==='light'?new T.MeshBasicMaterial({color}):
   kind==='glass'?new T.MeshBasicMaterial({color,transparent:true,opacity:.095,depthWrite:false}):
   new T.MeshStandardMaterial({color,map:map||null,roughness:({oak:.47,brass:.31,metal:.39,cloth:.98,paint:.43,stone:.32,ceramic:.24})[kind],metalness:kind==='brass'?.63:kind==='metal'?.44:0,side:T.DoubleSide})
  if(kind==='oak')channel(m,'map','oak')
  if(kind==='cloth'){
   channel(m,'map',clothMap(name))
   if(gpu&&clothMap(name)==='linen'){
    m.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;','diffuseColor.rgb*=.75+.25*sampledDiffuseColor.rgb;'))
    }
   }
   if(name==='cloth:81866a')m.color.setHex(0x98a074)
  }
  if(kind==='oak'){m.color.lerp(new T.Color(0xaba393),.38);m.color.multiplyScalar(1.28)}
  if(gpu&&kind==='oak'){channel(m,'normalMap','oak-n');m.normalScale.setScalar(.57);channel(m,'roughnessMap','oak-r');m.roughness=.84}
  if(gpu&&kind==='cloth'){
   channel(m,'normalMap','linen-n');m.normalScale.setScalar(1.07);m.color.multiplyScalar(1.35)
   channel(m,'roughnessMap','linen-r');m.roughness=1
  }
  if(gpu&&kind==='ceramic'){channel(m,'roughnessMap','oak-r');m.roughness=.52}
  if(gpu&&kind==='metal'){channel(m,'roughnessMap','oak-r');m.roughness=.66;m.envMapIntensity=1.29}
  if(gpu&&kind==='brass'){m.roughness=.32;m.metalness=.81;m.envMapIntensity=1.61;channel(m,'roughnessMap','oak-r')}
  if(gpu&&kind==='paint'){channel(m,'roughnessMap','oak-r');m.roughness=.73}
  if(map&&gpu&&kind==='stone'){m.bumpMap=map;m.bumpScale=.0009;channel(m,'roughnessMap','oak-r');m.roughness=.61}
  if(kind==='glass'){m.blending=T.CustomBlending;m.blendSrcAlpha=T.ZeroFactor;m.blendDstAlpha=T.OneFactor}
  return matsByName[name]=m
 }
 assembly.position.set(-18.5,3.25,0);assembly.visible=false
 for(const [id,g] of Object.entries(groups)){
  const node=g.node=new T.Group();node.position.fromArray(g.p);node.name=id;assembly.add(node)
  g.value=0;g.goal=0;g.id=id
  g.room=/^closet|bedding/.test(id)?'b':/^(media|tv|sofa|curtain|casement)/.test(id)?'l':'k'
 }
 let picture,diningEmitter,diningColor
 function clothMap(name){return name==='cloth:81866a'?'linen-ikat':name==='cloth:7b8677'?'linen-runner':'linen'}
 function load(key){
  if(key==='l')return Promise.all([loadPart('l'),loadPart('d')])
  if(['k','b','d'].includes(key))return loadPart(key)
 }
 function seatSupports(key,tag,geo){
  // Extend the bottom ring of each leg, maintaining the bevel and all
  // animated pivots. Front sofa and rear bed feet already rest on rugs.
  const a=geo.attributes.position
  let low=Infinity,indices=[]
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
   if(y>.052)continue
   if(key==='l'&&tag===78&&x>.22&&y<.033 ||
      key==='k'&&((tag===50||tag===54)&&y<.03||tag===5&&x>2.3&&z>7||tag===15&&y<.051) ||
      key==='b'&&(tag===1&&z>4.7&&z<5.3&&y<.05||tag===15&&y<.051)){
    low=Math.min(low,y);indices.push(i)
   }
  }
  if(!indices.length)return
  for(const i of indices)a.setY(i,a.getY(i)-low+.0185)
  geo.computeBoundingBox();geo.computeBoundingSphere()
 }
 function frameSubset(geometry){
  // The original dark metal part batches the window with the TV trim.
  // Use only its window triangles while the rest of the room is hidden.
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
   const items=await store.model('suite-'+key)
   const entries=items.map(({name,geometry})=>{
    const tag=Number(name.slice(6))
    const [id,finish]=parts[tag]
    return {id,name:finish,tag,geo:geometry}
   }).sort((a,b)=>a.tag-b.tag)
   if(gpu){
    const channels=new Set()
    for(const {name} of entries){
     const kind=name.split(':')[0]
     if(kind==='oak'){channels.add('oak');channels.add('oak-n')}
     if(kind==='cloth'){channels.add(clothMap(name));channels.add('linen-n');channels.add('linen-r')}
     if(['oak','ceramic','metal','brass','paint','stone'].includes(kind))channels.add('oak-r')
    }
    await Promise.all([...channels].map(loadMap))
   }else await store.share('cpu-suite',softwareMaps)
   const mobile=key==='b'?'bedding':key==='l'?'sofa':null
   if(mobile){
    const g=groups[mobile]
    for(const mesh of await collection(store,'0-'+key,g.p))g.node.add(mesh)
   }
   // The same imported parts are animated only in the pilot suite.
   if(key==='k'||key==='l'){
    for(const mesh of await collection(store,'0-'+key,null,groups)){
     groups[mesh.userData.joint].node.add(mesh)
    }
   }
   for(const {id,name,tag,geo} of entries){
   if(id===mobile||[6,9,11,13,16,20,24,28,32,34,90,92,94].includes(tag))continue
   if(key==='k'&&[110,116].includes(tag))continue
   if(key==='l'&&[91,93,95].includes(tag))geo.translate(-.013,0,0)
   if(key==='l'&&tag===86)continue
   if(id==='room'&&(key==='k'||key==='l'||key==='d'&&tag===59)){
    const p=geo.attributes.position,idx=geo.index.array,keep=[]
    // Remove the fixed console panels batched with wall slats, keep the contents.
    if(key==='l'&&(tag===1||tag===15)){
     for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2]
      const y=(p.getY(a)+p.getY(b)+p.getY(c))/3
      if(y<.68&&Math.min(p.getX(a),p.getX(b),p.getX(c))>3.132)continue
      keep.push(a,b,c)
     }
     if(!keep.length)continue
     geo.setIndex(keep)
    }
    for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
     if(key!=='k'&&x<3.5&&z>6.8&&z<8.65&&y>.681&&y<.79)p.setY(i,y-.0325)
     if(key==='k'&&x<.77&&z>4.92&&z<7.68&&y>.918&&y<1.43){
      p.setY(i,y-.033)
      p.setZ(i,z+.235)
     }
    }
    geo.computeBoundingBox();geo.computeBoundingSphere()
   }

   seatSupports(key,tag,geo)
   const n=geo.attributes.position.count,count=geo.index.count
  // Keep the CPU rasterizer's temporary vertex buffer bounded.
  if(!gpu&&n>768){
   const flat=geo.toNonIndexed()
   for(let start=0;start<count;start+=768){
    const chunk=new T.BufferGeometry()
    for(const [key,attr] of Object.entries(flat.attributes)){
     const size=attr.itemSize
     chunk.setAttribute(key,new T.BufferAttribute(attr.array.subarray(start*size,(start+768)*size),size))
    }
    const part=new T.Mesh(chunk,material(name));part.userData.tag=tag;part.castShadow=part.material.depthWrite
    part.receiveShadow=true;groups[id].node.add(part)
   }
   continue
  }
  const mesh=new T.Mesh(geo,material(name))
  if(tag===60&&key==='k'){diningEmitter=mesh.material;diningColor=mesh.material.color.clone()}
  mesh.userData.tag=tag
  if(name.startsWith('tv'))picture=mesh
  mesh.castShadow=mesh.material.depthWrite&&!mesh.material.isMeshBasicMaterial
  mesh.receiveShadow=true
  if(key==='d'&&id==='room'){
   if(tag===59){
    framePart=mesh;whole=geo;frameOnly=frameSubset(geo)
    if(windowsOnly)mesh.geometry=frameOnly
   }
   frame.add(mesh)
  }else groups[id].node.add(mesh)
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
  }else if(g.kind==='slideX'){
   for(let i of [-1,1])pieces.push([-.258,-.098,.331*i,.44,.021,.006],[-.411,-.096,.335*i,.121,.013,.004])
  }else continue
  const fittings=new T.InstancedMesh(hardware,metalFit,pieces.length)
  for(const [i,[x,y,z,w,h,d]] of pieces.entries())fittings.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
  fittings.receiveShadow=true
  fittings.raycast=()=>{}
  g.node.add(fittings)
 }
   changed()
  })
 }
 groups.bedding.kind='jump';groups.bedding.label='кровать'
 const lamps=new T.Group()
 let windowLight,kitchenLight
 if(gpu){
  const lamp=(x,y,z,color,watts,radius)=>{
   const light=new T.PointLight(color,watts,radius,1.7)
   light.position.set(x,y,z);lamps.add(light);return light
  }
  kitchenLight=lamp(1.014,2.063,7.854,0xe3f2ff,3.81,4.28)
  windowLight=lamp(4.344,2.15,9.046,0xe0efff,3.23,4.3)
  assembly.add(lamps)
 }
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
  globalThis.soundscape?.click?.(next)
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
  lamps.visible=here
  if(diningEmitter){
   const fixture=lighting.fixtures?.find(f=>f.id==='dining')
   diningEmitter.color.copy(diningColor).multiplyScalar(here&&fixture?lighting.practical*fixture.level:1)
  }
  if(windowLight){
   const daylight=([1,.63,.78,.56,.71,.035][climate]??1)*(lighting.daylight??1)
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
   if(framePart)framePart.geometry=windowsOnly?frameOnly:whole
   for(const g of list)g.node.visible=!windowsOnly||g.kind==='curtain'||g.kind==='window'
   if(!enabled){target=null;here=false;control.hidden=point.hidden=true}
  },
  get drapes(){return open&&groups.curtain1.node.children.length>0},
  get dimmer(){return open?groups.curtain1.value:0},land(){velocity=.83},
  use:()=>toggle(at(0,0)),click:(x,z)=>toggle(at(x,z)),get sag(){return press}}
}
