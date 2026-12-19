import * as T from 'three'
import {CSM} from 'three/addons/csm/CSM.js'
import {Sky} from 'three/addons/objects/Sky.js'
import {GodraysPass} from 'three-good-godrays'

export function daylight(scene,camera,renderer,mobile,clock,weather,dome,direction){
 const sky=new Sky()
 sky.name='Courtyard · Rayleigh and Mie sky'
 sky.scale.setScalar(420)
 const u=sky.material.uniforms
 u.sunPosition.value=direction
 u.rayleigh.value=1.55;u.turbidity.value=4.1;u.mieCoefficient.value=.0032
 Object.assign(u,{skyMap:{value:dome},clock,weather})
 // The inherited cloud cover and weather remain continuous with the solar disk.
 sky.material.fragmentShader='uniform sampler2D skyMap;uniform float clock,weather;\n'+sky.material.fragmentShader.replace(
  'gl_FragColor = vec4( retColor, 1.0 );',`
   vec2 q=direction.xz/(1.+max(0.,direction.y));
   vec2 drift=vec2(.018,.007)*sin(.059*clock)*smoothstep(.06,.4,direction.y);
   vec3 cloud=texture2D(skyMap,vec2(.5)+vec2(.497,-.497)*(q+drift)).rgb;
   float clear=weather<.5?.57:weather<1.5?.24:abs(weather-4.)<.4?.32:0.;
   gl_FragColor = vec4(mix(cloud,retColor,clear),1.);`)
 scene.add(sky)
 const size=Math.min(renderer.capabilities.maxTextureSize,mobile?2048:4096)
 const csm=new CSM({camera,parent:scene,cascades:2,maxFar:73,mode:'custom',
  customSplitsCallback:(n,near,far,out)=>out.push(13.6/far,1),shadowMapSize:size,
  lightDirection:direction.clone().negate(),shadowBias:-.00004,lightMargin:94,lightFar:286})
 const [near,sun]=csm.lights
 near.name='Sun · moving near split';sun.name='Sun · district split'
 near.shadow.mapSize.setScalar(mobile?1024:2048)
 near.shadow.normalBias=mobile?.027:.012
 near.shadow.bias=-.000024
 sun.shadow.normalBias=mobile?.046:.025
 csm.fade=true
 const anchor=new T.Vector3(Infinity,Infinity,Infinity)
 const previous=new T.Vector3()
 let projection=''
 // Expand each orthographic shadow camera to include a turn in place,
 // including reflection and probe eyes. Changes under three metres share
 // the same snapped coverage. Keep both cascades in fixed world texels.
 function align(light,center,radius,depth){
  const cam=light.shadow.camera
  Object.assign(cam,{left:-radius,right:radius,top:radius,bottom:-radius})
  cam.updateProjectionMatrix()
  light.position.copy(center).addScaledVector(direction,depth)
  light.target.position.copy(center)
 }
 const district=new T.Vector3(0,19,0)
 // Changing the number of Three point lights recompiles every lit material,
 // including buildings and trees, on the first step into a furnished home.
 // Share the original nine non-shadow-casting fixtures as a packed array.
 // Their world transforms are evaluated in each eye, including mirror eyes.
 const fixtures=new Set(),circuit={value:new Float32Array(9*8)},litCount={value:0}
 const lights=T.ShaderChunk.lights_fragment_begin.replace('IncidentLight directLight;',`
  IncidentLight directLight;
  #ifdef RE_Direct
   for(int lampIndex=0;lampIndex<litCount;lampIndex++){
    vec4 emitter=circuit[lampIndex*2];
    vec3 delta=(viewMatrix*vec4(emitter.xyz,1.)).xyz-geometryPosition;
    float metres=length(delta);
    if(metres>=emitter.w)continue;
    vec4 radiance=circuit[lampIndex*2+1];
    directLight.direction=normalize(delta);
    directLight.color=radiance.rgb*getDistanceAttenuation(metres,emitter.w,radiance.w);
    directLight.visible=true;
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
   }
  #endif
 `)
 function syncFixtures(){
  const packed=circuit.value
  let i=0
  for(const lamp of fixtures){
   if(!lamp.visible||!lamp.parent.visible||!lamp.intensity)continue
   lamp.updateMatrixWorld()
   const m=lamp.matrixWorld.elements,c=lamp.color
   packed[i++]=m[12];packed[i++]=m[13];packed[i++]=m[14];packed[i++]=lamp.distance
   packed[i++]=c.r*lamp.intensity;packed[i++]=c.g*lamp.intensity;packed[i++]=c.b*lamp.intensity;packed[i++]=lamp.decay
  }
  litCount.value=i/8
 }
 function receiver(material){
  if(!material||csm.shaders.has(material)||!(material.isMeshStandardMaterial||material.isMeshLambertMaterial||material.isMeshPhongMaterial||material.isMeshToonMaterial))return
  const compile=material.onBeforeCompile
  const key=material.customProgramCacheKey()
  csm.setupMaterial(material)
  const shadows=material.onBeforeCompile
  material.customProgramCacheKey=()=>key+'|csm2'
  material.onBeforeCompile=function(shader,r){
   compile.call(this,shader,r)
   shadows.call(this,shader)
   if(shader.fragmentShader.includes('#include <lights_fragment_begin>')){
    Object.assign(shader.uniforms,{litCount,circuit})
    shader.fragmentShader='uniform int litCount;uniform vec4 circuit[18];\n'+
     shader.fragmentShader.replace('#include <lights_fragment_begin>',lights)
   }
  }
 }
 function update(){
  near.color.copy(sun.color);near.intensity=sun.intensity
  const projectionKey=camera.fov+'/'+camera.aspect
  if(!direction.equals(previous)||projectionKey!==projection||anchor.distanceToSquared(camera.position)>9){
   camera.updateMatrixWorld()
   if(projectionKey!==projection){projection=projectionKey;csm.updateFrustums()}
   csm.lightDirection.copy(direction).negate()
   previous.copy(direction)
   csm.update()
   // The near frustum can point in either direction as a visitor turns.
   anchor.copy(camera.position).round()
   const dy=Math.tan(camera.fov*Math.PI/360)
   const span=Math.ceil(14.4*Math.hypot(1,dy,dy*camera.aspect)+4)
   align(near,anchor,span,119)
   align(sun,district,76,130)
   renderer.shadowMap.needsUpdate=true
  }
  if(renderer.shadowMap.needsUpdate)scene.traverse(o=>{
   if(o.isPointLight&&!o.castShadow){
    // Reserve a distinct light layer to avoid accumulating these twice.
    o.layers.set(8)
    fixtures.add(o)
   }
   if(Array.isArray(o.material))o.material.forEach(receiver)
   else receiver(o.material)
  })
  syncFixtures()
 }
 // Render directly over N8AO's linear colour without a second tone map.
 // The near CSM covers the entire viewing volume around the observer.
 let pass,result,mode=''
 const shafts=(input,depth,inside)=>{
  if(![0,1,4].includes(weather.value))return input.texture
  const key=weather.value+'/'+inside
  if(mode!==key){
   mode=key
   const params={gammaCorrection:false,resolutionScale:mobile?.22:.31,
    density:.00054+.0041*inside,maxDensity:.018+.038*inside,distanceAttenuation:0,
    raymarchSteps:mobile?18:28,blur:false,upsampleQuality:0,
    color:new T.Color(weather.value===1?0xffb969:0xffe1b5)}
   if(!pass){
    pass=new GodraysPass(near,camera,params)
    pass.renderToScreen=false
    pass.setDepthTexture(depth)
    result=new T.WebGLRenderTarget(1,1,{type:input.texture.type,depthBuffer:false})
    result.texture.name='Courtyard · sun shafts'
   }else pass.setParams(params)
  }
  if(result.width!==input.width||result.height!==input.height){
   result.setSize(input.width,input.height);pass.setSize(input.width,input.height)
  }
  pass.render(renderer,input,result)
  return result.texture
 }
 // Each suspended mote samples the same shadow field as the ray march.
 // Depth testing rejects foreground surfaces, including closed shutters.
 const dustGeo=new T.BufferGeometry(),particles=new Float32Array(384*3)
 for(let i=0;i<particles.length;i++)particles[i]=(i*.7548776662466927+Math.sin(i*71)*29.124)%1
 dustGeo.setAttribute('position',new T.Float32BufferAttribute(particles,3))
 const dust=new T.Points(dustGeo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{clock,shade:{value:null},lightSpace:{value:near.shadow.matrix},eye:{value:camera.position}},
  vertexShader:`
   #include <packing>
   uniform float clock;uniform sampler2D shade;uniform mat4 lightSpace;uniform vec3 eye;
   varying float opacity;
   void main(){
    vec3 drift=vec3(.21*sin(clock*.36+position.z*81.),.053*clock,.26*cos(clock*.34+position.x*33.));
    vec3 span=vec3(9.,4.,9.);
    vec3 p=eye+(fract(position+(drift-eye)/span+.5)-.5)*span;
    vec3 u=(lightSpace*vec4(p,1.)).xyz;
    float lit=step(u.z+.000019,unpackRGBAToDepth(texture2D(shade,u.xy)));
    float d=distance(p,eye);
    vec4 v=viewMatrix*vec4(p,1.);
    opacity=.39*lit*smoothstep(.24,.8,d)*(1.-smoothstep(2.,4.4,d))*(1.-smoothstep(1.62,2.,abs(p.y-eye.y)));
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(3.7/max(.1,d),1.4,3.);
   }`,
  fragmentShader:`
   varying float opacity;
   void main(){gl_FragColor=vec4(1.,.85,.55,opacity*(1.-smoothstep(.03,.5,length(gl_PointCoord-.5))));}`
 }))
 dust.name='Suspended dust · CSM visibility'
 dust.frustumCulled=false;dust.visible=false
 scene.add(dust)
 function motes(enable){
  dust.visible=!!(enable&&near.shadow.map&&[0,1,4].includes(weather.value))
  if(dust.visible)dust.material.uniforms.shade.value=near.shadow.map.texture
 }
 return {sky,sun,near,csm,update,shafts,motes,syncFixtures,receiver}
}
