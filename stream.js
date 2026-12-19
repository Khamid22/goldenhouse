import * as T from './vendor/three.module.min.js'

// The headless geometry reader can also run from a packaged dist/ without a
// web server. It reads the same GLBs and instance records as the browser.
export async function assetsFor(renderer){
 const headless=typeof Image==='undefined'
 const gpu=renderer.isWebGLRenderer&&!headless
 const tasks=new Map()
 function share(key,fn){
  if(!tasks.has(key))tasks.set(key,fn().catch(error=>{tasks.delete(key);throw error}))
  return tasks.get(key)
 }
 async function bytes(path){
  if(headless){
   const {readFile}=await import('node:fs/promises')
   const buf=await readFile(new URL(path,import.meta.url))
   return buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)
  }
  const r=await fetch(path)
  if(!r.ok)throw Error(path+' · '+r.status)
  return r.arrayBuffer()
 }
 async function manifest(key){
  return JSON.parse(new TextDecoder().decode(await bytes('rooms/'+key+'.json'+(!headless&&key==='suite'?'?v=release6a':!headless&&['collection','layout'].includes(key)?'?v=trace23':''))))
 }
 const layout=await manifest('layout')
 let textures
 if(gpu){
  const {KTX2Loader}=await import('./vendor/loaders/KTX2Loader.js')
  textures=new KTX2Loader().setTranscoderPath('vendor/libs/basis/').setWorkerLimit(2).detectSupport(renderer)
 }
 async function modelBytes(file){
  const path='rooms/'+file+'.glb'
  // The local offline file already stores the original GLBs. The network
  // path losslessly unwraps the same GLBs before the normal Meshopt decode.
  if(!headless&&typeof tourFile==='undefined'&&(file.startsWith('suite-')||file==='shared-suiteDuvet'||file==='shared-suiteLamp')){
   const [raw,codec]=await Promise.all([bytes(path+'.zst'+(file.startsWith('suite-')?'?v=release6a':'')),share('transport',async()=>{
    const {ZSTDDecoder}=await import('./vendor/libs/zstddec.module.js')
    const decoder=new ZSTDDecoder()
    await decoder.init()
    return decoder
   })])
   return codec.decode(new Uint8Array(raw)).buffer
  }
  return bytes(path)
 }
 async function model(file){
  return share(file,async()=>{
   const [loader,data]=await Promise.all([share('glTF',async()=>{
    const [{GLTFLoader},{MeshoptDecoder}]=await Promise.all([
     import('./vendor/loaders/GLTFLoader.js'),import('./vendor/libs/meshopt_decoder.module.js')])
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    if(textures)loader.setKTX2Loader(textures)
    return loader
   }),modelBytes(file)])
   const {scene}=await loader.parseAsync(data,'')
   scene.updateMatrixWorld(true)
   const meshes=[]
   scene.traverse(node=>{
    if(!node.isMesh)return
    let name=node.name,geometry=node.geometry
    if(/^mesh_\d+/.test(name)&&file.startsWith('suite-')){
     // gltfpack's child carries the position dequantisation matrix.
     // Resolve it before parenting under the hinge or slider in the room.
     name=node.parent.name
     geometry=geometry.clone()
     for(const [key,a] of Object.entries(geometry.attributes)){
      const width=a.itemSize
      const decoded=new T.BufferAttribute(new Float32Array(width*a.count),width)
      for(let i=0;i<a.count;i++)for(let c=0;c<width;c++)decoded.setComponent(i,c,a.getComponent(i,c))
      geometry.setAttribute(key,decoded)
     }
     geometry.applyMatrix4(node.matrixWorld)
    }
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    meshes.push({name,geometry,material:node.material})
   })
   return meshes
  })
 }
 function texture(name,suffix='',anisotropy=8){
  const file='maps/'+name+suffix+'.ktx2'+(/^(linen|oak)-r$/.test(name)?'?v=release6a':'')
  return share(file,async()=>{
   const t=await textures.loadAsync(file)
   t.colorSpace=name==='field'||/-(n|r|orm)$/.test(name)?T.NoColorSpace:T.SRGBColorSpace
   if(name==='field'){
    t.minFilter=t.magFilter=T.LinearFilter
   }else{
    t.wrapS=t.wrapT=T.RepeatWrapping
    const cap=renderer.capabilities.getMaxAnisotropy()
    t.anisotropy=/^(parquet|cement|veins|lime|pave|bitumen)(-|$)/.test(name)?cap:Math.min(anisotropy,cap)
    if(name==='pave-n'||name==='pave-orm')t.repeat.set(108/2.4,94/2.4)
   }
   return t
  })
 }
 // Progress only after the previous mip chain has been available to a draw.
 // Replace entire material sets, keeping the previous tier on a failed fetch.
 const steps=new Map()
 function progressive(key,tiers,stage){
  const job=steps.get(key)||{level:-1}
  steps.set(key,job)
  function advance(){
   if(job.task)return job.task
   if(job.level>=job.goal)return
   const index=job.level+1
   job.task=stage(tiers[index]).then(()=>{
    job.task=null;job.level=index
    if(index<job.goal)requestAnimationFrame(()=>requestAnimationFrame(()=>advance()?.catch(console.warn)))
   },err=>{job.task=null;throw err})
   return job.task
  }
  return goal=>{
   job.goal=Math.max(goal,job.goal??-1)
   if(job.level<0)return advance()
   advance()?.catch(console.warn)
  }
 }
 async function inject(key,{geo,finish}){
  const data=await bytes('rooms/'+key+'.bin'+(headless?'':'?v=trace23'))
  const size=new DataView(data).getUint32(0,true)
  const rows=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,size)))
  const dependencies=new Set(rows.map(r=>layout.shapes[r.shape]).filter(Boolean))
  const shapes=[...dependencies].map(async file=>{
   for(const {name,geometry} of await model(file))geo[name]=geometry
  })
  const [mats]=await Promise.all([Promise.all(rows.map(finish)),...shapes])
  let start=4+Math.ceil(size/4)*4
  return rows.map(({id,shape,classic,cast,count},i)=>{
   const m=new T.InstancedMesh(geo[shape],mats[i],count)
   m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*count),3)
   if(classic)m.userData.classic=true
   m.userData.room=key
   m.userData.row=i
   m.receiveShadow=true;m.castShadow=cast
   const values=new Float32Array(data,start,count*19)
   for(let j=0;j<count;j++){
    m.instanceMatrix.array.set(values.subarray(j*19,j*19+16),j*16)
    m.instanceColor.array.set(values.subarray(j*19+16,j*19+19),j*3)
   }
   start+=count*76
   m.computeBoundingBox()
   m.boundingSphere=m.boundingBox.getBoundingSphere(new T.Sphere())
   if(m.material.userData.foliage)m.boundingSphere.radius+=.12
   return m
  })
 }
 async function lighting(layout){
  const stem='lighting/'+layout
  const [data,lightMap]=await Promise.all([bytes(stem+'.bin?v=release6a'),textures.loadAsync(stem+'.ktx2?v=release6a')])
  lightMap.colorSpace=T.NoColorSpace
  lightMap.channel=1
  lightMap.flipY=false
  lightMap.magFilter=lightMap.minFilter=T.LinearFilter
  lightMap.name=layout
  const manifest=JSON.parse(new TextDecoder().decode(data))
  if(!manifest.meshes.length||lightMap.image.width!==manifest.width||lightMap.image.height!==manifest.height)
   throw Error('Invalid lighting atlas '+layout)
  return {manifest,lightMap}
 }
 return {bytes,gpu,headless,layout,model,texture,progressive,manifest,inject,share,lighting,rugs:new Map(),
  get refining(){for(const step of steps.values())if(step.task)return true;return false}}
}

