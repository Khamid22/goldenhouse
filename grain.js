import * as T from './vendor/three.module.min.js'

// Fine surface structure shared by room finishes and furniture. The colour
// maps resolve about one millimetre per texel, so a close view shows only
// their soft low frequencies. A small tiling height field restores fibres,
// pores, crystal and paint texture in both albedo and the shading normal.
// Mipmaps average it to a neutral value, so distant surfaces are unchanged.
const cache=new Map()
function field(kind){
 if(cache.has(kind))return cache.get(kind)
 const size=512,tile=document.createElement('canvas')
 tile.width=tile.height=size
 const c=tile.getContext('2d')
 let seed=kind==='fibre'?4127:kind==='crystal'?977:2311
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 c.fillStyle='#808080';c.fillRect(0,0,size,size)
 // Draw every mark on the wrapped tile as well.
 const wrapped=draw=>{for(const ox of [0,-size])for(const oy of [0,-size]){c.save();c.translate(ox,oy);draw();c.restore()}}
 if(kind==='fibre'){
  // Long fibres with open pores, running along +v.
  for(let i=0;i<1500;i++){
   const x=rand()*size,y=rand()*size,l=40+rand()*260,w=.6+rand()*1.7,dark=rand()<.56
   c.fillStyle=dark?'rgba(20,14,8,'+(.05+rand()*.17)+')':'rgba(255,248,236,'+(.04+rand()*.13)+')'
   wrapped(()=>c.fillRect(x,y,w,l))
  }
  for(let i=0;i<2600;i++){
   const x=rand()*size,y=rand()*size,l=3+rand()*22
   c.fillStyle='rgba(12,8,4,'+(.16+rand()*.34)+')'
   wrapped(()=>c.fillRect(x,y,.9+rand()*.5,l))
  }
 }else if(kind==='crystal'){
  // Polished stone: fine crystal, hairline veins and scattered pits.
  for(let i=0;i<9000;i++){
   const x=rand()*size,y=rand()*size,r=.6+rand()*1.9
   c.fillStyle=rand()<.5?'rgba(255,255,255,'+(.05+rand()*.16)+')':'rgba(30,26,22,'+(.05+rand()*.15)+')'
   wrapped(()=>c.fillRect(x,y,r,r*(.6+rand()*.8)))
  }
  c.lineWidth=.8
  for(let i=0;i<20;i++){
   let x=rand()*size,y=rand()*size,a=rand()*6.283
   c.strokeStyle=rand()<.5?'rgba(40,34,28,'+(.06+rand()*.1)+')':'rgba(255,255,255,'+(.08+rand()*.14)+')'
   const points=[[x,y]]
   for(let k=0;k<9;k++){a+=(rand()-.5)*1.1;x+=Math.cos(a)*(8+rand()*16);y+=Math.sin(a)*(8+rand()*16);points.push([x,y])}
   wrapped(()=>{c.beginPath();c.moveTo(...points[0]);for(const p of points)c.lineTo(...p);c.stroke()})
  }
 }else{
  // Rolled paint and leather: rounded bumps a few texels across.
  for(let i=0;i<5200;i++){
   const x=rand()*size,y=rand()*size,r=1.6+rand()*3.6,light=rand()<.5
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,light?'rgba(255,255,255,'+(.1+rand()*.2)+')':'rgba(0,0,0,'+(.1+rand()*.2)+')')
   g.addColorStop(1,light?'rgba(255,255,255,0)':'rgba(0,0,0,0)')
   c.fillStyle=g
   wrapped(()=>c.fillRect(x-r,y-r,2*r,2*r))
  }
 }
 // Centre the field so that it never shifts the average colour, and bring
 // every kind to the same contrast so the material amounts are comparable.
 const image=c.getImageData(0,0,size,size),d=image.data,n=d.length/4
 let sum=0,squares=0
 for(let i=0;i<d.length;i+=4){sum+=d[i+1];squares+=d[i+1]*d[i+1]}
 const mean=sum/n,gain=.17*255/Math.max(1,Math.sqrt(squares/n-mean*mean))
 for(let i=0;i<d.length;i+=4){const v=Math.max(0,Math.min(255,127.5+(d[i+1]-mean)*gain));d[i]=d[i+1]=d[i+2]=v}
 c.putImageData(image,0,0)
 const t=new T.CanvasTexture(tile)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.colorSpace=T.NoColorSpace
 t.name='Grain.'+kind
 cache.set(kind,t)
 return t
}

// kind: fibre | crystal | pebble. tiles: detail tiles per unit of the map's
// UV on each axis. tint: albedo contrast. depth: relief in metres. turn:
// the fibres follow +u instead of +v. Call from onBeforeCompile on a
// material that has a colour map. ?look=classic disables the layer.
const enabled=typeof document!=='undefined'&&new URLSearchParams(globalThis.location?.search||'').get('look')!=='classic'
export function grain(shader,{kind,tiles,tint,depth,turn=false}){
 // Program caches are shared across finishes, so the direction is a uniform.
 if(!enabled||!shader.fragmentShader.includes('#include <map_fragment>'))return
 shader.uniforms.grainMap={value:field(kind)}
 shader.uniforms.grainFx={value:new T.Vector4(tiles[0],tiles[1],tint,depth)}
 shader.uniforms.grainTurn={value:turn?1:0}
 shader.fragmentShader='uniform sampler2D grainMap;uniform vec4 grainFx;uniform float grainTurn;\n'+shader.fragmentShader
  .replace('#include <map_fragment>',`#include <map_fragment>
   #ifdef USE_MAP
    vec2 grainUv=mix(vMapUv,vMapUv.yx,grainTurn)*grainFx.xy;
    float grainHeight=texture2D(grainMap,grainUv).g;
    diffuseColor.rgb*=1.+grainFx.z*(grainHeight-.5);
   #endif`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   #ifdef USE_MAP
   {
    vec2 gx=dFdx(grainUv),gy=dFdy(grainUv);
    // No relief once a texel of the field is smaller than a pixel.
    float near=1.-smoothstep(.4,1.15,max(length(gx),length(gy))*512.);
    if(near>0.){
     vec2 dh=vec2(texture2D(grainMap,grainUv+gx).g,texture2D(grainMap,grainUv+gy).g)-grainHeight;
     vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
     vec3 r1=cross(sy,normal),r2=cross(normal,sx);
     float det=dot(sx,r1)*faceDirection;
     vec3 slope=sign(det)*(dh.x*r1+dh.y*r2)*(grainFx.w*near);
     normal=normalize(abs(det)*normal-slope);
    }
   }
   #endif`)
}
