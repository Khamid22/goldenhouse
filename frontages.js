import * as T from 'three'
import {InteriorMappingMaterial} from 'three-fenestra'

// Original orthographic room studies. A central wall filling 62% of the cell
// matches the backScale of the parallax box. The second atlas is transparent.
// No starter textures. The drawn profiles are distant exterior imagery only.
function drawings(front){
 const page=document.createElement('canvas')
 const cells=front?4:6
 page.width=page.height=cells*256
 const c=page.getContext('2d')
 const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)}
 function gradient(x,y,w,h,...colors){
  const g=c.createLinearGradient(x,y,w,h)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
 }
 function round(x,y,r,fill){
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
 }
 function side(x,y,u,v,shade){
  c.fillStyle=shade;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineTo(256-u,v);c.lineTo(256-x,y);c.closePath();c.fill()
 }
 for(let i=0;i<cells*cells;i++){
  c.save();c.translate(256*(i%cells),256*Math.floor(i/cells));c.beginPath();c.rect(0,0,256,256);c.clip()
  if(!front){
   const spruce=['#3c5356','#594e4c','#666055','#86664a'][i%4],x=69+i*33%112
   rect(0,0,256,256,gradient(0,0,256,0,'#988877','#887863','#b7a993','#ad9c85'))
   side(0,0,49,49,gradient(0,0,0,50,'#b6af9f','#ddd0b6','#afa08b'))
   side(0,256,49,207,gradient(0,210,0,256,'#4e4037','#81684f'))
   rect(49,49,158,158,gradient(0,49,0,207,'#a5917e','#e2d6c4',i%2?'#b6977e':'#999582'))
   rect(48,47,160,6,'#ece5d6');rect(49,52,158,3,'#63534c55')
   rect(49,196,158,11,'#4e473e')
   const a=i%3?58:154
   const variant=i%9
   if(i%7===3){c.translate(256,0);c.scale(-1,1)}
   rect(a,65,42,136,'#473a30');rect(a+4,69,34,130,spruce)
   if(i%2){
    for(let n=0;n<4;n++){
     for(let k=0;k<6;k++){
      const h=(n*7+k*5+i)%13
      rect(a+5+k*5,76+n*32+h,4,19-h,['#af8171','#cdc1a8','#737a69','#3a3533'][k%4])
     }
     rect(a+4,95+n*32,34,3,'#cab79a')
    }
   }else rect(a+34,131,7,3,'#d0af74')
   const b=i%3?112:63
   // Distinct uses, silhouettes and wall treatments at window scale.
   if(variant===0){
    rect(b,86,70,48,'#473b34');rect(b+3,89,64,42,'#ece0ca')
    rect(b+7,93,56,34,spruce);round(b+28,104,9,'#c58961')
    rect(b+7,114,56,13,'#87836f')
   }else if(variant===1||variant===2){
    rect(b-3,74,76,47,'#715441')
    for(let n=0;n<3;n++)rect(b+n*25,76,22,42,n===1?'#cab599':'#b39b7d')
    rect(b-3,122,76,28,'#e3c7a9')
    rect(b+37,132,28,17,'#565453')
    rect(b+34,126,34,5,'#443b31')
   }else if(variant===3){
    rect(b-4,94,79,46,'#685748');rect(b,97,71,39,'#222b33')
    rect(b+28,140,14,10,'#3b342a')
   }else if(variant===4){
    round(b+33,111,28,'#614b38');round(b+33,111,25,'#95a4a7')
    round(b+31,107,20,'#b7c0be')
   }else if(variant===5||variant===6){
    rect(b+8,77,64,126,'#917457');rect(b+12,82,56,117,'#353432')
    rect(b+18,82,39,117,variant===5?'#ceaa7e':'#494c44')
    rect(b+26,111,8,77,'#997653')
   }else if(variant===7){
    rect(b-6,96,87,6,'#725448');rect(b+12,78,25,18,'#68787a')
    rect(b+45,86,23,10,'#ac7f4f')
   }
   if(variant<=4){
    rect(b-7,156,91,45,spruce);rect(b-9,152,95,4,'#e4c094')
    for(let j=1;j<3;j++)rect(b-7+30*j,156,1,45,'#342a25')
   }else if(variant!==5){
    rect(65,171,126,33,spruce)
    for(let j=0;j<3;j++)rect(68+j*40,158+(j%2)*5,37,35,['#bba48c','#e0c0a4','#8e867d'][j])
   }
   if(i%3===0||variant===8){
    const px=variant===8?79:b+65,py=variant===8?190:151
    rect(px-8,py-20,15,20,'#b27853')
    for(let j=0;j<19;j++)round(px+Math.sin(33*j)*13,py-27-16*Math.cos(2*j),7,'#4c5945')
   }
   const shade=c.createRadialGradient(x,84,2,x,84,67)
   shade.addColorStop(0,'#ffe6b7ee');shade.addColorStop(1,'#ffc87100')
   rect(x-68,16,136,136,shade)
   rect(x,15,1.8,66,'#514338')
   if(i%3===1)round(x,85,11,'#fff1c6')
   else{rect(x-16,75,32,14,spruce);rect(x-14,88,28,3,'#ffedb5')}
  }else if(i%4===1){
   const drop=44+(i*23)%201
   for(let j=0;j<drop;j+=7)rect(0,j,256,7,gradient(0,j,0,j+7,'#454042de','#9c9587ed','#d3c8b2ef','#6a6256cc'))
   for(let x of [21,235])rect(x,0,2,drop,'#574d42af')
  }else if(i!==0&&i!==14){
   const offset=i%2?1:-1
   for(let x=0;x<256;x++){
    const d=Math.min(x,255-x),end=x<128?12+(i*43)%102:12+(i*57)%132
    if(d>end&&i!==7)continue
    const a=.7+.13*Math.cos(x*.325)+.085*Math.sin(x*.896)+.079*Math.cos(x*.124)
    const col=i%3===0?[135,150,154]:i%3===1?[169,123,84]:[221,205,184]
    const ink='rgba('+col.map(v=>Math.round(v*a)).join(',')+','+(i===7?.62:.91)+')'
    rect(x,0,1,251+offset*Math.cos(x),ink)
   }
   rect(0,0,256,9,'#746856df')
  }
  c.restore()
 }
 const t=new T.CanvasTexture(page)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 t.name=front?'Sashes · original blind and drape elevations':'Sashes · thirty-six original rooms'
 return t
}

