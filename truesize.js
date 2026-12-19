// True-size flats.
//
// The landing data, the colliders and every lighting bake describe each flat
// squeezed into its w × 8 m slot ("slot space"). A flat listed here is drawn
// at its real size instead: every vertex behind its entrance wall moves to
// where the plan puts it, the facade of that bay moves out with it, and the
// camera stays an ordinary camera. One map, shared by the shaders (toTrue in
// GLSL), the camera, culling and picking (toTrue/toSlot here).
//
// x scales about the entrance door, z about the inner face of the entrance
// wall, so the landing and the door itself are untouched.
export const WALL=1.402

export function trueSize(T,{blocks,layouts,H,flats}){
 const list=[...flats].sort().map(i=>{
  const q=layouts[i]
  return {i,x0:q.x,x1:q.x+q.w,s:q.s,e:q.x+q.entry,kx:1/q.units[0],kz:1/q.units[1]}
 })
 const active=list.length>0
 const Y0=H-.25,Y1=16*H-.02,DEPTH=11.5,HALF=19
 const reach=Math.max(0,...list.map(f=>(DEPTH-WALL)*(f.kz-1)),...list.map(f=>(f.x1-f.x0)*Math.abs(f.kx-1)))
 const frames=blocks.map(([a,b,r])=>({a,b,c:Math.cos(r),s:Math.sin(r)}))
 // Slot-space zone of flat f, and the same zone at true size.
 const inSlot=(f,x,z)=>x>f.x0&&x<f.x1&&z*f.s>WALL
 const inTrue=(f,x,z)=>z*f.s>WALL&&x>f.e+(f.x0-f.e)*f.kx&&x<f.e+(f.x1-f.e)*f.kx
 function mapLocal(x,z,inverse){
  for(const f of list){
   if(inverse?inTrue(f,x,z):inSlot(f,x,z)){
    const kx=inverse?1/f.kx:f.kx,kz=inverse?1/f.kz:f.kz
    return [f.e+(x-f.e)*kx,f.s*(WALL+(Math.abs(z)-WALL)*kz),f]
   }
  }
  return [x,z,null]
 }
 function map(x,y,z,inverse){
  if(!active||y<Y0||y>Y1)return [x,z,null]
  for(const {a,b,c,s} of frames){
   const dx=x-a,dz=z-b,u=dx*c-dz*s,w=dx*s+dz*c
   if(Math.abs(u)>HALF||Math.abs(w)>(inverse?DEPTH+reach:DEPTH))continue
   const [U,W,f]=mapLocal(u,w,inverse)
   return f?[a+U*c+W*s,b-U*s+W*c,f]:[x,z,null]
  }
  return [x,z,null]
 }
 const n=v=>{const t=Number(v).toFixed(5);return v<0?'('+t+')':t}
 const flatRows=(inverse)=>list.map(f=>{
  const lo=inverse?f.e+(f.x0-f.e)*f.kx:f.x0,hi=inverse?f.e+(f.x1-f.e)*f.kx:f.x1
  const kx=inverse?1/f.kx:f.kx,kz=inverse?1/f.kz:f.kz
  return `if(l.x>${n(lo)}&&l.x<${n(hi)}&&l.y*${n(f.s)}>${n(WALL)})return vec2(${n(f.e)}+(l.x-${n(f.e)})*${n(kx)},${n(f.s)}*(${n(WALL)}+(abs(l.y)-${n(WALL)})*${n(kz)}));`
 }).join('\n  ')
 // GLSL shared by every built-in material (through the common chunk) and by
 // the lighting pass. Positions are in world space unless marked local.
 const glsl=`
#ifndef TRUE_SIZE_MAP
#define TRUE_SIZE_MAP
vec2 trueLocal(vec2 l){
  ${flatRows(false)}
  return l;
}
vec2 slotLocal(vec2 l){
  ${flatRows(true)}
  return l;
}
vec2 slotAt(vec2 l,float y){return y<${n(Y0)}||y>${n(Y1)}?l:slotLocal(l);}
vec3 toTrue(vec3 p){
 if(p.y<${n(Y0)}||p.y>${n(Y1)})return p;
 ${frames.map(({a,b,c,s})=>`{vec2 d=p.xz-vec2(${n(a)},${n(b)});vec2 l=vec2(d.x*${n(c)}-d.y*${n(s)},d.x*${n(s)}+d.y*${n(c)});
  if(abs(l.x)<${n(HALF)}&&abs(l.y)<${n(DEPTH)}){vec2 m=trueLocal(l);return vec3(${n(a)}+m.x*${n(c)}+m.y*${n(s)},p.y,${n(b)}-m.x*${n(s)}+m.y*${n(c)});}}`).join('\n ')}
 return p;
}
#endif
`
 if(active){
  const C=T.ShaderChunk
  C.common=glsl+C.common
  C.project_vertex=C.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;',
   'mvPosition = modelMatrix * mvPosition;\nmvPosition.xyz = toTrue( mvPosition.xyz );\nmvPosition = viewMatrix * mvPosition;')
  C.worldpos_vertex=C.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;',
   'worldPosition = modelMatrix * worldPosition;\n\tworldPosition.xyz = toTrue( worldPosition.xyz );')
  // Bounds are in slot space. Grow any sphere that can reach a moved zone.
  const hit=T.Frustum.prototype.intersectsSphere,sphere=new T.Sphere()
  T.Frustum.prototype.intersectsSphere=function(s){
   const {x,y,z}=s.center,r=s.radius
   if(y+r<Y0||y-r>Y1)return hit.call(this,s)
   for(const {a,b,c,s:sn} of frames){
    const dx=x-a,dz=z-b,u=dx*c-dz*sn,w=dx*sn+dz*c
    if(Math.abs(u)>HALF+r||Math.abs(w)>DEPTH+r)continue
    const [X,Z]=map(x,Math.min(Math.max(y,Y0),Y1),z,false)
    sphere.center.set(X,y,Z);sphere.radius=r*Math.max(1,...list.map(f=>Math.max(f.kx,f.kz)))+reach
    return hit.call(this,sphere)
   }
   return hit.call(this,s)
  }
 }
 return {
  active,glsl,list,
  flat:i=>list.find(f=>f.i===i),
  // World space both ways. Returns [x,z].
  toTrue:(x,y,z)=>map(x,y,z,false),
  toSlot:(x,y,z)=>map(x,y,z,true),
 }
}
