import * as T from 'three'
import {Tree} from '@dgreenheck/ez-tree'
import {InstancedMesh2} from '@three.ez/instanced-mesh'

// EZ-Tree 1.1.0 exposes generate() but has no generateLODs method. The two
// local versions consume the same RNG sequence. Radial subdivisions change
// without moving the branch skeleton or changing tree height at the LOD seam.
export function generateLODs(species,atlas,clock,gust,weather){
 const airy=species===3,flowering=species===2||species===4,wide=species===1||airy||species===4
 function generate(far){
  const tree=new Tree()
  const {branch,leaves,bark}=tree.options
  tree.options.seed=[2735,473,1281,513,9105][species]
  bark.textured=false
  Object.assign(branch,{
   levels:2,length:[airy?3.88:wide?3.54:3.99,airy?2.73:wide?2.87:2.41,1.38],
   start:[0,airy?.524:.56,airy?.42:.31],radius:[airy?.163:.149,.5,.36],taper:[.62,.78,.9],
   gnarliness:[.025,.044,.061],angle:[0,airy?69:wide?63:51,62],
   children:airy?[10,4]:species===4?[8,5]:[9,5],sections:[8,5,3],segments:far?[5,3,3]:[11,7,4],
   twist:[.018,.06,.13],force:{direction:{x:0,y:1,z:0},strength:.0038}
  })
  Object.assign(leaves,{billboard:'double',angle:48,count:airy?1:2,start:.25,size:airy?1.055:species===4?.762:flowering?.773:wide?.795:.781,sizeVariance:.44,alphaTest:.341})
  tree.generate()
  const wood=tree.branchesMesh.geometry,leaf=tree.leavesMesh.geometry
  if(airy){
   // Slight phototropic lean away from the wall, shared by both LODs.
   for(const g of [wood,leaf]){
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+Math.min(p.getY(i),4.)*.034)
    g.computeBoundingBox();g.computeBoundingSphere()
   }
  }
  // One crossed leaflet in the distance. All close pairs remain intact.
  if(far){
   const index=[],old=leaf.index.array
   for(let i=0;i<old.length;i+=12)index.push(...old.subarray(i,i+6))
   leaf.setIndex(index)
  }
  const mat=tree.leavesMesh.material
  mat.map=atlas
  mat.name='EZ-Tree · leaf '+species+(far?' · street':' · near')
  mat.shininess=9;mat.specular.setHex(0x1b1f15)
  mat.dithering=false;mat.alphaToCoverage=true
  mat.color.setHex([0xacc5bf,0xa1b9b9,0xffc4e2,0xd4debd,0xfffbed][species])
  const wind=mat.onBeforeCompile
  mat.onBeforeCompile=(p,r)=>{
   wind(p,r)
   p.uniforms.uTime=clock
   p.uniforms.uWindFrequency.value=1.42
   p.uniforms.uWindScale.value=3.71
   p.uniforms.swing=gust
   p.uniforms.weather=weather
   p.uniforms.tint={value:flowering?.82:airy?.93:.79}
   p.uniforms.scatter={value:airy?.86:.37}
   // The vendor wind block assumes a single tree. Include the indirect
   // transform from InstancedMesh2 before evaluating world-space wind.
   p.vertexShader='uniform float swing; varying float leafLift,leafTrans;\n'+p.vertexShader
    .replace('vec4 mvPosition = vec4(transformed, 1.0);',
     'vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); leafLift=smoothstep(1.9,8.,mvPosition.y); leafTrans=abs(dot(objectNormal,vec3(.58,.72,-.38)))+.31*sin(dot(mvPosition.xyz,vec3(3.2,3.3,2.4)));')
    .replace('mvPosition.xyz += windSway;', 'mvPosition.xyz += windSway*.103*swing;')
   p.fragmentShader='uniform float weather,tint,scatter;varying float leafLift,leafTrans;\n'+p.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
     float grey=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
     float tip=smoothstep(.11,.95,vMapUv.y);
     diffuseColor.rgb=mix(vec3(grey),diffuseColor.rgb,tint)*(.41+.68*leafLift)*(.68+.62*tip);
     float edge=1.-smoothstep(.49,.91,diffuseColor.a);`)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     if(scatter<.6&&weather<1.5){
      // Only the direct component catches the bright margin where the
      // thin leaflets face grazing sun. Respect actual CSM occlusion.
      float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
      float filigree=(.12+tip*tip)*(grazing*grazing+edge);
      reflectedLight.directDiffuse*=vec3(1.)+vec3(1.21,1.45,.73)*filigree;
     }
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,1.045,.66)*scatter*(weather>4.5?.026:weather>1.5?.56:1.)*(.09+leafLift*leafLift)*(.24+tip)*max(.078,leafTrans);
    `)
  }
  return {tree,wood,leaf,mat}
 }
 return [generate(false),generate(true)]
}

export function plantOrchard(scene,renderer,sites,material,clock,gust,weather){
 const group=new T.Group()
 group.name='Courtyard · planted trees'
 const bark=material('bark')
 scene.add(group)
 for(let species=0;species<5;species++){
  const members=sites.filter(o=>o.species===species)
  if(!members.length)continue
  const map=material(species===2||species===4?'sakura':species===3?'tree':'twig').map
  const [near,far]=generateLODs(species,map,clock,gust,weather)
  for(const part of ['wood','leaf']){
   const timber=part==='wood'
   const mesh=new InstancedMesh2(near[part],timber?bark:near.mat,{capacity:members.length,renderer})
   mesh.name='EZ-Tree · '+part+' '+species
   mesh.castShadow=mesh.receiveShadow=true
   mesh.addLOD(far[part],timber?bark:far.mat,29,.049)
   mesh.addShadowLOD(far[part])
   // A room portal can be much narrower than the camera frustum. Cache
   // conservative world bounds for the complete near and distant crowns.
   const bounds=new T.Box3(),m=new T.Matrix4()
   for(const g of [near[part],far[part]]){
    if(!g.boundingBox)g.computeBoundingBox()
    bounds.union(g.boundingBox)
   }
   mesh.userData.siteBounds=[]
   mesh.addInstances(members.length,(o,i)=>{
    const {x,z,a,h,breadth}=members[i],s=h/8
    o.position.set(x,-.019,z)
    o.quaternion.setFromAxisAngle(T.Object3D.DEFAULT_UP,x===-33.7?0:a)
    o.scale.set(s*breadth,s,s*breadth*(x===-33.7?.395:.94+.187*Math.cos(x*5.8+z)))
    m.compose(o.position,o.quaternion,o.scale)
    mesh.userData.siteBounds.push(bounds.clone().applyMatrix4(m).expandByScalar(.41))
   })
   mesh.computeBVH({margin:.15})
   group.add(mesh)
  }
 }
 return group
}
