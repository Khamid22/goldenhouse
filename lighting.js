import * as T from './vendor/three.module.min.js'

// The registered luminaires are in metres from the west wall and the centre
// of the corridor. Optical centres are just below the existing fixture lenses.
function luminaires(){
 const list=[]
 const source=(id,room,x,y,z,watts,range,fixed=false)=>list.push({id,room,x,y,z,watts,range,fixed,level:1})
 for(const [room,xs,zs] of [
  ['h',[2.455],[2.73]],['a',[.925],[2.73]],['b',[3.826,4.934],[2.15,4.47]],
  ['k',[.8],[5.31,7.3]],['l',[3.826,4.934],[6.12,8.5]],['o',[1.53],[8.63]]
 ])for(const x of xs)for(const z of zs)source('spot-'+list.length,room,x,2.903,z,.26,3.76,true)
 source('vanity','a',1.354,1.622,3.902,.095,1.75,true)
 source('basin','a',1.354,.333,3.824,.024,1.16,true)
 source('left-reading','b',3.466,.906,1.66,.119,1.97)
 source('right-reading','b',5.456,.906,1.66,.119,1.97)
 source('headboard','b',4.41,2.39,1.77,.14,3.36)
 source('floor-lamp','l',4.988,1.107,6.165,.138,1.84)
 source('pendant','l',4.365,2.348,7.64,.236,2.77)
 source('worktop','k',.52,1.54,6.287,.128,1.62)
 source('hood','k',.65,1.52,7.334,.118,1.64)
 source('dining','k',1.42,1.88,4.66,.27,2.28)
 return list
}

