// True-size flats.
//
// The landing data, the colliders and every lighting bake describe each flat
// squeezed into its w × 8 m slot ("slot space"). The buildings keep that
// outline. While the visitor is in a flat or at its door, that one flat is
// drawn at its real size instead: every vertex behind its entrance wall moves
// to where the plan puts it, its facade bay moves out with it, and the camera
// is an ordinary camera. One map, shared by the shaders (toTrue in GLSL) and
// by the camera, culling and picking (toTrue/toSlot here).
//
// x scales about the entrance door, z from the inner face of the entrance
// wall, so the landing and the door itself never move.
export const WALL=1.402

export function trueSize(T,{blocks,layouts,flats,trees=true}){
 const list=[...flats].sort().map(i=>{
  const q=layouts[i]
  return {i,x0:q.x,x1:q.x+q.w,s:q.s,e:q.x+q.entry,kx:1/q.units[0],kz:1/q.units[1]}
 })
 const active=list.length>0
 const DEPTH=11.5,REACH=10.75,EDGE=.02,NEAR=.15,MARGIN=.02,SLACK=.05,HALF=19,LOW=.1,HIGH=3.27
 // The building's own floor stays under the rooms; its ceiling is replaced.
 const FLOOR=.005,LID=3.065
 // The landing's lounge lies between the flats on the +z side, and a flat that
 // is wider than its slot would stand in it. While the visitor is on the
 // landing (gate w = -1) the lounge keeps its own walls, lamps and mouldings:
 // nothing whose origin is there moves or is cut away, and the part of a
 // flat that would be drawn inside it is left out. From the landing those
 // rooms are behind closed doors anyway.
 const LOUNGE=3.08
 const reach=Math.max(0,...list.map(f=>(DEPTH-WALL)*(f.kz-1)),...list.map(f=>(f.x1-f.x0)*Math.abs(f.kx-1)))
 const frames=blocks.map(([a,b,r])=>({a,b,c:Math.cos(r),s:Math.sin(r)}))
 // x: bit mask of the flats drawn at true size, y: their floor level,
 // z: their building, w: a hidden building + 1, or -1 on the landing. A plain object, because three.js keeps those by
 // reference when it clones a material's uniforms, so every program sees it.
 const gate={x:0,y:0,z:0,w:0},uniform={value:gate}
 const on=f=>(gate.x>>f.i&1)===1
 const lounge=(u,w)=>gate.w<0&&w>0&&Math.abs(u)<LOUNGE
 const left=f=>f.e+(f.x0-f.e)*f.kx,right=f=>f.e+(f.x1-f.e)*f.kx
 const forward=(f,x,z)=>[f.e+(x-f.e)*f.kx,f.s*(WALL+(Math.abs(z)-WALL)*f.kz)]
 const back=(f,x,z)=>[f.e+(x-f.e)/f.kx,f.s*(WALL+(Math.abs(z)-WALL)/f.kz)]
 function map(x,y,z,inverse){
  if(!gate.x||y<gate.y-LOW||y>gate.y+HIGH)return [x,z,null]
  const {a,b,c,s}=frames[gate.z]
  const dx=x-a,dz=z-b,u=dx*c-dz*s,w=dx*s+dz*c
  if(Math.abs(u)>(inverse?HALF+reach:HALF)||Math.abs(w)>(inverse?DEPTH+reach:DEPTH))return [x,z,null]
  if(lounge(u,w))return [x,z,null]
  for(const f of list){
   if(!on(f)||w*f.s<=WALL||(inverse?u<=left(f)-SLACK||u>=right(f)+SLACK:u<=f.x0-MARGIN||u>=f.x1+MARGIN))continue
   const [U,W]=inverse?back(f,u,w):forward(f,u,w)
   return [a+U*c+W*s,b-U*s+W*c,f]
  }
  return [x,z,null]
 }
 const n=v=>{const t=Number(v).toFixed(5);return v<0?'('+t+')':t}
 // Slot-space strips [flat,from,to] of the flats beside the lounge that the
 // map would draw inside it.
 const covered=list.filter(f=>f.s>0&&f.kx>1).flatMap(f=>
  f.x0>=0&&left(f)<LOUNGE?[[f,f.x0-1,f.e+(LOUNGE-f.e)/f.kx]]:
  f.x1<=0&&right(f)>-LOUNGE?[[f,f.e-(LOUNGE+f.e)/f.kx,f.x1+1]]:[])
 const local='vec2(d.x*f.z-d.y*f.w,d.x*f.w+d.y*f.z)'
 // GLSL for every built-in material (through the common chunk), the facade
 // glass and the lighting pass. Positions are in world space unless local.
 const glsl=`
#ifndef TRUE_SIZE_MAP
#define TRUE_SIZE_MAP
uniform vec4 trueGate;
// On the landing: a position in its lounge, which stays as built.
bool trueLounge(vec2 l){return trueGate.w<-.5&&l.y>0.&&abs(l.x)<${n(LOUNGE)};}
// The gated flat that owns a slot position in building coordinates, or -1.
int trueOwner(vec2 l,int mask){
 if(trueLounge(l))return -1;
 ${list.map(f=>`if((mask>>${f.i}&1)==1&&l.x>${n(f.x0-MARGIN)}&&l.x<${n(f.x1+MARGIN)}&&l.y*${n(f.s)}>${n(WALL)})return ${f.i};`).join('\n ')}
 return -1;
}
// That flat's map, also for points just outside its slot.
vec2 trueApply(int i,vec2 l,out vec2 k){
 k=vec2(1.);
 ${list.map(f=>`if(i==${f.i}){k=vec2(${n(f.kx)},${n(f.kz)});return vec2(${n(f.e)}+(l.x-${n(f.e)})*k.x,${n(f.s)}*(${n(WALL)}+(abs(l.y)-${n(WALL)})*k.y));}`).join('\n ')}
 return l;
}
vec3 slotLocal(vec2 l,int mask,out vec2 k){
 k=vec2(1.);
 if(trueLounge(l))return vec3(l,0.);
 ${list.map(f=>`if((mask>>${f.i}&1)==1&&l.x>${n(left(f)-SLACK)}&&l.x<${n(right(f)+SLACK)}&&l.y*${n(f.s)}>${n(WALL)}){k=vec2(${n(1/f.kx)},${n(1/f.kz)});return vec3(${n(f.e)}+(l.x-${n(f.e)})*k.x,${n(f.s)}*(${n(WALL)}+(abs(l.y)-${n(WALL)})*k.y),1.);}`).join('\n ')}
 return vec3(l,0.);
}
// Building frame of a block: xy origin, zw cos and sin.
vec4 trueFrame(int b){
 ${frames.map(({a,b,c,s},i)=>`if(b==${i})return vec4(${n(a)},${n(b)},${n(c)},${n(s)});`).join('\n ')}
 return vec4(0.,0.,1.,0.);
}
vec4 trueFrame(){return trueFrame(int(trueGate.z+.5));}
bool trueLevel(float y){return trueGate.x>.5&&y>trueGate.y-${n(LOW)}&&y<trueGate.y+${n(HIGH)};}
// Lighting pass: a drawn position in building coordinates, back to slot space.
vec2 slotAt(vec2 l,float y){
 vec2 k;
 if(!trueLevel(y))return l;
 return slotLocal(l,int(trueGate.x+.5),k).xy;
}
// A world position as it is drawn, for the piece whose origin is given: a
// piece that stands in a true-size flat moves as a whole, so nothing bends
// where it reaches past the flat's edge or floor. Other pieces move only
// the vertices that lie in the flat. zone: 1 when the vertex belongs to it.
vec3 toTrue(vec3 origin,vec3 p,out vec2 scale,out float zone){
 scale=vec2(1.);zone=0.;
 if(trueGate.x<.5)return p;
 vec4 f=trueFrame();
 int mask=int(trueGate.x+.5),i=-1;
 vec2 d=origin.xz-f.xy,l=${local},k;
 // A piece that stands in the landing's lounge stays whole, also where it
 // reaches into a flat.
 bool held=trueLounge(l);
 if(trueLevel(origin.y)&&abs(l.x)<=${n(HALF)}&&abs(l.y)<=${n(DEPTH)})i=trueOwner(l,mask);
 d=p.xz-f.xy;l=${local};
 if(i<0&&!held&&trueLevel(p.y)&&abs(l.x)<=${n(HALF)}&&abs(l.y)<=${n(DEPTH)})i=trueOwner(l,mask);
 if(i<0)return p;
 vec2 m=trueApply(i,l,k);
 scale=abs(f.w)>.5?k.yx:k;zone=1.;
 return vec3(f.x+m.x*f.z+m.y*f.w,p.y,f.y-m.x*f.w+m.y*f.z);
}
vec3 toTrue(vec3 p,out vec2 scale,out float zone){return toTrue(p,p,scale,zone);}
vec3 toTrue(vec3 p,out vec2 scale){float zone;return toTrue(p,p,scale,zone);}
vec3 toTrue(vec3 p){vec2 k;return toTrue(p,k);}
// True when a drawn position lies inside the rooms of a true-size flat.
bool trueInside(vec3 p){
 if(trueGate.x<.5||p.y<trueGate.y+${n(FLOOR)}||p.y>trueGate.y+${n(LID)})return false;
 vec4 f=trueFrame();
 vec2 d=p.xz-f.xy,l=${local};
 int mask=int(trueGate.x+.5);
 if(trueLounge(l))return false;
 ${list.map(f=>`if((mask>>${f.i}&1)==1&&l.x>${n(left(f)+EDGE)}&&l.x<${n(right(f)-EDGE)}&&l.y*${n(f.s)}>${n(WALL+NEAR)}&&abs(l.y)<${n(WALL+(REACH-WALL)*f.kz)})return true;`).join('\n ')}
 return false;
}
// On the landing: true for the part of a true-size flat, given in slot
// space, that would be drawn inside the lounge.
bool trueCovered(vec3 p){
 if(trueGate.w>-.5||!trueLevel(p.y))return false;
 vec4 f=trueFrame();
 vec2 d=p.xz-f.xy,l=${local};
 int mask=int(trueGate.x+.5);
 ${covered.map(([f,a,b])=>`if((mask>>${f.i}&1)==1&&l.y>${n(WALL)}&&l.x>${n(a)}&&l.x<${n(b)})return true;`).join('\n ')}
 return false;
}
// True inside the building (w of the gate, from 1) that a deep flat runs into.
bool trueHidden(vec3 p){
 if(trueGate.w<.5||p.y<.05)return false;
 vec4 f=trueFrame(int(trueGate.w-.5));
 vec2 d=p.xz-f.xy,l=${local};
 return abs(l.x)<19.2&&abs(l.y)<10.9;
}
#endif
`
 if(active){
  const C=T.ShaderChunk
  // xyz: where the vertex would be drawn without the map, w: 1 when it
  // belongs to a true-size flat (or to a shader that never moves vertices).
  const varying='\n#ifndef TRUE_SIZE_VARYING\n#define TRUE_SIZE_VARYING\nvarying vec4 vTrue;\nvec3 trueWorld;\n#endif\n'
  C.common=glsl+varying+C.common
  // A true-size flat is wider and deeper than its slot, so the building's
  // own shell, the core and the neighbours would stand inside its rooms.
  // Whatever is not part of the flat is not drawn there.
  C.clipping_planes_pars_fragment=glsl+varying+C.clipping_planes_pars_fragment
  // A building in the way of a deep flat is left out of the picture but
  // still drawn into the sun's shadow map, so the daylight stays as it was.
  C.clipping_planes_fragment=`if ( vTrue.w < 0.001 && trueGate.x > 0.5 ) {
	if ( trueInside( vTrue.xyz ) ) discard;
	#ifndef DEPTH_PACKING
	if ( trueHidden( vTrue.xyz ) ) discard;
	#endif
} else if ( trueGate.w < -0.5 && trueCovered( vTrue.xyz ) ) discard;
`+C.clipping_planes_fragment
  // Courtyard trees (indirect instancing) are never part of a flat. Their
  // leaves replace the projection chunk for the wind, so the drawn position
  // is taken back from view space; where a true-size room reaches their
  // crown, the crown is not drawn inside it.
  C.clipping_planes_vertex=`#ifndef TRUE_SIZE_WRITTEN
	#if defined( USE_INSTANCING_INDIRECT ) && ${trees?1:0}
	vTrue = vec4( ( mvPosition.xyz - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix ), 0.0 );
	#else
	vTrue = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
#endif
`+C.clipping_planes_vertex
  // Squeezed furniture keeps its slot-space normals; restore them with the
  // inverse scale so curved pieces shade as the shapes that are drawn.
  C.project_vertex=C.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;',
   `mvPosition = modelMatrix * mvPosition;
#define TRUE_SIZE_WRITTEN
vec2 trueScale;
vTrue.xyz = mvPosition.xyz;
#if defined( USE_INSTANCING_INDIRECT ) && ${trees?1:0}
trueScale = vec2( 1.0 );
vTrue.w = 0.0;
#elif defined( USE_INSTANCING )
mvPosition.xyz = toTrue( ( modelMatrix * instanceMatrix[ 3 ] ).xyz, mvPosition.xyz, trueScale, vTrue.w );
#else
mvPosition.xyz = toTrue( mvPosition.xyz, trueScale, vTrue.w );
#endif
trueWorld = mvPosition.xyz;
mvPosition = viewMatrix * mvPosition;
#if ! defined( FLAT_SHADED ) && ( defined( STANDARD ) || defined( PHONG ) || defined( LAMBERT ) || defined( TOON ) || defined( MATCAP ) )
if ( trueScale != vec2( 1.0 ) ) {
	vec3 trueNormal = ( vec4( vNormal, 0.0 ) * viewMatrix ).xyz;
	trueNormal.xz /= trueScale;
	vNormal = normalize( ( viewMatrix * vec4( trueNormal, 0.0 ) ).xyz );
}
#endif`)
  C.worldpos_vertex=C.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;',
   `worldPosition = modelMatrix * worldPosition;
	#ifdef TRUE_SIZE_WRITTEN
	worldPosition.xyz = trueWorld;
	#else
	worldPosition.xyz = toTrue( worldPosition.xyz );
	#endif`)
  for(const shader of Object.values(T.ShaderLib))shader.uniforms.trueGate=uniform
  // Bounds are in slot space. Grow any sphere that can reach a moved zone.
  const hit=T.Frustum.prototype.intersectsSphere,sphere=new T.Sphere()
  T.Frustum.prototype.intersectsSphere=function(s){
   const {x,y,z}=s.center,r=s.radius
   if(!gate.x||y+r<gate.y-LOW||y-r>gate.y+HIGH)return hit.call(this,s)
   const {a,b,c,s:sn}=frames[gate.z]
   const dx=x-a,dz=z-b,u=dx*c-dz*sn,w=dx*sn+dz*c
   if(Math.abs(u)>HALF+r||Math.abs(w)>DEPTH+r)return hit.call(this,s)
   const [X,Z,f]=map(x,Math.min(Math.max(y,gate.y),gate.y+HIGH-.01),z,false)
   sphere.center.set(X,y,Z);sphere.radius=r*(f?Math.max(1,f.kx,f.kz):1)+reach
   return hit.call(this,sphere)
  }
 }
 if(active){
  // Meshes keep slot-space geometry for the CPU. Aim rays there: the eye and
  // direction as they are in slot space, so a click lands on what is drawn.
  const aim=T.Raycaster.prototype.setFromCamera
  T.Raycaster.prototype.setFromCamera=function(coords,camera){
   aim.call(this,coords,camera)
   const {origin,direction}=this.ray,[x,z,f]=map(origin.x,origin.y,origin.z,true)
   if(!f)return
   const turned=Math.abs(frames[gate.z].s)>.5
   origin.x=x;origin.z=z
   direction.x/=turned?f.kz:f.kx;direction.z/=turned?f.kx:f.kz
   direction.normalize()
  }
 }
 // Other buildings that a flat's true depth would run into, by block.
 const clash=frames.map((frame,b)=>list.map(f=>{
  const corners=[[left(f),WALL],[right(f),WALL],[left(f),DEPTH],[right(f),DEPTH]].map(([u,w])=>{
   const W=f.s*(WALL+(w-WALL)*f.kz)
   return [frame.a+u*frame.c+W*frame.s,frame.b-u*frame.s+W*frame.c]
  })
  const hits=[]
  frames.forEach((o,j)=>{
   if(j===b)return
   const local=corners.map(([x,z])=>[(x-o.a)*o.c-(z-o.b)*o.s,(x-o.a)*o.s+(z-o.b)*o.c])
   const us=local.map(p=>p[0]),ws=local.map(p=>p[1])
   if(Math.max(...us)>-18.9&&Math.min(...us)<18.9&&Math.max(...ws)>-10.4&&Math.min(...ws)<10.4)hits.push(j)
  })
  return [f.i,hits]
 }))
 return {
  active,glsl,uniform,list,
  flat:i=>list.find(f=>f.i===i),
  drawn:i=>(gate.x>>i&1)===1,
  // Select the flats to draw at true size. True when the selection changed.
  // hidden: a building left out of the picture, or -1.
  // landing: the visitor is on the landing, so its lounge stays as built.
  update(block,level,mask,hidden=-1,landing=false){
   if(!active)return false
   if(!mask){block=gate.z;level=gate.y;hidden=-1;landing=false}
   const w=landing?-1:hidden+1
   if(gate.x===mask&&gate.y===level&&gate.z===block&&gate.w===w)return false
   gate.x=mask;gate.y=level;gate.z=block;gate.w=w
   return true
  },
  // Ceilings of the flats now drawn at true size, as slot-space boxes
  // [u,y,w,width,height,depth] in building coordinates of the gated block.
  ceilings:()=>list.filter(on).map(f=>[(f.x0+f.x1)/2,gate.y+3.04,f.s*(WALL+9.655)/2,f.x1-f.x0-.002,.04,9.655-WALL-.002]),
  // Buildings to hide while standing in flat i of this block.
  clash:(block,i)=>clash[block]?.find(row=>row[0]===i)?.[1]||[],
  // Keep a light or helper where its slot-space position is drawn.
  follow(object){
   if(!active||object.userData.trueSize)return
   object.userData.trueSize=true
   const update=object.updateMatrixWorld
   object.updateMatrixWorld=function(force){
    update.call(this,force)
    const m=this.matrixWorld.elements,[x,z,f]=map(m[12],m[13],m[14],false)
    if(f){m[12]=x;m[14]=z}
   }
  },
  // World space both ways. Returns [x,z,flat].
  toTrue:(x,y,z)=>map(x,y,z,false),
  toSlot:(x,y,z)=>map(x,y,z,true),
 }
}
