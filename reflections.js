// Box projection adapted from pmndrs/drei 10.7.9, useBoxProjectedEnv.
// MIT Copyright (c) 2020 react-spring. Full licence in vendor/NOTICES.txt.
// Original shader credits: codercat and @0beqz.
import * as T from './vendor/three.module.min.js'

// An r180 PMREM with 128-pixel faces occupies 384 x 512. Reuse Three's layout,
// roughness to mip curve and inset gutters, addressing an independent tile
// only after face filtering coordinates have been computed. Keep the sky's
// diffuse lookup, light maps and every analytic light on the stock path.
const pmrem=T.ShaderChunk.cube_uv_reflection_fragment
 .replace('#ifdef ENVMAP_TYPE_CUBE_UV','').replace(/#endif\s*$/,'')
 .replaceAll('CUBEUV_MAX_MIP','7.0')
 .replaceAll('CUBEUV_TEXEL_WIDTH','(1./384.)')
 .replaceAll('CUBEUV_TEXEL_HEIGHT','(1./512.)')
 .replace('uv.y *= (1./512.);',`uv.y *= (1./512.);
    uv=(roomTile+clamp(uv,vec2(.5/384.,.5/512.),1.-vec2(.5/384.,.5/512.)))/vec2(5.,2.);`)
 .replace(/cubeUV_|bilinearCubeUV|getFace|getUV|roughnessToMip|textureCubeUV/g,'local_$&')
const field='varying vec3 roomPosition;\n'
const box=field+`
uniform sampler2D roomMap;
uniform int roomCount;
uniform vec4 brightPoints[4];
uniform int lightRoom;
uniform float roomBlend[10];
uniform vec3 roomMid[10];
uniform vec4 roomHalf[10],roomEye[10];
vec2 roomTile;
${pmrem}
vec3 parallaxCorrectNormal(vec3 ray,int i){
 vec3 h=roomHalf[i].xyz;
 vec3 p=clamp(roomPosition-roomMid[i],.001-h,h-.001);
 vec3 travel=(h-sign(ray)*p)/max(abs(ray),vec3(.000001));
 float hit=min(min(travel.x,travel.y),travel.z);
 return normalize(p+hit*ray+roomMid[i]-roomEye[i].xyz);
}
vec4 roomSample(vec3 c){return vec4(c/(1.+.14*c),1.);}
vec4 roomLight(vec3 ray,float rough){
 for(int i=0;i<10;i++){
  if(i>=roomCount)break;
  if(all(lessThanEqual(abs(roomPosition-roomMid[i]),roomHalf[i].xyz))){
   vec3 sampleRay=parallaxCorrectNormal(ray,i);
   roomTile=vec2(roomHalf[i].w,roomEye[i].w);
   vec3 c=local_textureCubeUV(roomMap,sampleRay,rough).rgb;
   return roomSample(c)*vec4(vec3(1.),smoothstep(0.,1.,roomBlend[i]));
  }
 }
 return vec4(0.);
}
`

// Reuse the same storage for an apartment, with at most ten named rooms.
// Blocks are quarter-turns. Transform the actual room corners into world
// space, so neither mirrored plans nor a rotated wing rotate the world cube.
export function rooms({renderer,scene,sky,camera,roots,mats,clip,restore,place=v=>v}){
 // Upload contiguous vectors. Three can skip flattening ten Vector objects
 // for each array on every reflective draw, including the planar passes.
 const vectors=n=>({value:new Float32Array(10*n)})
 const roomMap={value:null},roomCount={value:0}
 const roomMid=vectors(3),roomHalf=vectors(4),roomEye=vectors(4)
 const sashEdge={value:0}
 const roomBlend=vectors(1)
 const brightPoints={value:new Float32Array(16)},lightRoom={value:-1}
 const params={brightPoints,lightRoom,roomMap,roomCount,roomMid,roomHalf,roomEye,sashEdge,roomBlend}
 function coat(m,kind){
  // The panel's corner normals include the rounded bezel. Use its
  // geometric plane for the anti-glare coating and direct highlights.
  if(kind==='tv'){m.flatShading=true;m.roughness=.36}
  const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-local-'+kind
  m.onBeforeCompile=function(s,r){
   compile.call(this,s,r)
   Object.assign(s.uniforms,params)
   s.vertexShader=field+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    roomPosition=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz+cameraPosition;`)
   if(m.isMeshBasicMaterial){
    const tv=kind==='screenIdle',fixed=kind==='fixed'
    s.fragmentShader=s.fragmentShader.replace('void main()',box+'\nuniform float sashEdge;\nvoid main()')
     .replace('#include <opaque_fragment>',`
      vec3 eye=normalize(roomPosition-cameraPosition);
      vec3 plane=cross(dFdx(roomPosition),dFdy(roomPosition));
      vec3 n=plane*inversesqrt(max(1.e-20,dot(plane,plane)));
      vec4 c=roomLight(reflect(eye,n),${tv?'.11':'.14'});
      ${fixed?'if(c.a==0.||roomPosition.x>sashEdge)discard;':''}
      if(c.a>0.){
       float f=pow(1.-min(1.,abs(dot(eye,n))),5.);
       ${tv?'outgoingLight=mix(outgoingLight,.69*outgoingLight+c.rgb*(.067+.24*f),c.a);':kind==='baScreen'?`
       float edge=1.-clamp(abs(dot(eye,n)),0.,1.);
       float F=.058+.47*edge*edge*edge*edge;
       outgoingLight=mix(outgoingLight,.87*min(vec3(2.),c.rgb)+vec3(.054,.077,.087),c.a);
       diffuseColor.a=min(1.,diffuseColor.a+c.a*F);`:`
       float a=.072+.47*f;
       float tint=diffuseColor.a*.092;
       vec4 base=${fixed?'vec4(0.)':'vec4(outgoingLight*diffuseColor.a,diffuseColor.a)'};
       vec4 pane=mix(base,vec4(c.rgb*a+outgoingLight*tint*(1.-a),a+tint*(1.-a)),c.a);
       diffuseColor.a=pane.a;
       outgoingLight=pane.rgb/max(.0001,pane.a);`}
      }
      #include <opaque_fragment>`)
   }else{
    const tv=kind==='tv',floor=kind==='parquet',metal=['brass','chrome','metal'].includes(kind)
    const trim=m===mats.brass||m===mats.chrome
    const timber=['wood','ghWalnut','oak'].includes(kind)
    const gloss=timber?'.91':tv?'.21':floor?'.91':trim?'.34':metal?'.51':'.61'
    const gain=kind==='vitrine'?'1.9':kind==='crystal'?'2.4':kind==='screenIdle'?'1.58':kind==='spaLens'?'1.43':timber?'.64':tv?'1.17':floor?'.64':trim?'1.26':metal?'.76':kind==='porcelain'?'1.4':'1.19'
    const spec=T.ShaderChunk.envmap_physical_pars_fragment.replace(
     'vec3 reflectVec = reflect( - viewDir, normal );',`$&
      float r=max(${floor?'.33':'.075'},${gloss}*roughness);
      vec3 ray=normalize(mix(reflectVec,normal,r*r));
      vec4 c=roomLight(inverseTransformDirection(ray,viewMatrix),r);
      if(c.a==1.)return ${gain}*c.rgb;`)
     .replace('return envMapColor.rgb * envMapIntensity;',`return mix(envMapColor.rgb*envMapIntensity,${gain}*c.rgb,c.a);`)
    s.fragmentShader=s.fragmentShader.replace('#include <envmap_physical_pars_fragment>',box+'\n'+spec)
    // Recessed lamp glints above glossy surfaces in the occupied room.
    // The room atlas is the sole sampled environment, with no cube overlay.
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     if(lightRoom>=0&&lightRoom<roomCount&&roughnessFactor<.45){
      vec3 point=roomPosition;
      vec3 margin=roomHalf[lightRoom].xyz-abs(point-roomMid[lightRoom]);
      float inside=smoothstep(-.001,.025,min(margin.x,min(margin.y,margin.z)));
      vec3 V=normalize(vViewPosition);
      vec3 R=transpose(mat3(viewMatrix))*reflect(-V,normal);
      float blur=clamp(roughnessFactor,.15,1.);
      if(R.y>.08&&inside>.001&&point.y>roomMid[lightRoom].y-roomHalf[lightRoom].y+.35){
       float glancing=pow(1.-clamp(dot(V,normal),0.,1.),4.);
       vec3 f0=mix(vec3(.046),diffuseColor.rgb,metalnessFactor);
       vec3 response=mix(f0,vec3(.59),glancing*(1.-blur*.7));
       response*=smoothstep(0.,1.,roomBlend[lightRoom])*inside*${gain}*(1.-.66*blur);
     float spec=0.;
     for(int j=0;j<4;j++){
      vec4 source=brightPoints[j];
      if(source.w<.5)break;
      vec3 L=source.xyz-point;
      float d2=max(.08,dot(L,L));
      float center=max(0.,dot(R,L*inversesqrt(d2)));
      float width=.0025/d2+.43*blur*blur*blur*blur;
      float k=width/(width+1.-center);
      spec+=k*k/(.54+d2);
     }
     outgoingLight+=response*vec3(3.8,3.03,2.06)*spec*(1.-smoothstep(.22,.45,blur));
    }
     }
     #include <opaque_fragment>`)
    if(tv)s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     reflectedLight.directSpecular*=.31;`)
   }
  }
 }
 for(const id of ['parquet','stone','marble','tile','baRib','spaLens','spaEnamel','porcelain','chrome','brass','baScreen','screenIdle','monitorPanel','wood','oak','ghWalnut']){
  if(mats[id]?.isMeshBasicMaterial||mats[id]?.isMeshStandardMaterial)coat(mats[id],id)
 }
 // Existing facade planes are opaque on their street side. Draw only
 // their reverse faces again, after opaque depth, before transmissive
 // objects. Leave the operable leaf to the actual pivoting glass.
 const pane=new T.MeshBasicMaterial({side:T.BackSide,transparent:true,opacity:.083,depthWrite:false,
  blending:T.CustomBlending,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
 coat(pane,'fixed')
 let activeRoot
 for(const root of roots)for(const mesh of root.children){
  if(mesh.material!==mats.glass&&mesh.material!==mats.glass2)continue
  mesh.renderOrder=10
  mesh.onAfterRender=function(r,s,cam){
   if(activeRoot===root&&roomCount.value)r.renderBufferDirect(cam,s,this.geometry,pane,this,null)
  }
 }
 let owner='',atlas,cube,generator,filtered,tiles=[],pending='',done='',settled=0
 let previousDoor,stableDoor,previousFrame
 const spot=new T.Vector3()
 function release(){
  roomCount.value=0;roomMap.value=null
  if(!owner)return
  tiles=[];owner=pending=done=''
  if(atlas){
   atlas.dispose();cube.renderTarget.dispose();filtered?.dispose();generator.dispose()
   atlas=cube=filtered=generator=null
  }
 }
 function capture(tile){
  if(!atlas){
   const type=T.HalfFloatType
   atlas=new T.WebGLRenderTarget(1920,1024,{type,depthBuffer:false})
   renderer.initRenderTarget(atlas)
   roomMap.value=atlas.texture
   cube=new T.CubeCamera(.035,340,new T.WebGLCubeRenderTarget(128,{type}))
   generator=new T.PMREMGenerator(renderer)
  }
  const {i,eye}=tile
  cube.position.copy(eye)
  sky.position.copy(eye);sky.updateMatrixWorld()
  const before=scene.onBeforeRender,after=scene.onAfterRender
  const size=roomCount.value
  // No reads from any room tile in the six source views. First bounce only.
  roomCount.value=0
  scene.onBeforeRender=function(r,s,c,...args){before.call(this,r,s,c,...args);clip(c,eye)}
  scene.onAfterRender=function(...args){restore();after.apply(this,args)}
  try{
   cube.update(renderer,scene)
   filtered=generator.fromCubemap(cube.renderTarget.texture,filtered)
   renderer.copyTextureToTexture(filtered.texture,atlas.texture,null,new T.Vector2(i%5*384,Math.floor(i/5)*512))
  }finally{
   restore();scene.onBeforeRender=before;scene.onAfterRender=after
   roomCount.value=size
   sky.position.copy(camera.position);sky.updateMatrixWorld()
  }
  tile.mid.toArray(roomMid.value,i*3)
  tile.half.toArray(roomHalf.value,i*4)
  eye.toArray(roomEye.value,i*4)
  roomHalf.value[i*4+3]=i%5
  roomEye.value[i*4+3]=Math.floor(i/5)
  roomCount.value=tiles.length
 }
 // Admit one ready room per frame. A moving hinge, door or cloth changes
 // the signature continuously. Wait for rest, retaining the last valid view.
 function update(loc,layout,transform,version,loaded,light,casement,door,revision,frame,suite){
  // Count presented steps, so a slow capture cannot skip the fade.
  if(previousFrame!==frame){
   previousFrame=frame
   for(let i=0;i<roomCount.value;i++)roomBlend.value[i]=Math.min(1,roomBlend.value[i]+1/24)
  }
  activeRoot=roots[loc.b]
  // Only the live pilot casement covers part of a fixed pane. Its hinge
  // is the mullion. Transform the real pivot from the west wall in metres.
  sashEdge.value=casement?transform.elements[12]+layout.x+casement:1e4
  const key=[loc.b,loc.floor,loc.apt].join('/')
  if(key!==owner){
   roomCount.value=0;tiles=[];owner=key;pending=done=''
   stableDoor=door
  }
  const current=loc.roomKey||'h'
  // Real point lights already cover the first home. On repeated plans
  // recover the recessed sources which would be lost in the PMREM.
  const room=layout.rooms.find(r=>r.id===current)
  lightRoom.value=suite?-1:tiles.findIndex(t=>t.id===current)
  if(lightRoom.value>=0){
   const target=brightPoints.value
   target.fill(0)
   for(let j=0;j<4;j++){
    const lamp=room?.lights?.[j]
    if(!lamp)break
    const u=layout.x+lamp[0],v=layout.s*lamp[1],m=transform.elements
    place(spot.set(m[0]*u+m[8]*v+m[12],m[13]+2.976,m[2]*u+m[10]*v+m[14])).toArray(target,j*4)
    target[j*4+3]=1
   }
  }
  if(previousDoor===door)stableDoor=door
  previousDoor=door
  const stamp=[version,current,stableDoor,revision].join('/')
  if(stamp===done)return
  if(stamp!==pending){settled=0;pending=stamp;return}
  if(!version||settled++<1)return
  // Loading a neighbour through a doorway changes that sight line.
  // Retain distant rooms behind partitions when other rooms arrive.
  function signature(id){
   let state=version+'/'+Number(loaded(id))
   for(const [a,b] of layout.gates){
    if(a===id||b===id)state+=Number(loaded(a===id?b:a))
   }
   return state+(id==='h'?'/'+stableDoor:'')
  }
  let wanted=layout.rooms.find(r=>r.id===current)
  const stale=r=>!tiles.some(t=>t.id===r.id&&t.version===signature(r.id))
  if(!wanted||!stale(wanted))wanted=layout.rooms.find(r=>loaded(r.id)&&stale(r))
  if(!wanted){done=stamp;return}
  const {id,bounds:[x,z,X,Z]}=wanted
  let tile=tiles.find(t=>t.id===id)
  if(!tile){
   const point=(u,y,v)=>place(new T.Vector3(layout.x+u,y,layout.s*v).applyMatrix4(transform))
   const bounds=new T.Box3().setFromPoints([point(x,.014,z),point(X,3.025,'ov'.includes(id)?10.32:Z>9?9.54:Z)])
   const mid=bounds.getCenter(new T.Vector3()),half=bounds.getSize(new T.Vector3()).multiplyScalar(.5)
   // Leave clearance for the shower screens and the hanging clothes.
   const shift=({'1-a':.22,'4-a':.18,'5-a':-.17,'2-d':-.12})[loc.apt+'-'+id]||0
   const eye=point((x+X)/2+shift,1.52,(z+Z)/2)
   tiles.push(tile={id,mid,half,eye,i:tiles.length})
   roomBlend.value[tile.i]=0
  }
  if(current!==id)light(id)
  try{capture(tile);tile.version=signature(id)}
  finally{if(current!==id)light(current)}
 }
 return {coat,update,release}
}