export async function bindLighting({store,root,base,decor,mats,settings,changed,slots:given}){
 const {manifest,lightMap}=await store.lighting('A-2-1')
 const weights={value:new T.Vector4(1,0,0,0)}
 const plan=manifest.meshes.filter(r=>!r[0].startsWith('F'))
 const rugPlans=manifest.meshes.filter(r=>r[0].startsWith('F'))
 const links=[],groups=[]
 const identity=new T.Matrix4(),color=new T.Color()
 const params=Object.assign(settings,{
  layout:manifest.layout,channels:manifest.channels,dimensions:[manifest.width,manifest.height],
  active:false,receivers:[],lightMapIntensity:1.48,daylight:1,practical:1,fixtures:luminaires()
 })
 // The tour owns the seven slots when it also lights the other flats' lamps.
 const slots=given?.length===7?given:Array.from({length:7},(_,i)=>{
  const p=new T.PointLight(0xffd6a4,0,3,1.9)
  p.name='A-2-1 fixture '+i
  // Visible for the whole floor, so walking into the flat changes only
  // intensities and never the light count (which recompiles every shader).
  p.visible=false
  root.add(p)
  return p
 })
 // Emitting lenses, diffuser fabric and the original soft spill sprites use
 // the same fixture controls as their point source. Never recolour another
 // floor's copy of a shared instance buffer.
 const lamps=new Map()
 function pairEmitters(){
  for(const floor of [base,decor])for(const mesh of floor.children){
   if(!mesh.instanceColor||lamps.has(mesh)||
    ![mats.light,mats.glow,mats.lampLinen].includes(mesh.material))continue
   const original=mesh.instanceColor,pairs=[]
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
   const centre=mesh.geometry.boundingBox.getCenter(new T.Vector3())
   for(let k=0;k<mesh.count;k++){
    mesh.getMatrixAt(k,identity)
    const at=centre.clone().applyMatrix4(identity),x=at.x+18.5,y=at.y,z=at.z
    if(x<0||x>5.7||z<1.34||z>9.34)continue
    let d2=.8,source
    for(const fixture of params.fixtures){
     const d=(fixture.x-x)**2+(fixture.y-y)**2+(fixture.z-z)**2
     if(d<d2){source=fixture;d2=d}
    }
    if(source)pairs.push({k,source,level:1})
   }
   if(pairs.length)lamps.set(mesh,{original,local:original.clone(),pairs})
  }
 }
 function outputs(active){
  for(const [mesh,{original,local,pairs}] of lamps){
   mesh.instanceColor=active?local:original
   if(!active)continue
   for(const p of pairs){
    // By day the spill of a switched-off lamp goes with it.
    const level=params.practical*p.source.level*(mesh.material===mats.glow&&!p.source.fixed?params.lampsOn??1:1)
    if(level===p.level)continue
    p.level=level
    const i=p.k
    local.setXYZ(i,original.getX(i)*level,original.getY(i)*level,original.getZ(i)*level)
    local.needsUpdate=true
   }
  }
 }

 // Decode the four linear irradiance states in the built-in lightMap path.
 // Replace the hemispherical diffuse and diffuse IBL on covered faces. Direct
 // lighting and environment reflections still use the r180 lighting model.
 function receivingMaterial(source,tag){
  const material=source.clone()
  material.name=tag
  material.lightMap=lightMap
  material.customProgramCacheKey=()=>source.customProgramCacheKey()+'-atlas-v1'
  material.onBeforeCompile=function(s,r){
   source.onBeforeCompile.call(this,s,r)
   s.uniforms.layoutState=weights
   s.vertexShader='attribute float chart;varying vec3 layoutCoord;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec4 point=vec4(position,1.);
    #ifdef USE_INSTANCING
     point=instanceMatrix*point;
    #endif
    layoutCoord=vec3((modelMatrix*point).xz+vec2(37.5,32.),chart);`)
   const lighting=T.ShaderChunk.lights_fragment_maps.replace(
    'irradiance += lightMapIrradiance;',`
     if(layoutCoord.z>.5&&layoutCoord.x>=0.&&layoutCoord.x<=5.7&&layoutCoord.y>=1.34&&layoutCoord.y<=9.34){
      irradiance=vec3(1.06,1.,.91)*(dot(lightMapTexel,layoutState)*lightMapIntensity);
     }`).replace('iblIrradiance += getIBLIrradiance( geometryNormal );',`
     if(layoutCoord.z<.5||layoutCoord.x<0.||layoutCoord.x>5.7||layoutCoord.y<1.34||layoutCoord.y>9.34)
      iblIrradiance+=getIBLIrradiance(geometryNormal);`)
   s.fragmentShader='uniform vec4 layoutState;varying vec3 layoutCoord;\n'+
    s.fragmentShader.replace('#include <lights_fragment_maps>',lighting)
  }
  return material
 }
 function same(mesh,k,matrix){
  if(!mesh?.isInstancedMesh||k>=mesh.count)return false
  for(let i=0;i<16;i++)if(Math.abs(mesh.instanceMatrix.array[k*16+i]-matrix[i])>1e-5)return false
  return true
 }
 function identify(row){
  const [name,matrix]=row
  const [ref,num,id]=name.split('_'),k=Number(num),j=Number(ref.slice(1))
  const parent=ref[0]==='S'?base:ref[0]==='F'?decor:root
  const target=parent.children[j]
  if(target?.material===mats[id]&&same(target,k,matrix))return target
  // The two rugs belong to independent, asynchronously arriving room groups.
  const found=parent.children.find(m=>m.material===mats[id]&&same(m,k,matrix)&&!m.userData.atlas)
  if(found||ref[0]==='F')return found
  // The GPU and the geometry reader can batch the same walls differently.
  // Only bind a chart to its original material and exact transform.
  for(const [batch,m] of parent.children.entries()){
   if(!m.isInstancedMesh||m.material!==mats[id]||m.userData.atlas)continue
   for(let index=0;index<m.count;index++){
    if(!same(m,index,matrix))continue
    row[0]=ref[0]+batch+'_'+index+'_'+id
    return m
   }
  }
 }
 function install(){
  const queue=new Map()
  for(let i=plan.length-1;i>=0;i--){
   const row=plan[i],mesh=identify(row)
   if(!mesh){
    // Rebuilt surfaces retain scene lighting. Only streamed decor may arrive later.
    if(row[0][0]!=='F')plan.splice(i,1)
    continue
   }
   if(!queue.has(mesh))queue.set(mesh,[])
   queue.get(mesh).push(row)
   plan.splice(i,1)
  }
  for(const [mesh,rows] of queue){
   const skip=new Set()
   for(const [name,matrix,gain,faces,y,delta] of rows){
    const k=Number(name.split('_')[1])
    skip.add(k)
    const geo=mesh.geometry.toNonIndexed()
    const uv=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2)
    const chart=new T.BufferAttribute(new Float32Array(geo.attributes.position.count),1)
    for(const [face,...coordinates] of faces)for(let i=0;i<6;i++){
     uv.setXY(face*6+i,coordinates[2*i],coordinates[2*i+1])
     chart.setX(face*6+i,1)
    }
    geo.setAttribute('uv1',uv);geo.setAttribute('chart',chart)
    const material=receivingMaterial(mesh.material,name)
    const unit=new T.InstancedMesh(geo,material,1)
    unit.name=name
    unit.userData.atlas={layout:params.layout,gain,faces:faces.map(r=>r[0])}
    unit.castShadow=mesh.castShadow;unit.receiveShadow=mesh.receiveShadow
    mesh.getMatrixAt(k,identity);unit.setMatrixAt(0,identity)
    mesh.getColorAt(k,color);unit.setColorAt(0,color)
    unit.computeBoundingBox();unit.computeBoundingSphere()
    unit.visible=false
    mesh.parent.add(unit)
    links.push({unit,gain,material,source:mesh.material})
    params.receivers.push(name)
   }
   const original={count:mesh.count,instanceMatrix:mesh.instanceMatrix,instanceColor:mesh.instanceColor}
   const count=mesh.count-skip.size
   const matrices=new T.InstancedBufferAttribute(new Float32Array(Math.max(1,count)*16),16)
   const colors=new T.InstancedBufferAttribute(new Float32Array(Math.max(1,count)*3),3)
   for(let k=0,index=0;k<mesh.count;k++)if(!skip.has(k)){
    matrices.copyAt(index,mesh.instanceMatrix,k);colors.copyAt(index,mesh.instanceColor,k);index++
   }
   const remainder={count,instanceMatrix:matrices,instanceColor:colors}
   groups.push({mesh,original,remainder})
   if(params.active)Object.assign(mesh,remainder)
  }
  if(queue.size)changed()
 }

 // The sewn rugs share the same physical footprints as the virtual top
 // planes in the bake. Clamp only the 17.5 mm rolled edge into each chart.
 function attachRugs(){
  for(let i=rugPlans.length-1;i>=0;i--){
   const [name,matrix,gain,faces]=rugPlans[i]
   const unit=store.rugs.get(name.startsWith('F9_')?'l':'b')
   if(!unit)continue
   const [,u0,v0,u1,v1,u2,v2]=faces.find(([side])=>side===2)
   const geo=unit.geometry,p=geo.attributes.position
   const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
   const chart=new T.BufferAttribute(new Float32Array(p.count),1)
   const saturate=v=>Math.max(0,Math.min(1,v))
   for(let n=0;n<p.count;n++){
    const x=saturate((p.getX(n)-18.5-matrix[12])/matrix[0]+.5)
    const z=saturate((p.getZ(n)-matrix[14])/matrix[10]+.5)
    uv.setXY(n,u0+(u1-u0)*z+(u2-u0)*x,v0+(v1-v0)*z+(v2-v0)*x)
    chart.setX(n,p.getY(n)>.026?1:0)
   }
   geo.setAttribute('uv1',uv);geo.setAttribute('chart',chart)
   const source=unit.material,material=receivingMaterial(source,name)
   unit.material=material
   unit.userData.atlas={layout:params.layout,gain,faces:[2]}
   links.push({unit,source,material,gain})
   params.receivers.push(name)
   rugPlans.splice(i,1)
   changed()
  }
 }
 let lastCount=0
 function update(active,loc,furnished,dimmer,weather){
  if(active&&rugPlans.length)attachRugs()
  if(active&&lastCount!==decor.children.length){
   if(plan.length)install()
   pairEmitters()
   lastCount=decor.children.length
  }
  const onFloor=active||!!params.onFloor
  if(!given)for(const p of slots)if(p.visible!==onFloor)p.visible=onFloor
  if(active!==params.active){
   params.active=active
   for(const {mesh,original,remainder} of groups)Object.assign(mesh,active?remainder:original)
   if(!active)for(const p of slots)p.intensity=0
   for(const {unit} of links)unit.visible=active

   if(!active)outputs(false)
   changed()
  }
  if(!active)return
  outputs(true)
  const closed=T.MathUtils.smoothstep(dimmer,0,1)
  weights.value.set(furnished?1-closed:0,furnished?closed:0,furnished?0:1-closed,furnished?0:closed)
  params.variant=params.channels[(furnished?0:2)+(closed>=.5?1:0)]
  params.curtain=closed
  const sky=[1,.65,.82,.57,.82,.039][weather]
  const gain=Math.PI*params.lightMapIntensity*params.daylight*sky
  for(const {unit,source,material,gain:scale} of links){
   unit.visible=true
   material.lightMapIntensity=gain*scale
   if(material.map!==source.map||material.normalMap!==source.normalMap||material.roughnessMap!==source.roughnessMap){
    for(const name of ['map','normalMap','roughnessMap','aoMap','aoMapIntensity','roughness'])material[name]=source[name]
    if(source.normalScale)material.normalScale.copy(source.normalScale)
   }
  }
  let idx=0
  const room=loc.roomKey||'h'
  for(const spot of params.fixtures){
   if(room!==spot.room||!spot.fixed&&!furnished)continue
   const light=slots[idx++]
   light.name='A-2-1 '+spot.id
   light.position.set(spot.x-18.5,spot.y+3.25,spot.z)
   light.color.setHex(spot.fixed?0xffd4a4:0xffb777)
   light.intensity=spot.watts*spot.level*(spot.fixed?1:params.lampsOn??1)*params.practical*(weather===5?1.66:room==='b'?1.37:room==='l'?.75:1)
   light.distance=spot.range
  }
  for(;idx<slots.length;idx++)slots[idx].intensity=0
 }
 install()
 pairEmitters()
 await store.prime?.(links.map(({unit})=>unit))
 return {update}
}
