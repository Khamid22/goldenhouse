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
//
// Five flats (2, 3, 4, 6, 8) have their hall deep inside, behind a passage
// from the landing. On the selling plans the entrance door opens straight
// into the hall. So such a flat is drawn as a whole nearer the landing, by
// the length of its passage (t below): the hall stands right behind the
// landing door and the passage is not drawn. Rooms beside the passage then
// overlap the landing in the picture. They are told apart per fragment:
// from outside the flat only what is behind its entrance wall is drawn; from
// inside it, the landing shows only along sight lines that leave through
// the entrance opening.
export const WALL=1.402

export function trueSize(T,{blocks,layouts,flats,trees=true,collapse=true}){
 const list=[...flats].sort().map(i=>{
  const q=layouts[i],e=q.x+q.entry
  // t: the slot depth drawn at the entrance wall. cut: flat geometry nearer
  // than this is beside or in the passage. sx0..sx1: the passage itself.
  let t=WALL,cut=WALL,sx0=0,sx1=0
  if(collapse&&q.threshold>1.35){
   if(i===7){
    // Flat 8 is entered sideways from its passage: keep one step of it.
    t=1.34+(4.523-1.34)*q.scale[1]-.62*q.units[1];cut=t;sx0=q.x-.1;sx1=q.x+q.rooms[0].bounds[0]
   }else{t=q.threshold;cut=t-.1*q.scale[1];sx0=e-.969*q.scale[0];sx1=e+.969*q.scale[0]}
  }
  return {i,x0:q.x,x1:q.x+q.w,s:q.s,e,kx:1/q.units[0],kz:1/q.units[1],t,cut,sx0,sx1}
 })
 const active=list.length>0
 const DEPTH=11.5,REACH=10.75,EDGE=.02,NEAR=.15,MARGIN=.02,SLACK=.05,HALF=19,LOW=.1,HIGH=3.27
 // The building's own floor stays under the rooms; its ceiling is replaced.
 const FLOOR=.005,LID=3.065,FACE=9.25
 // Beside its passage such a flat owns everything fixed to the room face of
 // the entrance wall (centre 1.34), so each piece moves or stays as a whole.
 const BACK=1.345
 // A group that is never part of a flat (the entrance doors on the landing)
 // carries this height scale as its mark.
 const FIXED=1.000001
 // The landing's lounge lies between the flats on the +z side, and a flat that
 // is wider than its slot would stand in it. While the visitor is on the
 // landing (gate w = -1) the lounge keeps its own walls, lamps and mouldings:
 // nothing whose origin is there moves or is cut away, and the part of a
 // flat that would be drawn inside it is left out. From the landing those
 // rooms are behind closed doors anyway.
 const LOUNGE=3.08
 // How far a flat is drawn towards the landing.
 const span=f=>(f.t-WALL)*f.kz
 const reach=Math.max(0,...list.map(f=>Math.max(span(f),Math.abs((DEPTH-f.t)*f.kz+WALL-DEPTH))),...list.map(f=>(f.x1-f.x0)*Math.abs(f.kx-1)))
 const frames=blocks.map(([a,b,r])=>({a,b,c:Math.cos(r),s:Math.sin(r)}))
 // x: bit mask of the flats drawn at true size, y: their floor level,
 // z: their building, w: a hidden building + 1, or -1 on the landing. A plain object, because three.js keeps those by
 // reference when it clones a material's uniforms, so every program sees it.
 const gate={x:0,y:0,z:0,w:0},uniform={value:gate}
 // Pack only the active plans. Usually one room or the two sides of the hall
 // are visible. One short loop replaces a copy of each test per apartment
 // in every material, including each variant of the shadow shader.
 const plans={value:new Float32Array(4+16*Math.max(1,list.length))}
 function packPlans(){
  const a=plans.value
  let j=4
  for(const f of list)if(on(f)){
   a.set([f.x0-MARGIN,f.x1+MARGIN,f.s,f.i,
    f.e,f.t,f.kx,f.kz,
    f.sx0,f.sx1,f.t>WALL?f.cut:-100,WALL-span(f)-.3,
    left(f),right(f),WALL+(REACH-f.t)*f.kz,WALL+(FACE-f.t)*f.kz],j)
   j+=16
  }
  a[0]=j/4
 }
 // xyz: where the visitor's eye is drawn, w: the flat it is inside + 1.
 const eye={x:0,y:0,z:0,w:0},sight={value:eye}
 const on=f=>(gate.x>>f.i&1)===1
 const lounge=(u,w)=>gate.w<0&&w>0&&Math.abs(u)<LOUNGE
 const left=f=>f.e+(f.x0-f.e)*f.kx,right=f=>f.e+(f.x1-f.e)*f.kx
 const forward=(f,x,z)=>[f.e+(x-f.e)*f.kx,f.s*(WALL+(Math.abs(z)-f.t)*f.kz)]
 const back=(f,x,z)=>[f.e+(x-f.e)/f.kx,f.s*(f.t+(z*f.s-WALL)/f.kz)]
 function map(x,y,z,inverse){
  if(!gate.x||y<gate.y-LOW||y>gate.y+HIGH)return [x,z,null]
  const {a,b,c,s}=frames[gate.z]
  const dx=x-a,dz=z-b,u=dx*c-dz*s,w=dx*s+dz*c
  if(Math.abs(u)>(inverse?HALF+reach:HALF)||Math.abs(w)>(inverse?DEPTH+reach:DEPTH))return [x,z,null]
  if(lounge(u,w))return [x,z,null]
  for(const f of list){
   if(!on(f)||(inverse?u<=left(f)-SLACK||u>=right(f)+SLACK:u<=f.x0-MARGIN||u>=f.x1+MARGIN))continue
   // Back from the picture, a spot on the landing side is in the flat only
   // for a visitor who is inside it.
   if(w*f.s<=WALL&&!(inverse&&eye.w===f.i+1&&w*f.s>WALL-span(f)-.3))continue
   // The landing end of a passage that is not drawn belongs to the landing:
   // a head leaning through the doorway stays where it is.
   if(!inverse&&f.t>WALL&&w*f.s<(WALL+f.t)/2&&u>f.sx0&&u<f.sx1)continue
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
uniform vec4 trueEye;
uniform vec4 truePlans[${plans.value.length/4}];
// On the landing: a position in its lounge, which stays as built.
bool trueLounge(vec2 l){return trueGate.w<-.5&&l.y>0.&&abs(l.x)<${n(LOUNGE)};}
// The row offset is carried unchanged through the entire instance.
int trueOwner(vec2 l){
 if(trueLounge(l))return -1;
 for(int j=1;j<int(truePlans[0].x);j+=4){
  vec4 bounds=truePlans[j],cut=truePlans[j+2];
  if(l.x<=bounds.x||l.x>=bounds.y)continue;
  float face=cut.z>0.&&(l.x<=cut.x||l.x>=cut.y)?${n(BACK)}:${n(WALL)};
  if(l.y*bounds.z>face)return j;
 }
 return -1;
}
vec2 trueApply(int j,vec2 l,out vec2 k){
 vec4 plan=truePlans[j+1];
 k=plan.zw;
 return vec2(plan.x+(l.x-plan.x)*k.x,truePlans[j].z*(${n(WALL)}+(abs(l.y)-plan.y)*k.y));
}
// Building frame of a block: xy origin, zw cos and sin.
vec4 trueFrame(int b){
 ${frames.map(({a,b,c,s},i)=>`if(b==${i})return vec4(${n(a)},${n(b)},${n(c)},${n(s)});`).join('\n ')}
 return vec4(0.,0.,1.,0.);
}
vec4 trueFrame(){return trueFrame(int(trueGate.z+.5));}
bool trueLevel(float y){return trueGate.x>.5&&y>trueGate.y-${n(LOW)}&&y<trueGate.y+${n(HIGH)};}
// For an eye inside a flat that is drawn nearer the landing: true when the
// landing shows at p, a drawn point in building coordinates on the landing
// side of that flat's entrance wall. It does where the sight line leaves
// through the entrance opening (door centre e, side s).
bool trueDoor(float e,float s,vec2 p,float y){
 vec4 f=trueFrame();
 vec2 d=trueEye.xz-f.xy,c=${local};
 float ez=c.y*s,pz=p.y*s;
 if(ez<=${n(WALL)})return false;
 float t=pz>=${n(WALL)}?1.:(${n(WALL)}-ez)/(pz-ez);
 return abs(mix(c.x,p.x,t)-e)<.66&&mix(trueEye.y,y,t)<trueGate.y+2.45;
}
// Lighting pass: a drawn position in building coordinates, back to slot space.
vec2 slotAt(vec2 l,float y){
 if(!trueLevel(y)||trueLounge(l))return l;
 for(int j=1;j<int(truePlans[0].x);j+=4){
  vec4 bounds=truePlans[j+3],info=truePlans[j],plan=truePlans[j+1],cut=truePlans[j+2];
  if(l.x<=bounds.x-${n(SLACK)}||l.x>=bounds.y+${n(SLACK)})continue;
  float zr=l.y*info.z;
  if(zr>${n(WALL)}||(cut.z>0.&&trueEye.w==info.w+1.&&zr>cut.w&&!trueDoor(plan.x,info.z,l,y)))
   return vec2(plan.x+(l.x-plan.x)/plan.z,info.z*(plan.y+(zr-${n(WALL)})/plan.w));
 }
 return l;
}
// Assign an entire instance to its origin's flat, or leave it in the building.
// Otherwise a corner of a shared wall or slab can stretch across the landing.
// Non-instanced surfaces pass the vertex itself as the origin.
vec3 toTrue(vec3 origin,vec3 p,out vec2 scale,out float zone){
 scale=vec2(1.);zone=0.;
 if(!trueLevel(origin.y))return p;
 vec4 f=trueFrame();
 vec2 d=origin.xz-f.xy,l=${local},k;
 if(abs(l.x)>${n(HALF)}||abs(l.y)>${n(DEPTH)})return p;
 int i=trueOwner(l);
 // Distinguish loose fittings at this level from the supporting slab
 // below it. A neighbour's floor trim can start flush with that slab.
 if(i<0){if(origin.y>trueGate.y&&origin.y<trueGate.y+3.02)zone=-1.;return p;}
 d=p.xz-f.xy;l=${local};
 vec2 m=trueApply(i,l,k);
 scale=abs(f.w)>.5?k.yx:k;zone=float(i+2);
 return vec3(f.x+m.x*f.z+m.y*f.w,p.y,f.y-m.x*f.w+m.y*f.z);
}
vec3 toTrue(vec3 p,out vec2 scale,out float zone){return toTrue(p,p,scale,zone);}
vec3 toTrue(vec3 p,out vec2 scale){float zone;return toTrue(p,p,scale,zone);}
vec3 toTrue(vec3 p){vec2 k;return toTrue(p,k);}
// True when a drawn position lies inside the rooms of a true-size flat:
// nothing of the building itself is drawn there.
bool trueInside(vec3 p,float zone){
 if(trueGate.x<.5||p.y<trueGate.y-.001||p.y>trueGate.y+${n(LID)})return false;
 vec4 f=trueFrame();
 vec2 d=p.xz-f.xy,l=${local};
 if(trueLounge(l))return false;
 for(int j=1;j<int(truePlans[0].x);j+=4){
  vec4 bounds=truePlans[j+3],info=truePlans[j],cut=truePlans[j+2];
  float zr=l.y*info.z;
  // From a recessed room the old facade and the adjacent interiors
  // can extend into the open space beyond its windows. Clear only this
  // storey's original shell, leaving the active bay and other wings intact.
  // Preserve the subfloor and its exterior joints, but not the landing
  // inlays or skirting that would show through the glass above it.
  bool joint=p.y<trueGate.y+${n(FLOOR)};
  if(trueEye.w==info.w+1.&&abs(l.x)<${n(HALF)}&&zr>=bounds.w&&zr<${n(REACH)}){
   // The underside of the shared ceiling starts at 3.02 m. Keep it
   // continuous over the recess so the next storey can't show through.
   return zone<-.5||(!joint&&p.y<trueGate.y+3.015);
  }
  if(joint||l.x<=bounds.x+${n(EDGE)}||l.x>=bounds.y-${n(EDGE)})continue;
  if(zr>${n(WALL+NEAR)}&&zr<bounds.z)return true;
  if(cut.z>0.&&trueEye.w==info.w+1.&&zr<=${n(WALL+NEAR)}&&zr>cut.w){
   // Keep the full-height entrance, including the plaster over the lintel.
   // Only the landing behind it needs the restricted sight line.
   float entry=truePlans[j+1].x;
   if(l.x>entry-.67&&l.x<entry+1.66&&abs(zr-1.34)<.1)return false;
   return !trueDoor(entry,info.z,l,p.y);
  }
 }
 return false;
}
// The discarded part of a shortened room can only be seen from inside,
// outside the sight lines through its entrance.
bool trueShed(vec3 p,int j){
 if(!trueLevel(p.y)||j<1||j>=int(truePlans[0].x))return false;
 vec4 f=trueFrame(),info=truePlans[j],cut=truePlans[j+2];
 vec2 d=p.xz-f.xy,l=${local},k;
 if(l.y*info.z>=cut.z)return false;
 if(trueEye.w!=info.w+1.||(l.x>cut.x&&l.x<cut.y))return true;
 return trueDoor(truePlans[j+1].x,info.z,trueApply(j,l,k),p.y);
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
  // xyz: original position, w: -1 neighbour, 0 structure, 1 unmanaged, 2+ plan row.
  const varying='\n#ifndef TRUE_SIZE_VARYING\n#define TRUE_SIZE_VARYING\nvarying vec4 vTrue;\nvec3 trueWorld;\n#endif\n'
  C.common=glsl+varying+C.common
  // A true-size flat is wider and deeper than its slot, so the building's
  // own shell, the core and the neighbours would stand inside its rooms.
  // Whatever is not part of the flat is not drawn there.
  C.clipping_planes_pars_fragment=glsl+varying+C.clipping_planes_pars_fragment
  // A building in the way of a deep flat is left out of the picture but
  // still drawn into the sun's shadow map, so the daylight stays as it was.
  C.clipping_planes_fragment=`if ( trueGate.x > 0.5 ) {
	if ( vTrue.w < 0.001 ) {
		if ( trueInside( vTrue.xyz, vTrue.w ) ) discard;
		#ifndef DEPTH_PACKING
		if ( trueHidden( vTrue.xyz ) ) discard;
		#endif
	} else {
		if ( vTrue.w > 1.5 && trueShed( vTrue.xyz, int(vTrue.w+.5)-2 ) ) discard;
		if ( trueGate.w < -0.5 && trueCovered( vTrue.xyz ) ) discard;
	}
}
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
if ( abs( modelMatrix[ 1 ][ 1 ] - ${FIXED} ) < 4e-7 ) {
	trueScale = vec2( 1.0 );
	vTrue.w = 0.0;
} else mvPosition.xyz = toTrue( ( modelMatrix * instanceMatrix[ 3 ] ).xyz, mvPosition.xyz, trueScale, vTrue.w );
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
  for(const shader of Object.values(T.ShaderLib)){shader.uniforms.trueGate=uniform;shader.uniforms.trueEye=sight;shader.uniforms.truePlans=plans}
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
  const corners=[[left(f),f.t],[right(f),f.t],[left(f),DEPTH],[right(f),DEPTH]].map(([u,w])=>{
   const W=f.s*(WALL+(w-f.t)*f.kz)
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
  active,glsl,uniform,plans,list,eye:sight,FIXED,
  // Where the visitor's eye is drawn (world), and the flat it is inside or -1.
  look(x,y,z,inside){eye.x=x;eye.y=y;eye.z=z;eye.w=inside+1},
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
   packPlans()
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
