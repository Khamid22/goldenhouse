/*! Local adaptation, bundled from @dgreenheck/ez-tree 1.1.0. See NOTICES.txt for copyrights and licences. */
var G=Object.defineProperty;var P=(f,i,e)=>i in f?G(f,i,{enumerable:!0,configurable:!0,writable:!0,value:e}):f[i]=e;var T=(f,i,e)=>P(f,typeof i!="symbol"?i+"":i,e);import*as t from"three";var b=class{constructor(i){T(this,"m_w",123456789);T(this,"m_z",987654321);T(this,"mask",4294967295);this.m_w=123456789+i&this.mask,this.m_z=987654321-i&this.mask}random(i=1,e=0){this.m_z=36969*(this.m_z&65535)+(this.m_z>>16)&this.mask,this.m_w=18e3*(this.m_w&65535)+(this.m_w>>16)&this.mask;let n=(this.m_z<<16)+(this.m_w&65535)>>>0;return n/=4294967296,(i-e)*n+e}};import*as z from"three";var H=class{constructor(i=new z.Vector3,e=new z.Euler,n=0,s=0,h=0,r=0,c=0){this.origin=i.clone(),this.orientation=e.clone(),this.length=n,this.radius=s,this.level=h,this.sectionCount=r,this.segmentCount=c}};var F={Birch:"birch",Oak:"oak",Pine:"pine",Willow:"willow"},C={Single:"single",Double:"double"},B={Ash:"ash",Aspen:"aspen",Pine:"pine",Oak:"oak"},R={Deciduous:"deciduous",Evergreen:"evergreen"};var M=class{constructor(){this.seed=0,this.type=R.Deciduous,this.bark={type:F.Oak,tint:16777215,flatShading:!1,textured:!0,textureScale:{x:1,y:1}},this.branch={levels:3,angle:{1:70,2:60,3:60},children:{0:7,1:7,2:5},force:{direction:{x:0,y:1,z:0},strength:.01},gnarliness:{0:.15,1:.2,2:.3,3:.02},length:{0:20,1:20,2:10,3:1},radius:{0:1.5,1:.7,2:.7,3:.7},sections:{0:12,1:10,2:8,3:6},segments:{0:8,1:6,2:4,3:3},start:{1:.4,2:.3,3:.3},taper:{0:.7,1:.7,2:.7,3:.7},twist:{0:0,1:0,2:0,3:0}},this.leaves={type:B.Oak,billboard:C.Double,angle:10,count:1,start:0,size:2.5,sizeVariance:.7,tint:16777215,alphaTest:.5},this.trellis={enabled:!1,position:{x:0,y:0,z:-2},width:10,height:20,spacing:2,force:{strength:.02,maxDistance:3,falloff:1},cylinderRadius:.05,visible:!0,color:9127187}}copy(i,e=this){for(let n in i)i.hasOwnProperty(n)&&e.hasOwnProperty(n)&&(typeof i[n]=="object"&&i[n]!==null?this.copy(i[n],e[n]):e[n]=i[n])}};import*as v from"three";var V=class extends v.Group{constructor(i){super(),this.name="Trellis",this.options=i,this.material=null,this.hCylinderGeo=null,this.vCylinderGeo=null}generate(){let i=this.options;this.dispose(),this.material=new v.MeshStandardMaterial({color:i.color,roughness:.8}),this.hCylinderGeo=new v.CylinderGeometry(i.cylinderRadius,i.cylinderRadius,i.width,8),this.hCylinderGeo.rotateZ(Math.PI/2),this.vCylinderGeo=new v.CylinderGeometry(i.cylinderRadius,i.cylinderRadius,i.height,8);let e=Math.floor(i.height/i.spacing)+1;for(let s=0;s<e;s++){let h=s*i.spacing,r=new v.Mesh(this.hCylinderGeo,this.material);r.position.set(i.position.x,i.position.y+h,i.position.z),this.add(r)}let n=Math.floor(i.width/i.spacing)+1;for(let s=0;s<n;s++){let h=-i.width/2+s*i.spacing,r=new v.Mesh(this.vCylinderGeo,this.material);r.position.set(i.position.x+h,i.position.y+i.height/2,i.position.z),this.add(r)}}getNearestPoint(i){let e=this.options,n=e.position.x,s=e.position.y,h=e.position.z,r=n-e.width/2,c=n+e.width/2,o=s,l=s+e.height,a=Math.max(r,Math.min(c,i.x)),u=Math.max(o,Math.min(l,i.y)),p=Math.round((u-o)/e.spacing)*e.spacing+o,x=Math.max(o,Math.min(l,p)),y=Math.round((a-r)/e.spacing)*e.spacing+r,m=Math.max(r,Math.min(c,y)),d=new v.Vector3(a,x,h),E=new v.Vector3(m,u,h),g=i.distanceTo(d),w=i.distanceTo(E);return g<w?d:E}dispose(){this.children.forEach(i=>{i.geometry&&(i.geometry=null)}),this.clear(),this.hCylinderGeo&&(this.hCylinderGeo.dispose(),this.hCylinderGeo=null),this.vCylinderGeo&&(this.vCylinderGeo.dispose(),this.vCylinderGeo=null),this.material&&(this.material.dispose(),this.material=null)}};var A=class extends t.Group{constructor(e=new M){super();T(this,"rng");T(this,"options");T(this,"branchQueue",[]);this.name="Tree",this.branchesMesh=new t.Mesh,this.leavesMesh=new t.Mesh,this.trellisMesh=null,this.add(this.branchesMesh),this.add(this.leavesMesh),this.options=e}update(e){let n=this.leavesMesh.material.userData.shader;n&&(n.uniforms.uTime.value=e)}loadFromJson(e){this.options.copy(e),this.generate()}generate(){for(this.branches={verts:[],normals:[],indices:[],uvs:[],windFactor:[]},this.leaves={verts:[],normals:[],indices:[],uvs:[]},this.rng=new b(this.options.seed),this.branchQueue.push(new H(new t.Vector3,new t.Euler,this.options.branch.length[0],this.options.branch.radius[0],0,this.options.branch.sections[0],this.options.branch.segments[0]));this.branchQueue.length>0;){let e=this.branchQueue.shift();this.generateBranch(e)}this.createBranchesGeometry(),this.createLeavesGeometry(),this.createTrellis()}generateBranch(e){let n=this.branches.verts.length/3,s=e.orientation.clone(),h=e.origin.clone(),r=e.length/e.sectionCount/(this.options.type==="Deciduous"?this.options.branch.levels-1:1),c=[];for(let o=0;o<=e.sectionCount;o++){let l=e.radius;o===e.sectionCount&&e.level===this.options.branch.levels?l=.001:this.options.type===R.Deciduous?l*=1-this.options.branch.taper[e.level]*(o/e.sectionCount):this.options.type===R.Evergreen&&(l*=1-o/e.sectionCount);let a;for(let m=0;m<e.segmentCount;m++){let d=2*Math.PI*m/e.segmentCount,E=new t.Vector3(Math.cos(d),0,Math.sin(d)).multiplyScalar(l).applyEuler(s).add(h),g=new t.Vector3(Math.cos(d),0,Math.sin(d)).applyEuler(s).normalize(),w=new t.Vector2(m/e.segmentCount,o%2===0?0:1);this.branches.verts.push(...Object.values(E)),this.branches.normals.push(...Object.values(g)),this.branches.uvs.push(...Object.values(w)),m===0&&(a={vertex:E,normal:g,uv:w})}this.branches.verts.push(...Object.values(a.vertex)),this.branches.normals.push(...Object.values(a.normal)),this.branches.uvs.push(1,a.uv.y),c.push({origin:h.clone(),orientation:s.clone(),radius:l}),h.add(new t.Vector3(0,r,0).applyEuler(s));let u=Math.max(1,1/Math.sqrt(l))*this.options.branch.gnarliness[e.level];s.x+=this.rng.random(u,-u),s.z+=this.rng.random(u,-u);let p=new t.Quaternion().setFromEuler(s),x=new t.Quaternion().setFromAxisAngle(new t.Vector3(0,1,0),this.options.branch.twist[e.level]),y=new t.Quaternion().setFromUnitVectors(new t.Vector3(0,1,0),new t.Vector3().copy(this.options.branch.force.direction));if(p.multiply(x),p.rotateTowards(y,this.options.branch.force.strength/l),this.options.trellis.enabled){let m=this.calculateTrellisForce(h,l);if(m){let d=new t.Quaternion().setFromUnitVectors(new t.Vector3(0,1,0),m.direction);p.rotateTowards(d,m.strength)}}s.setFromQuaternion(p)}if(this.generateBranchIndices(n,e),this.options.type==="deciduous"){let o=c[c.length-1];e.level<this.options.branch.levels?this.branchQueue.push(new H(o.origin,o.orientation,this.options.branch.length[e.level+1],o.radius,e.level+1,e.sectionCount,e.segmentCount)):this.generateLeaf(o.origin,o.orientation)}e.level===this.options.branch.levels?this.generateLeaves(c):e.level<this.options.branch.levels&&this.generateChildBranches(this.options.branch.children[e.level],e.level+1,c)}generateChildBranches(e,n,s){let h=this.rng.random();for(let r=0;r<e;r++){let c=this.rng.random(1,this.options.branch.start[n]),o=Math.floor(c*(s.length-1)),l,a;l=s[o],o===s.length-1?a=l:a=s[o+1];let u=(c-o/(s.length-1))/(1/(s.length-1)),p=new t.Vector3().lerpVectors(l.origin,a.origin,u),x=this.options.branch.radius[n]*((1-u)*l.radius+u*a.radius),y=new t.Quaternion().setFromEuler(l.orientation),m=new t.Quaternion().setFromEuler(a.orientation),d=new t.Euler().setFromQuaternion(m.slerp(y,u)),E=2*Math.PI*(h+r/e),g=new t.Quaternion().setFromAxisAngle(new t.Vector3(1,0,0),this.options.branch.angle[n]/(180/Math.PI)),w=new t.Quaternion().setFromAxisAngle(new t.Vector3(0,1,0),E),S=new t.Quaternion().setFromEuler(d),O=new t.Euler().setFromQuaternion(S.multiply(w.multiply(g))),L=this.options.branch.length[n]*(this.options.type===R.Evergreen?1-c:1);this.branchQueue.push(new H(p,O,L,x,n,this.options.branch.sections[n],this.options.branch.segments[n]))}}generateLeaves(e){let n=this.rng.random();for(let s=0;s<this.options.leaves.count;s++){let h=this.rng.random(1,this.options.leaves.start),r=Math.floor(h*(e.length-1)),c,o;c=e[r],r===e.length-1?o=c:o=e[r+1];let l=(h-r/(e.length-1))/(1/(e.length-1)),a=new t.Vector3().lerpVectors(c.origin,o.origin,l),u=new t.Quaternion().setFromEuler(c.orientation),p=new t.Quaternion().setFromEuler(o.orientation),x=new t.Euler().setFromQuaternion(p.slerp(u,l)),y=2*Math.PI*(n+s/this.options.leaves.count),m=new t.Quaternion().setFromAxisAngle(new t.Vector3(1,0,0),this.options.leaves.angle/(180/Math.PI)),d=new t.Quaternion().setFromAxisAngle(new t.Vector3(0,1,0),y),E=new t.Quaternion().setFromEuler(x),g=new t.Euler().setFromQuaternion(E.multiply(d.multiply(m)));this.generateLeaf(a,g)}}generateLeaf(e,n){let s=this.leaves.verts.length/3,h=this.options.leaves.size*(1+this.rng.random(this.options.leaves.sizeVariance,-this.options.leaves.sizeVariance)),r=h,c=h,o=l=>{let a=[new t.Vector3(-r/2,c,0),new t.Vector3(-r/2,0,0),new t.Vector3(r/2,0,0),new t.Vector3(r/2,c,0)].map(p=>p.applyEuler(new t.Euler(0,l,0)).applyEuler(n).add(e));this.leaves.verts.push(a[0].x,a[0].y,a[0].z,a[1].x,a[1].y,a[1].z,a[2].x,a[2].y,a[2].z,a[3].x,a[3].y,a[3].z);let u=new t.Vector3(0,0,1).applyEuler(n);this.leaves.normals.push(u.x,u.y,u.z,u.x,u.y,u.z,u.x,u.y,u.z,u.x,u.y,u.z),this.leaves.uvs.push(0,1,0,0,1,0,1,1),this.leaves.indices.push(s,s+1,s+2,s,s+2,s+3),s+=4};o(0),this.options.leaves.billboard===C.Double&&o(Math.PI/2)}generateBranchIndices(e,n){let s,h,r,c,o=n.segmentCount+1;for(let l=0;l<n.sectionCount;l++)for(let a=0;a<n.segmentCount;a++)s=e+l*o+a,h=e+l*o+(a+1),r=s+o,c=h+o,this.branches.indices.push(s,r,h,h,r,c)}createBranchesGeometry(){let e=new t.BufferGeometry;e.setAttribute("position",new t.BufferAttribute(new Float32Array(this.branches.verts),3)),e.setAttribute("normal",new t.BufferAttribute(new Float32Array(this.branches.normals),3)),e.setAttribute("uv",new t.BufferAttribute(new Float32Array(this.branches.uvs),2)),e.setIndex(new t.BufferAttribute(new Uint16Array(this.branches.indices),1)),e.computeBoundingSphere();let n=new t.MeshPhongMaterial({name:"branches",flatShading:this.options.bark.flatShading,color:new t.Color(this.options.bark.tint)});this.branchesMesh.geometry.dispose(),this.branchesMesh.geometry=e,this.branchesMesh.material.dispose(),this.branchesMesh.material=n,this.branchesMesh.castShadow=!0,this.branchesMesh.receiveShadow=!0}createLeavesGeometry(){let e=new t.BufferGeometry;e.setAttribute("position",new t.BufferAttribute(new Float32Array(this.leaves.verts),3)),e.setAttribute("uv",new t.BufferAttribute(new Float32Array(this.leaves.uvs),2)),e.setIndex(new t.BufferAttribute(new Uint16Array(this.leaves.indices),1)),e.computeVertexNormals(),e.computeBoundingSphere();let n=new t.MeshPhongMaterial({name:"leaves",map:null,color:new t.Color(this.options.leaves.tint),side:t.DoubleSide,alphaTest:this.options.leaves.alphaTest,dithering:!0});n.onBeforeCompile=s=>{s.uniforms.uTime={value:0},s.uniforms.uWindStrength={value:new t.Vector3(.5,0,.5)},s.uniforms.uWindFrequency={value:.5},s.uniforms.uWindScale={value:70},s.vertexShader=`
        uniform float uTime;
        uniform vec3 uWindStrength;
        uniform float uWindFrequency;
        uniform float uWindScale;
        `+s.vertexShader,s.vertexShader=s.vertexShader.replace("void main() {",`
        // GLSL Simplex Noise 3D
        // Source: https://github.com/ashima/webgl-noise

        vec3 mod289(vec3 x) {
            return x - floor(x * (1.0 / 289.0)) * 289.0;
        }

        vec4 mod289(vec4 x) {
            return x - floor(x * (1.0 / 289.0)) * 289.0;
        }

        vec4 permute(vec4 x) {
            return mod289(((x*34.0)+1.0)*x);
        }

        vec4 taylorInvSqrt(vec4 r) {
            return 1.79284291400159 - 0.85373472095314 * r;
        }

        vec3 fade(vec3 t) {
            return t*t*t*(t*(t*6.0-15.0)+10.0);
        }

        // Classic Simplex Noise 3D
        float simplex3(vec3 v) {
            const vec2  C = vec2(1.0/6.0, 1.0/3.0);
            const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);

            // First corner
            vec3 i  = floor(v + dot(v, C.yyy) );
            vec3 x0 = v - i + dot(i, C.xxx);

            // Other corners
            vec3 g = step(x0.yzx, x0.xyz);
            vec3 l = 1.0 - g;
            vec3 i1 = min( g.xyz, l.zxy );
            vec3 i2 = max( g.xyz, l.zxy );

            //  x0 = x0 - 0. + 0.0 * C 
            vec3 x1 = x0 - i1 + C.xxx;
            vec3 x2 = x0 - i2 + C.yyy; // 2.0 * C.x = 1/3 = C.y
            vec3 x3 = x0 - D.yyy;      // -1.0 + 3.0 * C.x = -0.5

            // Permutations
            i = mod289(i);
            vec4 p = permute( permute( permute( 
                        i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
                      + i.y + vec4(0.0, i1.y, i2.y, 1.0 )) 
                      + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));

            // Gradients: 7x7 points over a square, mapped onto an octahedron.
            // The ring size 17*17 = 289 is close to the mapping's singularity.
            float n_ = 0.142857142857; // 1.0/7.0
            vec3  ns = n_ * D.wyz - D.xzx;

            vec4 j = p - 49.0 * floor(p * ns.z * ns.z);  //  mod(p,7*7)

            vec4 x_ = floor(j * ns.z);
            vec4 y_ = floor(j - 7.0 * x_ );    // mod(j,N)

            vec4 x = x_ *ns.x + ns.yyyy;
            vec4 y = y_ *ns.x + ns.yyyy;
            vec4 h = 1.0 - abs(x) - abs(y);

            vec4 b0 = vec4( x.xy, y.xy );
            vec4 b1 = vec4( x.zw, y.zw );

            vec4 s0 = floor(b0)*2.0 + 1.0;
            vec4 s1 = floor(b1)*2.0 + 1.0;
            vec4 sh = -step(h, vec4(0.0));

            vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
            vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;

            vec3 g0 = vec3(a0.xy,h.x);
            vec3 g1 = vec3(a0.zw,h.y);
            vec3 g2 = vec3(a1.xy,h.z);
            vec3 g3 = vec3(a1.zw,h.w);

            // Normalise gradients
            vec4 norm = taylorInvSqrt(vec4(dot(g0,g0), dot(g1,g1), dot(g2,g2), dot(g3,g3)));
            g0 *= norm.x;
            g1 *= norm.y;
            g2 *= norm.z;
            g3 *= norm.w;

            // Mix contributions from the four corners
            vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
            m = m * m;
            return 42.0 * dot( m*m, vec4( dot(g0,x0), dot(g1,x1), 
                                          dot(g2,x2), dot(g3,x3) ) );
        }
          
        void main() {`),s.vertexShader=s.vertexShader.replace("#include <project_vertex>",`
        vec4 mvPosition = vec4(transformed, 1.0);

        float windOffset = 2.0 * 3.14 * simplex3(mvPosition.xyz / uWindScale);
        vec3 windSway = uv.y * uWindStrength * (
          0.5 * sin(uTime * uWindFrequency + windOffset) +
          0.3 * sin(2.0 * uTime * uWindFrequency + 1.3 * windOffset) +
          0.2 * sin(5.0 * uTime * uWindFrequency + 1.5 * windOffset)
        );
        mvPosition.xyz += windSway;

        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
        `),n.userData.shader=s},this.leavesMesh.geometry.dispose(),this.leavesMesh.geometry=e,this.leavesMesh.material.dispose(),this.leavesMesh.material=n,this.leavesMesh.castShadow=!0,this.leavesMesh.receiveShadow=!0}createTrellis(){this.trellisMesh&&(this.remove(this.trellisMesh),this.trellisMesh.dispose(),this.trellisMesh=null),this.options.trellis.enabled&&this.options.trellis.visible&&(this.trellisMesh=new V(this.options.trellis),this.trellisMesh.generate(),this.add(this.trellisMesh))}getNearestTrellisPoint(e){let n=this.options.trellis,s=n.position.x,h=n.position.y,r=n.position.z,c=s-n.width/2,o=s+n.width/2,l=h,a=h+n.height,u=Math.max(c,Math.min(o,e.x)),p=Math.max(l,Math.min(a,e.y)),x=Math.round((p-l)/n.spacing)*n.spacing+l,y=Math.max(l,Math.min(a,x)),m=Math.round((u-c)/n.spacing)*n.spacing+c,d=Math.max(c,Math.min(o,m)),E=new t.Vector3(u,y,r),g=new t.Vector3(d,p,r),w=e.distanceTo(E),S=e.distanceTo(g);return w<S?E:g}calculateTrellisForce(e,n){let s=this.options.trellis,h=this.getNearestTrellisPoint(e),r=e.distanceTo(h);if(r>s.force.maxDistance||r<.001)return null;let c=new t.Vector3().subVectors(h,e).normalize(),o=1-Math.pow(r/s.force.maxDistance,s.force.falloff),l=s.force.strength*o/n;return{direction:c,strength:l}}get vertexCount(){return(this.branches.verts.length+this.leaves.verts.length)/3}get triangleCount(){return(this.branches.indices.length+this.leaves.indices.length)/3}};export{A as Tree};
