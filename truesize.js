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
 const FLOOR=.005,LID=3.065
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
// On the landing: a position in its lounge, which stays as built.
bool trueLounge(vec2 l){return trueGate.w<-.5&&l.y>0.&&abs(l.x)<${n(LOUNGE)};}
// The gated flat that owns a slot position in building coordinates, or -1.
int trueOwner(vec2 l,int mask){
 if(trueLounge(l))return -1;
 ${list.map(f=>`if((mask>>${f.i}&1)==1&&l.x>${n(f.x0-MARGIN)}&&l.x<${n(f.x1+MARGIN)}&&l.y*${n(f.s)}>${f.t>WALL?`(l.x>${n(f.sx0)}&&l.x<${n(f.sx1)}?${n(WALL)}:${n(BACK)})`:n(WALL)})return ${f.i};`).join('\n ')}
 return -1;
}
// True for the origin of a piece that hugs the landing side of the entrance
// wall of a flat drawn nearer the landing: it stays whole where it is.
bool trueHug(vec2 l,int mask){
 ${list.filter(f=>f.t>WALL).map(f=>`if((mask>>${f.i}&1)==1&&l.x>${n(f.x0-MARGIN)}&&l.x<${n(f.x1+MARGIN)}&&l.y*${n(f.s)}>.9)return true;`).join('\n ')}
 return false;
}
// That flat's map, also for points just outside its slot.
vec2 trueApply(int i,vec2 l,out vec2 k){
 k=vec2(1.);
 ${list.map(f=>`if(i==${f.i}){k=vec2(${n(f.kx)},${n(f.kz)});return vec2(${n(f.e)}+(l.x-${n(f.e)})*k.x,${n(f.s)}*(${n(WALL)}+(abs(l.y)-${n(f.t)})*k.y));}`).join('\n ')}
 return l;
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
 int mask=int(trueGate.x+.5),home=int(trueEye.w+.5)-1;
 float zr;
 ${list.map(f=>`if((mask>>${f.i}&1)==1&&l.x>${n(left(f)-SLACK)}&&l.x<${n(right(f)+SLACK)}){zr=l.y*${n(f.s)};if(zr>${n(WALL)}${f.t>WALL?`||(home==${f.i}&&zr>${n(WALL-span(f)-.3)}&&!trueDoor(${n(f.e)},${n(f.s)},l,y))`:''})return vec2(${n(f.e)}+(l.x-${n(f.e)})*${n(1/f.kx)},${n(f.s)}*(${n(f.t)}+(zr-${n(WALL)})*${n(1/f.kz)}));}`).join('\n ')}
 return l;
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
 if(trueLevel(origin.y)&&abs(l.x)<=${n(HALF)}&&abs(l.y)<=${n(DEPTH)}){
  i=trueOwner(l,mask);
  if(i<0&&origin!=p&&trueHug(l,mask))return p;
 }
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
// True when a drawn position lies inside the rooms of a true-size flat:
// nothing of the building itself is drawn there.
bool trueInside(vec3 p){
 if(trueGate.x<.5||p.y<trueGate.y+${n(FLOOR)}||p.y>trueGate.y+${n(LID)})return false;
 vec4 f=trueFrame();
 vec2 d=p.xz-f.xy,l=${local};
 int mask=int(trueGate.x+.5),home=int(trueEye.w+.5)-1;
 float zr;
 if(trueLounge(l))return false;
 ${list.map(f=>`if((mask>>${f.i}&1)==1&&l.x>${n(left(f)+EDGE)}&&l.x<${n(right(f)-EDGE)}){zr=l.y*${n(f.s)};if(zr>${n(WALL+NEAR)}&&zr<${n(WALL+(REACH-f.t)*f.kz)})return true;${f.t>WALL?`if(home==${f.i}&&zr<=${n(WALL+NEAR)}&&zr>${n(WALL-span(f)-.3)})return !trueDoor(${n(f.e)},${n(f.s)},l,p.y);`:''}}`).join('\n ')}
 return false;
}
// True for a piece of a flat, at its slot position p, that is not drawn: its
// passage, and its rooms beside the passage unless seen from inside the flat
// (and there not where the landing shows through the entrance).
bool trueShed(vec3 p){
 if(!trueLevel(p.y))return false;
 vec4 f=trueFrame();
 vec2 d=p.xz-f.xy,l=${local},k;
 int mask=int(trueGate.x+.5),home=int(trueEye.w+.5)-1;
 float zr;
 ${list.filter(f=>f.t>WALL).map(f=>`if((mask>>${f.i}&1)==1&&l.x>${n(f.x0-MARGIN)}&&l.x<${n(f.x1+MARGIN)}){zr=l.y*${n(f.s)};if(zr<${n(f.cut)}){if(l.x>${n(f.sx0)}&&l.x<${n(f.sx1)})return true;if(home!=${f.i})return true;return trueDoor(${n(f.e)},${n(f.s)},trueApply(${f.i},l,k),p.y);}return false;}`).join('\n ')}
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
  C.clipping_planes_fragment=`if ( trueGate.x > 0.5 ) {
	if ( vTrue.w < 0.001 ) {
		if ( trueInside( vTrue.xyz ) ) discard;
		#ifndef DEPTH_PACKING
		if ( trueHidden( vTrue.xyz ) ) discard;
		#endif
	} else {
		if ( vTrue.w > 0.999 && trueShed( vTrue.xyz ) ) discard;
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
  for(const shader of Object.values(T.ShaderLib)){shader.uniforms.trueGate=uniform;shader.uniforms.trueEye=sight}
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
  active,glsl,uniform,list,eye:sight,FIXED,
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