export function frontages(reflection,weather,real){
 const room=new InteriorMappingMaterial({
  instanced:true,planeSize:new T.Vector2(1,1),depth:1.18,backScale:.62,
  backAtlas:drawings(false),backAtlasCols:6,backAtlasRows:6,
  frontAtlas:drawings(true),frontAtlasCols:4,frontAtlasRows:4,
  glassThickness:.048,frontTransmission:.51,roughness:.84,
  color:0xaba69f,envMapIntensity:.14,emissiveVariation:{litRatio:.08}
 })
 room.name='Fenestra · occupied elevations'
 const prepare=room.onBeforeCompile.bind(room)
 room.onBeforeCompile=(shader,renderer)=>{
  prepare(shader,renderer)
  // Hold the room ID constant across the whole triangle. Perspective interpolation
  // noise must never change the atlas index or occupant at a pixel boundary.
  for(const k of ['vertexShader','fragmentShader'])shader[k]=shader[k].replace('varying vec3 vImWindowId;', 'flat varying vec3 vImWindowId;')
  shader.vertexShader='attribute float loggia; varying float rearDoor;\n'+shader.vertexShader.replace('vImFade = instanceFade;', 'vImFade = instanceFade; rearDoor=loggia;').replace('vImLod = instanceLod;',
   'vImLod = instanceLod * (1.-smoothstep(19.,46.,distance(_imModel[3].xyz,cameraPosition)));')
  shader.fragmentShader='varying float rearDoor;\n'+shader.fragmentShader.replace('gl_FragColor.rgb += _imInteriorEmissive;',
   `gl_FragColor.rgb = gl_FragColor.rgb * .45 + _imInteriorEmissive;
    vec2 d=abs(vInteriorLocalXY);
    // Integrate thin framing across a screen pixel at grazing angles.
    vec2 aa=clamp(.5*fwidth(vInteriorLocalXY),vec2(.0001),vec2(.075));
    if(rearDoor>1.5){
     float frame=max(1.-smoothstep(.018-aa.x,.018+aa.x,d.x),smoothstep(.464-aa.y,.464+aa.y,d.y));
     gl_FragColor.rgb=mix(gl_FragColor.rgb*.82,vec3(.044,.047,.051),frame);
    }else if(rearDoor>.5){
     float trim=max(smoothstep(.47-aa.x,.47+aa.x,d.x),max(smoothstep(.44-aa.y,.44+aa.y,d.y),1.-smoothstep(.012-aa.x,.012+aa.x,d.x)));
     // A deeper band of shade under the slab and light bounced off the
     // floor. Screen positions vary per home, and stay fixed in motion.
     float sky=smoothstep(.02,.41,.50-vInteriorLocalXY.y)*smoothstep(.004,.21,.5-d.x);
     float screen=.94+.32*vImWindowId.x;
     vec3 reveal=mix(vec3(.21,.22,.26),vec3(1.08,1.04,.96),sky);
     gl_FragColor.rgb=mix(gl_FragColor.rgb*screen*reveal,vec3(.039,.04,.042),trim);
    }`)
 }
 // Independent thin-film reflection above the recessed window image. Both
 // layers are front-facing only, so real rooms see straight out to the court.
 const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,
  uniforms:{courtMap:reflection,weather,trueGate:real.uniform,truePlans:real.plans},
  vertexShader:`
   attribute float loggia;
   varying vec3 world,n;varying float shade;varying vec2 edge;
   ${real.glsl}
   void main(){
    mat4 m=modelMatrix*instanceMatrix;
    world=toTrue((m*vec4(position.xy,loggia>1.5?.047:.008,1.)).xyz);
    n=normalize(m[2].xyz);edge=position.xy;
    shade=fract(dot(m[3].xyz,vec3(.367,.175,.263)));
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   varying vec3 world,n;varying float shade;varying vec2 edge;
   uniform samplerCube courtMap;uniform float weather;
   void main(){
    vec3 v=normalize(world-cameraPosition);
    vec3 r=reflect(v,n);
    vec2 bounds=vec2(27.5,22.8);
    vec2 t=(bounds-sign(r.xz)*clamp(world.xz,-bounds+.02,bounds-.02))/max(abs(r.xz),vec2(.0001));
    vec3 hit=world+r*min(t.x,t.y);
    float exterior=smoothstep(.1,.63,max(abs(world.x)-27.5,abs(world.z)-22.8));
    vec3 ray=mix(normalize(hit-vec3(0.,5.,4.)),r,max(exterior,smoothstep(40.,54.,hit.y)));
    vec3 env=textureLod(courtMap,ray,.73+shade*1.42).rgb;
    float k=1.-clamp(abs(dot(n,v)),0.,1.);
    // Reduce sky exposure under each lintel and behind the side reveals.
    float skyView=smoothstep(.0,.255,.5-edge.y)*smoothstep(.0,.195,.5-abs(edge.x));
    float alpha=(.041+shade*.083+.41*pow(k,4.))*(.42+.58*skyView);
    env/=1.+.36*env;
    gl_FragColor=vec4(env*vec3(.57,.72,.815)+vec3(.012,.018,.021),alpha*(weather>4.5?.52:1.));
   }`})
 glass.name='Sashes · court reflection'
 // A laminated guard at the actual edge of the slab, sampling the
 // courtyard and sky rather than a diagonal stroke baked on every pane.
 const rail=glass.clone()
 rail.name='Loggia · laminated guard'
 rail.uniforms=glass.uniforms
 rail.vertexShader=glass.vertexShader.replace('attribute float loggia;','')
  .replace('position.xy,loggia>1.5?.047:.008,1.', 'position,1.')
 rail.fragmentShader=glass.fragmentShader.replace('(.041+shade*.083+.41*pow(k,4.))*(.42+.58*skyView)','.073+shade*.042+.36*pow(k,4.)')
 function neighbourhood(scene,faces){
  const count=faces.reduce((n,f)=>n+6*f.levels,0)
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),room,count)
  mesh.name='District · Fenestra impostors'
  mesh.userData.elevations=faces.length
  const m=new T.Object3D(),tone=new T.Color()
  let index=0
  for(const {x,z,j,ax,az,span,depth,levels,style} of faces){
   m.rotation.y=j*Math.PI*.5
   for(let floor=0;floor<levels;floor++)for(let col=0;col<6;col++){
    const shop=floor===0,bay=style===0?(col===1||col===4):style===1?(col===2||col===3):col%5===0
    const u=shop?4:bay?8:style===1?12:18,v=shop?9:14
    const w=85-2*u,h=shop?83:bay?78:style===2?55:63
    const off=span*((col+.5)/6-.5)
    const top=3*(floor+1)-v/32,bottom=3*floor+(bay&&!shop?36:96-v-h)/32
    m.position.set(x+ax*(depth+.112)+az*off,(top+bottom)*.5,z+az*(depth+.112)-ax*off)
    m.scale.set(span*(w-2)/512,top-bottom-.052,1)
    m.updateMatrix()
    mesh.setMatrixAt(index,m.matrix)
    mesh.setColorAt(index++,tone.setHex([0xcbd1ce,0x8495a0,0xe9ddd0,0xc2c7cc][(floor*11+col*3+j)%4]))
   }
  }
  mesh.receiveShadow=true
  attach(mesh,scene,false,true)
  scene.add(mesh)
 }
 // Cull whole planar courses. Selection is conservative under walking,
 // zooming and rotation. Both room and reflection use the same ordering.
 // Retain the original buffers for shadow, reflected and picking passes.
 const courses=[],eye=new T.Vector3(),axis=new T.Vector3(),look=new T.Vector3()
 const vp=new T.Matrix4(),view=new T.Frustum()
 let fov=0,aspect=0,needsSelection=true
 function register(mesh,skin,parent){
  const full=mesh.geometry,source=mesh.instanceMatrix,tone=mesh.instanceColor
  const subset=full.clone(),matrices=source.clone(),colors=tone.clone()
  const sets=[],m=new T.Matrix4(),v=new T.Vector3(),n=new T.Vector3()
  let group
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,m);m.premultiply(parent.matrixWorld)
   v.setFromMatrixPosition(m);n.setFromMatrixColumn(m,2).normalize()
   const distance=n.dot(v)
   if(!group||group.n.dot(n)<.999||Math.abs(group.d-distance)>.12){
    group={n:n.clone(),d:distance,box:new T.Box3(),i,end:i}
    sets.push(group)
   }
   group.box.expandByPoint(v)
   group.end++
  }
  for(const g of sets)g.box.expandByScalar(4)
  courses.push({mesh,skin,full,source,tone,subset,matrices,colors,sets,count:mesh.count,draw:mesh.count})
 }
 function select(camera){
  look.setFromMatrixColumn(camera.matrixWorld,2)
  const p=camera.projectionMatrix.elements
  const changed=needsSelection||p[0]!==aspect||p[5]!==fov||
   eye.distanceToSquared(camera.position)>1||look.dot(axis)<.998
  if(changed){
   aspect=p[0];fov=p[5];eye.copy(camera.position);axis.copy(look)
   vp.copy(camera.projectionMatrix)
   vp.elements[0]*=.75;vp.elements[5]*=.75
   view.setFromProjectionMatrix(vp.multiply(camera.matrixWorldInverse))
  }
  for(const c of courses){
   const {mesh,skin,full,source,tone,subset,matrices,colors}=c
   if(changed){
    let update=needsSelection
    for(const g of c.sets){
     const hit=g.n.dot(eye)>g.d-1.4&&view.intersectsBox(g.box)
     if(hit!==g.hit){g.hit=hit;update=true}
    }
    if(update){
     let used=0
     const ids=full.attributes.instanceWindowId,tags=subset.attributes.instanceWindowId
     for(const {hit,i,end} of c.sets)if(hit){
      matrices.array.set(source.array.subarray(i*16,end*16),used*16)
      colors.array.set(tone.array.subarray(i*3,end*3),used*3)
      tags.array.set(ids.array.subarray(i*3,end*3),used*3)
      used+=end-i
     }
     matrices.needsUpdate=colors.needsUpdate=tags.needsUpdate=true
     c.draw=used
    }
   }
   if(c.count===c.draw)continue
   mesh.count=skin.count=c.draw
   mesh.geometry=skin.geometry=subset
   mesh.instanceMatrix=skin.instanceMatrix=matrices
   mesh.instanceColor=colors
  }
  needsSelection=false
 }
 function restore(){
  for(const c of courses){
   if(c.count===c.draw)continue
   const {mesh,skin}=c
   mesh.count=skin.count=c.count
   mesh.geometry=skin.geometry=c.full
   mesh.instanceMatrix=skin.instanceMatrix=c.source
   mesh.instanceColor=c.tone
  }
 }
 const panels=[]
 function attach(mesh,parent,loggia,distant=false){
  const geometry=mesh.geometry=mesh.geometry.clone(),count=mesh.count
  const attr=(k,n,v)=>geometry.setAttribute(k,new T.InstancedBufferAttribute(v,n))
  const id=new Float32Array(count*3),one=new Float32Array(count).fill(1)
  parent.updateWorldMatrix(true,false)
  for(let i=0;i<count;i++){
   const center=new T.Vector3().fromArray(mesh.instanceMatrix.array,i*16+12).applyMatrix4(parent.matrixWorld)
   // Scramble adjacent courses before the library's atlas and light hashes.
   const n=Math.sin(center.x*7.337+center.y*137.31+center.z*41.39)*197.51
   id.set([Math.sin(n),Math.cos(n*3.4),Math.sin(n*2.3)],i*3)
  }
  attr('instanceWindowId',3,id);attr('instanceLod',1,distant?new Float32Array(count):one);attr('instanceFade',1,one)
  const skin=new T.InstancedMesh(geometry,glass,count)
  skin.instanceMatrix=mesh.instanceMatrix
  skin.name=distant?'District · reflective panes':'Recessed reflective panes'
  if(loggia){
   panels.push({mesh,parent,original:mesh.instanceMatrix.array.slice()})
   const trim=new Float32Array(count).fill(1)
   attr('loggia',1,trim)
  }else attr('loggia',1,new Float32Array(count).fill(distant?2:0))
  parent.add(skin)
  register(mesh,skin,parent)
 }
 let last
 let block,level
 function update(root,floor){
  if(block!==root||floor!==level){
   block=root;level=floor;needsSelection=true
   for(const {mesh,parent,original} of panels){
    const m=mesh.instanceMatrix
    m.array.set(original)
    if(parent===root)for(let i=0;i<mesh.count;i++){
     const j=16*i
     if(Math.abs(Math.floor(original[j+13]/3.25)-floor)<=1)
      m.array[j+13]=-2000
    }
    m.needsUpdate=true
   }
  }
  const mode=weather.value
  if(last===mode)return
  last=mode
  const dark=mode===5,late=mode===1
  room.setEmissiveVariation({
   litRatio:dark?.54:late?.36:mode===3?.23:.085,
   brightMin:dark?.81:.42,brightRange:dark?1.21:.79,
   warm:new T.Color(1.24,.715,.32),cool:new T.Color(.63,.78,.93),coolChance:.14,
   dim:dark?new T.Color(.023,.032,.04):new T.Color(.152,.171,.184)
  })
 }
 return {room,attach,update,neighbourhood,rail,select,restore}
}
