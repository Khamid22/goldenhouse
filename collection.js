import * as T from './vendor/three.module.min.js'

// Positive quarter turns follow the plan's +X, +Z, -X, -Z convention.
const palette={
 damask:[0xfff7ed,'damask'],thorHob:[0x1d1e20],oven:[0x2b2c2e],phArmLegs:[0xffffff,'phArmLegs'],phArmSeat:[0xffffff,'phArmSeat'],
 ivoryAsh:[0xfff4e6,'ash'],moss:[0x42594f,'linen'],ochre:[0xae704a,'linen'],indigo:[0x34485c,'linen'],
 walnutDark:[0x96755e,'walnut'],oyster:[0xe8dfc9],oxide:[0x915840],lagoon:[0x375b59],graphite:[0x48464a],biscuit:[0xe0bb93,'linen'],wine:[0x874d47,'linen'],ink:[0x445769,'linen'],oliva:[0x6a7757,'linen'],
 hobTrim:[0xdbd7cd],bronze:[0x746658],nickel:[0xdbd7cd],smoke:[0x262729],glass:[0x24282b],silk:[0xded6c7],case:[0x9a8165,'ash'],
 kOak:[0xfff0da,'kOak'],scandiOak:[0xe6ccb0,'kOak'],scandiFrame:[0x907e6d,'walnut'],
 miele:[0x2b2c2e],hob:[0x1c1d1f],lightstrip:[0xffedbe],
 saddle:[0xe1c3ae,'leather'],rialtoWood:[0xfce6ce,'walnut'],boardOak:[0xe8d6c5,'ash'],nyjoOak:[0xfff7e6,'kOak'],
 sage:[0x919c8c],taupe:[0xb0a193],citrus:[0xe6b448],leaf:[0x748552],
 velvet:[0xb28f77,'linen'],brass:[0xc6a97d],marble:[0xfff9ed,'marble'],leather:[0xcfaa88],ash:[0xf2e4ce,'ash'],lacquer:[0xdad3c4],
 denim:[0x758c9e,'linen'],shell:[0xe4d2b7,'linen'],fern:[0x859278,'linen'],saffron:[0xd8a14e,'linen'],clay:[0xc58569,'linen'],
 flax:[0xffffff,'linen'],walnut:[0xe6dacc,'walnut'],timber:[0xd9c7b4,'timber'],
 iron:[0x4d4842],hide:[0x685548],edge:[0xb19a80],stone:[0xbbb5a6,'linen'],
 rust:[0xd78058,'linen'],percale:[0xfffefa,'linen'],quilt:[0x9eaaaa,'linen'],throw:[0x62716d,'linen']
}
const softParts=new Set(['rust','percale','quilt','throw'])
// Open shells (thin tops, shades, trims) and folded bedding need both faces.
// Every other part is a closed, consistently wound solid and renders one side.
const openModels=new Set(['cafeRound','chairOak','cupidon','kitchen06','mourgue','night','oakCase','pebble','roundOak','sideRound','thor'])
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
   for(let j=0;j<3;j++){
    attributes[0][1][3*i+j]=a[9*i+j]/20000
    attributes[1][1][3*i+j]=a[9*i+3+j]/32767
    attributes[3][1][3*i+j]=a[9*i+8]/32767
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
export async function collection(store,key,pivot=null,hinges=null){
 const layout=await store.share('collection',()=>store.manifest('collection'))
 const rows=layout[key]||[]
 if(!rows.length)return []
 const batch=new Map()
 function map(name){
  if(store.headless)return null
  return store.share('weave-'+name,async()=>{
   const im=new Image()
   im.src='furniture/'+name+'.jpg'
   await im.decode()
   const tile=document.createElement('canvas')
   tile.width=tile.height=store.gpu?768:512
   tile.getContext('2d').drawImage(im,0,0,tile.width,tile.height)
   const t=new T.CanvasTexture(tile)
   t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
   if(name!=='weave')t.colorSpace=T.SRGBColorSpace
   return t
  })
 }
 function material(id,both=true){
  return store.share('collection-material-'+id+(both?'':'-front'),async()=>{
   const [color,tex]=palette[id],metal=['bronze','iron','brass','nickel'].includes(id),cloth=tex==='linen'||tex==='damask'
   const [diffuse,normal]=await Promise.all([tex?map(tex):null,cloth&&store.gpu?map('weave'):null])
   return new T.MeshStandardMaterial({color,map:diffuse,normalMap:normal,normalScale:new T.Vector2(.25,.25),
    vertexColors:!!store.gpu,emissive:id==="lightstrip"?0xffd697:0,roughness:metal?.33:cloth?.86:["glass","hob","miele","oven","thorHob"].includes(id)?.2:.47,metalness:metal?.52:0,side:both?T.DoubleSide:T.FrontSide})
  })
 }
 const models=await Promise.all(rows.map(([name])=>store.share('object-'+name,async()=>
  unpack(await store.bytes('furniture/'+name+'.bin'),store.gpu))))
 for(const [i,[name,x,z,d,w,h,l,y]] of rows.entries()){
  const {groups,size}=models[i]
  const transform=new T.Matrix4().makeRotationY((1-d)*Math.PI/2)
    .scale(new T.Vector3(w/size[0],h/size[1],l/size[2])).setPosition(x,y,z)
  if(pivot)transform.setPosition(x+18.5-pivot[0],y-pivot[1],z-pivot[2])
  for(const [label,src] of groups){
   const [joint,finish]=label.includes('@')?label.split('@'):['',label]
   const leaf=joint&&(key==='0-k'||key==='0-l')
   if(hinges&&!leaf)continue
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
   if(hinges){
    const [a,b,c]=hinges[joint].p
    pose=transform.clone().setPosition(x+18.5-a,y-b,z-c)
   }
   const interactive=key==='0-l'&&name==='arbour'||key==='0-b'&&name==='spencer'&&softParts.has(finish)
   if(pivot&&!interactive)continue
   if(!batch.has(geo))batch.set(geo,{finish,joint,both:openModels.has(name)||softParts.has(finish),interactive:interactive||leaf||key==='0-k'&&finish==='case',transforms:[]})
   batch.get(geo).transforms.push(pose)
  }
 }
 return Promise.all(Array.from(batch,async([geo,{finish,joint,both,interactive,transforms}])=>{
  const accent={
   '3-b':{biscuit:'oliva',quilt:'flax',rust:'fern'},'3-l':{clay:'wine'},'5-l':{damask:'wine',shell:'biscuit'},
   '2-l':{ink:'indigo'},'4-c':{ink:'moss',taupe:'ivoryAsh',velvet:'denim'},'6-k':{ink:'ochre',saffron:'flax',velvet:'clay'},
   '1-c':{taupe:'graphite',velvet:'fern'},'5-k':{taupe:'oyster',kOak:'walnut'},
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
  const mat=await material(finish==='silk'&&joint.startsWith('wall')&&upper[key]?upper[key]:accent[key]?.[finish]||style?.[finish]||finish,both)
  const mesh=new T.InstancedMesh(geo,mat,transforms.length)
  for(const [i,matrix] of transforms.entries()){
   mesh.setMatrixAt(i,matrix)
   mesh.setColorAt(i,store.gpu?new T.Color(0xffffff):mat.color)
  }
  mesh.castShadow=mesh.receiveShadow=true
  mesh.userData.room=key;mesh.userData.joint=joint;mesh.userData.classic=!!(interactive&&!pivot&&!hinges)
  mesh.computeBoundingBox();mesh.computeBoundingSphere()
  return mesh
 }))
}