// A scan is shared by every material listed here, at the same physical scale.
// ORM is a single linear texture with AO in red and roughness in green.
export async function surfaceMaps(store,mats){
 if(!store.gpu)return {}
 const upgrades={}
 const tiered=new Set(['cement','bitumen','veins','facade'])
 let timberReady=false
 // The second ETC1S plane encodes the measured signed colour error of the
 // first. Both planes use identical UVs and each mip level is filtered in
 // linear light. The two materials have independent uniforms.
 function refinement(mat){
  const u={map:{value:null},ready:{value:false}}
  const base=mat.onBeforeCompile
  mat.onBeforeCompile=function(shader,renderer){
   base.call(this,shader,renderer)
   shader.uniforms.errorPlane=u.map
   shader.uniforms.hasRefinement=u.ready
   const map=T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;',`
    if(hasRefinement)sampledDiffuseColor.rgb=clamp(sampledDiffuseColor.rgb+
     (texture2D(errorPlane,vMapUv).rgb-.5)/3.,0.,1.);
    diffuseColor*=sampledDiffuseColor;
   `)
   shader.fragmentShader='uniform sampler2D errorPlane;uniform bool hasRefinement;\n'+
    shader.fragmentShader.replace('#include <map_fragment>',map)
  }
  return plane=>{u.map.value=plane;u.ready.value=true}
 }
 const refinePlaster=refinement(mats.plaster),refineBark=refinement(mats.bark)
 // Bark grooves need full colour even at window distances. The outdoor
 // colour refinement and the close-up normal can then arrive independently.
 upgrades.limeDetail=()=>store.share('lime-detail',async()=>refinePlaster(await store.texture('lime-delta')))
 const bark=store.progressive('trunk',['preview','window','outside','near'],async step=>{
  const mat=mats.bark
  if(step==='outside'){
   refineBark(await store.texture('trunk-delta'))
  }else if(step==='near'){
   mat.normalMap=await store.texture('trunk-n')
  }else{
   const low=step==='preview'
   const [map,normal]=await Promise.all([
    store.texture('trunk',low?'-lo':''),
    store.texture('trunk-n',low?'-lo':'-mid')])
   mat.map=map;mat.normalMap=normal
   mat.normalScale.setScalar(.69);mat.roughness=.87
   if(low)mat.needsUpdate=true
  }
 })
 upgrades.trunkStart=()=>bark(0)
 upgrades.trunkWindow=()=>bark(1)
 upgrades.trunkOutside=()=>bark(2)
 upgrades.trunk=()=>bark(3)
 const settings={
  pave:[['pave',.65,.98,true]],
  lime:[['plaster',.27,.93,true]],bitumen:[['bitumen',.83,.96,true]],
  parquet:[['wood',.12,.97],['parquet',.66,.82,true]],
  veins:[['marble',.22,.76],['ghEmperador',.12,.81],['ghMarquetry',.13,.59],['tile',.35,.69]],
  facade:[['sandstone',.54,.91,true]],
  cement:[['stone',.41,.95]],garage:[['concrete',.56,.91,true]]
 }
 for(const [key,materials] of Object.entries(settings)){
  const name=key==='garage'?'cement':key==='facade'?'veins':key
  const levels=tiered.has(key)?['-lo','-mid','']:['-lo','']
  const load=store.progressive(key,levels,async suffix=>{
   const [base,norm,orm]=await Promise.all([
    materials.some(a=>a[3])&&store.texture(name,suffix),
    store.texture(name+'-n',suffix),
    store.texture(name+'-orm',suffix)])
   for(const [id,strength,rough,replace] of materials){
    const mat=mats[id]
    if(!mat?.isMeshStandardMaterial)continue
    if(id==='wood'&&(timberReady||suffix))continue
    const initial=!mat.normalMap
    if(replace)mat.map=base
    mat.normalMap=norm;mat.normalScale.setScalar(strength)
    if(orm){mat.aoMap=mat.roughnessMap=orm;mat.aoMapIntensity=id==='pave'?.51:.43}
    mat.roughness=rough
    if(initial)mat.needsUpdate=true
   }
  })
  upgrades[key]=()=>load(levels.length-1)
  upgrades[key+'Preview']=()=>load(1)
  upgrades[key+'Start']=()=>load(0)
 }
 // An interior parquet surface is introduced only on a residential floor.
 // Outdoor timber has a dedicated linear pair for grazing specular highlights.
 await Promise.all(['pave','trunk','cement','veins','lime','bitumen','facade'].map(key=>upgrades[key+'Start']()))
 const wood=mats.wood
 if(wood?.isMeshStandardMaterial){
  const [normal,orm]=await Promise.all([store.texture('parquet-n','-lo'),store.texture('parquet-orm','-lo')])
  wood.normalMap=normal;wood.normalScale.setScalar(.12)
  wood.aoMap=wood.roughnessMap=orm;wood.aoMapIntensity=.43;wood.roughness=.97
  // Resolve the slat roughness across the square. The pergola's own
  // close-range timber overrides this set as before.
  upgrades.bench=()=>store.share('bench-roughness',async()=>{
   const orm=await store.texture('parquet-orm')
   if(!timberReady)wood.aoMap=wood.roughnessMap=orm
  })
  upgrades.timber=()=>store.share('exterior-timber',async()=>{
   const [n,r]=await Promise.all([store.texture('timber-n'),store.texture('timber-orm')])
   // Undo the channel expansion from the encoder in the existing material
   // factors. Three multiplies tangent XY and roughness before shading.
   wood.normalMap=n;wood.normalScale.setScalar(.12/2)
   wood.aoMap=wood.roughnessMap=r;wood.roughness=.97/4
   timberReady=true
  })
 }
 return upgrades
}
