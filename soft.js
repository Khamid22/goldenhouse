import * as T from './vendor/three.module.min.js'
export async function software(){
 const {instance}=await WebAssembly.instantiate(await(await fetch('./raster.wasm?v=11')).arrayBuffer())
 const {memory,begin,draw,__heap_base}=instance.exports

 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false})
 let ptr=__heap_base.value,first=true,last='',changed=0,prevTime=0
 const cache=new WeakMap(),textures=new WeakMap()
 let floats=new Float32Array(memory.buffer),bytes=new Uint8Array(memory.buffer)
 function alloc(data){let p=ptr;ptr+=(data.byteLength+15)&~15
 if(ptr>bytes.length){
  memory.grow(Math.max(96,Math.ceil((ptr-bytes.length)/65536)))
  floats=new Float32Array(memory.buffer);bytes=new Uint8Array(memory.buffer)
 }
 bytes.set(new Uint8Array(data.buffer,data.byteOffset,data.byteLength),p);return p}
 let mat=alloc(new Float32Array(16)),view=alloc(new Float32Array(16)),color=alloc(new Float32Array(3)),identity=alloc(new Float32Array(new T.Matrix4().elements))
 function get(key,fn){if(!cache.has(key))cache.set(key,fn());return cache.get(key)}
 function call(mesh,shadow){
 const geo=mesh.geometry,material=mesh.material
 if(!mesh.isMesh||material.isShaderMaterial||shadow&&!mesh.castShadow)return
 const g=get(geo,()=>{
 let {position:p,uv,normal:n}=geo.attributes,verts=[]
 for(let j=0;j<p.count;j++)verts.push(p.getX(j),p.getY(j),p.getZ(j),uv?.getX(j)||0,uv?.getY(j)||0,n.getX(j),n.getY(j),n.getZ(j))
 let index=geo.index?new Uint32Array(geo.index.array):Uint32Array.from({length:p.count},(_,i)=>i)
 geo.computeBoundingBox()
 const {min,max}=geo.boundingBox
 return [alloc(new Float32Array(verts)),p.count,alloc(index),index.length,...['x','y','z'].map(a=>Math.max(-min[a],max[a]))]
 })
 const t=get(material,()=>{
 const map=material.map?.image,u=material.userData
 const mode=u.surface||(u.polish?7:u.pool?5:u.street?6:u.glow?(map?4:11):material.depthWrite===false?3:material.alphaTest?2:material.isMeshBasicMaterial?1:0)
 let tex=0
 if(map&&textures.has(map)&&mode===0)tex=textures.get(map)
 else if(map){
  let w=map.width,h=map.height
  tex=alloc(map.getContext('2d').getImageData(0,0,w,h).data)
  if(mode<=2||mode>=5&&mode<=7){
   // Mips are successive 2x reductions, contiguous and 16-byte aligned.
   // Two small rotating buffers avoid rereading the original HD artwork.
   const pair=[document.createElement('canvas'),document.createElement('canvas')]
   let source=map
   for(let i=0;i<6;i++){
    const small=pair[i&1]
    small.width=w=Math.max(1,w>>1);small.height=h=Math.max(1,h>>1)
    const context=small.getContext('2d',{willReadFrequently:true})
    context.drawImage(source,0,0,w,h)
    alloc(context.getImageData(0,0,w,h).data)
    source=small
   }
   for(const buffer of pair)buffer.width=buffer.height=1
   if(mode===0)textures.set(map,tex)
  }
 }
 return [tex,map?.width||0,map?.height||0,mode,u.scale||0]
 })
 const m=mesh.matrixWorld.elements
 let transform=identity,c=color,n=1
 if(mesh.isInstancedMesh){
 n=mesh.count;transform=get(mesh.instanceMatrix,()=>alloc(mesh.instanceMatrix.array))
 c=get(mesh.instanceColor||mesh.instanceMatrix.array,()=>{
  let rgb=new Float32Array(n*3),col=new T.Color()
  for(let i=0;i<n;i++){
   if(mesh.instanceColor)mesh.getColorAt(i,col)
   else col.copy(material.color)
   col.convertLinearToSRGB().multiplyScalar(255).toArray(rgb,i*3)
  }
  return alloc(rgb)
 })
 floats.set(m,mat/4)
 }else{
 let col=material.color.clone().convertLinearToSRGB()
 floats.set([col.r*255,col.g*255,col.b*255],color/4);floats.set(m,mat/4)
 draw(identity,mat,c,n,g[0],g[1],g[2],g[3],...t,g[4],g[5],g[6]);return
 }
 draw(mat,transform,c,n,g[0],g[1],g[2],g[3],...t,g[4],g[5],g[6])
 }
 let floorLight=0
 const dome=alloc(new Uint8Array(1024*1024*4))
 let points=0,data=0,velocity=0,capacity=0
 const virtual=new T.PerspectiveCamera()
 // Draw nearby solid architecture first. This enables the depth rejection in
 // the rasterizer before processing distant leaves, glazing or other blocks.
 const frustum=new T.Frustum(), combined=new T.Matrix4(), sphere=new T.Sphere()
 function drawView(scene,cam,reflected){
  frustum.setFromProjectionMatrix(combined.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  const solid=[],transparent=[]
  scene.traverseVisible(m=>{
   if(!m.isMesh||m.material.isShaderMaterial)return
   if(m.material.depthWrite===false){if(!reflected)transparent.push(m);return}
   if(!frustum.intersectsObject(m))return
   sphere.copy(m.boundingSphere||m.geometry.boundingSphere).applyMatrix4(m.matrixWorld)
   const d=cam.position.distanceTo(sphere.center)
   m.userData.depth=d-Math.min(3,sphere.radius)
   solid.push(m)
  })
  solid.sort((a,b)=>a.userData.depth-b.userData.depth)
  for(const m of solid)call(m,false)
  for(const m of transparent)if(frustum.intersectsObject(m))call(m,false)
 }

 let d=0,mode=-1,shadowKey=null,currentW=0,currentH=0
 function frame(air,w,h){
  let {point,data:attrs,n,mesh}=air.spray
  const speeds=mesh.geometry.attributes.speed?.array
  if(n>capacity){capacity=point.length/3;points=alloc(point);data=alloc(attrs);if(speeds)velocity=alloc(speeds)}
  floats.set(point.subarray(0,n*3),points/4);floats.set(attrs.subarray(0,n*2),data/4)
  if(velocity)floats.set(speeds.subarray(0,n*3),velocity/4)
  let target=instance.exports.animate(air.time,points,data,n,velocity)
  ctx.putImageData(new ImageData(new Uint8ClampedArray(memory.buffer,target,w*h*4),w,h),0,0)
 }
 return {domElement:canvas,shadowMap:{},setPixelRatio(){},setSize(w,h){canvas.style.width=w+'px';canvas.style.height=h+'px';last=''},render(scene,camera){
 const air=scene.userData.air
 const now=performance.now(),key=[air.quality,camera.fov,camera.position.toArray().map(x=>x.toFixed(4)).join(),camera.rotation.toArray().slice(0,3).map(x=>x.toFixed(5)).join(),$('furn').style.opacity,air.mode,air.doorRevision,air.furnished,scene.userData.indoor?.[0]].join('/')
 if(key!==last){last=key;changed=now}
 const moving=now-changed<205
 if(!moving&&d===1){
 if(air.spray.n&&now-prevTime>35){frame(air,currentW,currentH);prevTime=now}
 return
 }
 prevTime=now;d=moving?0:1
 const budget=air.quality==='eco'?.65:air.quality==='ultra'?1.65:air.quality==='high'?1.35:1
 const factor=Math.min(1,Math.sqrt(budget*(moving?(air.floor>0?418000:302000):1750000)/(innerWidth*innerHeight))),w=currentW=Math.floor(innerWidth*factor),h=currentH=Math.floor(innerHeight*factor)
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true)
 const {x,y,z}=air.sunDir,level=scene.userData.indoor?air.floor*3.25:0
 function setup(cam,reflect,plane=level){
  const p=cam.position
  floats.set(cam.matrixWorldInverse.elements,view/4)
  instance.exports.air(air.mode===4?0:air.mode===5?2:air.mode,x,y,z,dome,p.x,p.y,p.z,reflect,plane)
 }
 const sunKey=[air.mode,air.floor,air.furnished,scene.userData.indoor?.[0],scene.userData.indoor?.[1]].join('/')
 if(first||shadowKey!==sunKey){
 shadowKey=sunKey
 mode=air.mode
 bytes.set(air.dome.image.getContext('2d').getImageData(0,0,1024,1024).data,dome)
 setup(camera,0)
 begin(2048,2048,1,view,1,0,0);scene.traverseVisible(m=>call(m,true));first=false
 }
 const indoor=scene.userData.indoor
 let [cx,cz,r]=indoor||[800,800,0]
 const entry=air.entry??(indoor?1:0)
 if(!floorLight)floorLight=alloc(air.floorLight)
 instance.exports.room(cx,cz,Math.cos(r),Math.sin(r),entry,floorLight,air.furnished?1:0)
 const outside=[.692,.643,.809,.734,.674,.264][mode],fill=outside+entry*([.849,.812,.842,.799,.818,.726][mode]-outside)
 const focal=camera.projectionMatrix.elements[5]*.5
 setup(camera,0)
 begin(w,h,h*focal,view,0,0,fill)
 drawView(scene,camera,false)
 instance.exports.finish()
 // Only render planes visible in this frame. The pool is 49 cm above
 // the paving and requires a separate virtual camera, including in rain.
 const mask=instance.exports.lightpass(!moving)
 if(mask){
  const scale=464/Math.max(innerWidth,innerHeight)
  const mw=Math.max(1,Math.round(innerWidth*scale)),mh=Math.max(1,Math.round(innerHeight*scale))
  for(let pass=1;pass<=2;pass++){
   if(!(mask&pass))continue
   const plane=pass===2 ? .4875 : level-.005*(1-entry)
   virtual.copy(camera);virtual.position.y=plane*2-camera.position.y
   virtual.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ')
   virtual.updateMatrixWorld(true)
   setup(virtual,pass,plane)
   begin(mw,mh,mh*focal,view,0,0,fill)
   drawView(scene,virtual,true)
   instance.exports.lightpass(0)
  }
  setup(camera,0)
  begin(w,h,h*focal,view,-1,0,fill)
 }
 frame(air,w,h)
 }}
}
const $=s=>document.getElementById(s)
