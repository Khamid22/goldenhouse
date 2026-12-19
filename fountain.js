import * as T from 'three'
import {Water} from 'three/addons/objects/Water.js'
import {ParticleSystem,ConstantValue,BatchedRenderer,RenderMode} from 'three.quarks'

// Tileable height derivatives. Using integer frequencies prevents seams in
// the moving normal layers. Blue is the upwards axis in the Water shader.
function capillaries(){
 const size=128,data=new Uint8Array(size*size*4)
 for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++,i+=4){
  let a=0,b=0
  for(const [nx,ny,r] of [[3,6,1],[9,3,.71],[12,16,.22],[-13,4,.3],[-7,5,.54],[6,-21,.21]]){
   const slope=Math.cos(2*Math.PI*(x*nx+y*ny)/size)*r
   a+=nx*slope;b+=ny*slope
  }
  data[i]=128+1.4*a;data[i+1]=128+1.4*b;data[i+2]=252;data[i+3]=255
 }
 const map=new T.DataTexture(data,size,size)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
function dropTexture(mist){
 const n=32,rgba=new Uint8Array(n*n*4)
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){
  const u=(x-15.5)/16,v=(y-15.5)/16,r=u*u+v*v
  const k=mist?1:.69+.26*Math.exp(-9*r)
  rgba[i]=rgba[i+1]=rgba[i+2]=250*k
  rgba[i+3]=Math.max(0,(1-r)**(mist?3:1))*249
 }
 const map=new T.DataTexture(rgba,n,n)
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
export function fountain(scene,jetScene,jets,sprayDepth,sprayScreen,poolView,clock,weather,sunDir,mobile,reflection){
 const water=new Water(new T.CircleGeometry(2.856,80),{
  textureWidth:512,textureHeight:512,waterNormals:capillaries(),sunDirection:sunDir,
  waterColor:0x356266,sunColor:0xffebbc,distortionScale:.79,alpha:0
 })
 water.name='Fountain · r180 Water'
 water.rotation.x=-Math.PI*.5;water.position.set(0,.4875,1)
 water.receiveShadow=true
 scene.add(water)
 const uniforms=water.material.uniforms
 // The existing planar reflection already handles oblique clipping, sky
 // shifts, culling and cache invalidation. Share that camera and its target.
 uniforms.textureMatrix=poolView.matrix
 uniforms.mirrorSampler=poolView.texture
 uniforms.time=clock
 uniforms.size.value=40
 uniforms.inexpensive={value:false}
 uniforms.courtReflection=reflection
 water.material.fragmentShader='uniform bool inexpensive;uniform samplerCube courtReflection;\n'+water.material.fragmentShader
  .replace('vec4 noise = getNoise( worldPosition.xz * size );',`
    vec4 noise=getNoise(worldPosition.xz*size);
    if(inexpensive){
     vec3 v=normalize(worldPosition.xyz-eye);
     vec3 n=normalize(vec3(.083*noise.x,1.,.083*noise.y));
     vec2 p=worldPosition.xz-vec2(0.,1.)+.21*v.xz/max(.74,abs(v.y))+.049*noise.xy;
     vec2 tile=abs(fract(6.25*p)-.5);
     float seam=smoothstep(.429,.5,max(tile.x,tile.y));
     float hot=pow(max(.0,noise.x*.81+.49),4.);
     vec3 under=waterColor*(1.+noise.y*.26-.24*seam+.07*fract(dot(floor(p*6.25),vec2(.217,.819))));
     vec3 reflected=textureLod(courtReflection,reflect(v,n),1.47).rgb;
     float f=.16+.56*pow(1.-clamp(dot(-v,n),0.,1.),3.);
     float foam=1.-smoothstep(.11,.64,length(p));
     float wake=sin(length(p)*32.-time*11.+noise.x*1.8);
     vec3 wave=mix(under,min(reflected,vec3(.69)),f)+vec3(.064,.119,.121)*exp(-1.82*length(p))*wake;
     gl_FragColor=vec4(wave+sunColor*(.079*hot+.085*foam),.0);
     return;
    }`)
  .replace('float rf0 = 0.3;', 'float rf0 = .082;')
 water.onBeforeRender=(r,s,c)=>{uniforms.eye.value.copy(c.position)}
 const spray=new BatchedRenderer()
 spray.name='Quarks · jets and suspended mist'
 jetScene.add(spray)
 let seed=72,time=0
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const beads=dropTexture(false),haze=dropTexture(true)
 function system(kind,rate){
  const mist=kind==='mist',spout=kind==='spray'
  let ix=0
  const shape={
   type:'nozzleArray',update(){},
   initialize(p){
    const j=jets[ix%jets.length],angle=6.283*random(),k=random()
    const r=spout?.003+.19*k**4:mist?.31:.37+1.34*random()
    const vx=r*Math.sin(angle),vz=r*Math.cos(angle)
    const sz=spout?.021+.012*random():mist?.125+.348*k:.009+.021*random()
    p.startSize.setScalar(sz);p.size.setScalar(sz)
    p.dropAlpha=mist?.073:spout?.19+.276*random():.28+.37*random()
    if(spout){
     p.velocity.set(j.vx+vx,j.vy+(random()-.5)*.116,j.vz+vz)
     p.position.set(j.x,j.y,j.z)
     p.life=(p.velocity.y+Math.sqrt(p.velocity.y**2+19.62*(j.y-.4875)))/9.81
    }else{
     p.position.set(j.x+j.vx*j.life,.499,j.z+j.vz*j.life)
     p.velocity.set(vx,mist?.26+.51*random():.54+2.14*random(),vz)
     p.life=mist?.63+.73*k:2*p.velocity.y/9.81
    }
    p.initialY=p.velocity.y
    // Stagger launches within the simulation interval instead of emitting
    // one solid ring of sprites at the start of each rendered frame.
    const t=time-ix++/rate
    p.age=t;p.position.addScaledVector(p.velocity,t)
    if(!mist)p.position.y-=4.905*t*t
   }
  }
  const trajectory={
   type:'fountain',initialize(){},frameUpdate(){},reset(){},
   update(p,dt){
    const k=Math.max(0,(p.age+dt)/p.life)
    if(!mist)p.velocity.y=p.initialY-9.81*(p.age+.5*dt)
    const mode=weather.value
    const fade=mist?Math.sin(Math.PI*Math.min(1,k)):spout?1-k*.37:1-k*k
    const tint=mode===5?.37:mode===1?.93:mode===3?.64:1.06
    p.color.set(tint*(mode===1?1.32:.88),tint,tint*(mode===1?.71:1.1),Math.max(0,p.dropAlpha*fade))
   }
  }
  const ps=new ParticleSystem({duration:3,looping:true,worldSpace:true,
   emissionOverTime:new ConstantValue(rate),startSize:new ConstantValue(.037),
   shape,behaviors:[trajectory],renderOrder:mist?5:4,
   renderMode:mist?RenderMode.BillBoard:RenderMode.StretchedBillBoard,
   rendererEmitterSettings:{speedFactor:spout?(mobile?.98:.66):.21,lengthFactor:spout?1.61:.99},
   material:new T.MeshBasicMaterial({map:mist?haze:beads,transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide})
  })
  ps.emitter.name='Quarks · '+kind
  jetScene.add(ps.emitter);spray.addSystem(ps)
  return ps
 }
 const systems=[system('spray',mobile?2260:3980),system('droplets',mobile?950:1770),system('mist',mobile?70:130)]
 for(const batch of spray.batches){
  batch.frustumCulled=false
  const mat=batch.material
  mat.forceSinglePass=true
  mat.onBeforeCompile=p=>{
   Object.assign(p.uniforms,{sprayDepth,sprayScreen})
   p.fragmentShader='uniform sampler2D sprayDepth;uniform vec2 sprayScreen;\n'+
    p.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/,m=>m+'if(gl_FragCoord.z>texture2D(sprayDepth,gl_FragCoord.xy*sprayScreen).r+.000002)discard;')
  }
 }
 // Establish an operating fountain on first arrival.
 let last=0
 function advance(dt){
  // Quarks 0.16 carries the previous frame's emission credit forward.
  // Match that credit to the current step before assigning the exact
  // sub-frame birth time. This keeps each nozzle fed at uneven frame rates.
  for(const ps of systems)ps.emissionState.waitEmiting+=(dt-last)*ps.emissionOverTime.value
  spray.update(dt)
  time+=dt;last=dt
 }
 for(let i=0;i<28;i++)advance(.05)
 // Specialized upload for the three world-space Quarks systems above.
 // They have no sprite sheet or angular motion. The default zero UV and
 // rotation buffers stay resident. Preserve Quarks' normal resize path.
 for(const batch of spray.batches){
  const generic=batch.update
  batch.update=function(){
   let count=0
   const visible=this.getVisibleSystems()
   for(const ps of visible)count+=ps.particleNum
   if(count>this.maxParticles)return generic.call(this)
   this.geometry.instanceCount=count
   if(!count)return
   const offsets=this.offsetBuffer.array,sizes=this.sizeBuffer.array
   const colors=this.colorBuffer.array,velocities=this.velocityBuffer?.array
   let a=0,b=0
   for(const ps of visible){
    const {speedFactor,lengthFactor}=ps.rendererEmitterSettings
    for(let i=0;i<ps.particleNum;i++){
     const particle=ps.particles[i],p=particle.position,c=particle.color
     offsets[a]=p.x;offsets[a+1]=p.y;offsets[a+2]=p.z
     sizes[a]=sizes[a+1]=sizes[a+2]=particle.size.x
     colors[b]=c.x;colors[b+1]=c.y;colors[b+2]=c.z;colors[b+3]=c.w
     if(velocities){
      const v=particle.velocity
      velocities[b]=v.x*speedFactor;velocities[b+1]=v.y*speedFactor
      velocities[b+2]=v.z*speedFactor;velocities[b+3]=lengthFactor
     }
     a+=3;b+=4
    }
   }
   for(const attr of [this.offsetBuffer,this.sizeBuffer,this.colorBuffer,this.velocityBuffer]){
    if(!attr)continue
    attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true
   }
  }
 }
 function update(dt,eco,visible){
  uniforms.inexpensive.value=eco
  uniforms.sunColor.value.setHex(weather.value===5?0x55789a:weather.value===1?0xffb06e:0xffebbc)
  uniforms.waterColor.value.setHex(weather.value===5?0x183446:0x356266)
  spray.visible=visible
  if(!visible)return 0
  advance(Math.max(0,Math.min(.1,dt)))
  return systems.reduce((n,ps)=>n+ps.particleNum,0)
 }
 return {water,spray,systems,update}
}
