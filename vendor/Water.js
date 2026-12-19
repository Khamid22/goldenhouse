/*! Local adaptation, bundled from three/addons/objects/Water.js 0.180.0. See NOTICES.txt for copyrights and licences. */
import{Color as h,FrontSide as X,Matrix4 as S,Mesh as J,PerspectiveCamera as K,Plane as O,ShaderMaterial as Q,UniformsLib as b,UniformsUtils as P,Vector3 as a,Vector4 as W,WebGLRenderTarget as Y}from"three";var C=class extends J{constructor(z,e={}){super(z),this.isWater=!0;let s=this,N=e.textureWidth!==void 0?e.textureWidth:512,F=e.textureHeight!==void 0?e.textureHeight:512,L=e.clipBias!==void 0?e.clipBias:0,T=e.alpha!==void 0?e.alpha:1,R=e.time!==void 0?e.time:0,U=e.waterNormals!==void 0?e.waterNormals:null,j=e.sunDirection!==void 0?e.sunDirection:new a(.70707,.70707,0),k=new h(e.sunColor!==void 0?e.sunColor:16777215),V=new h(e.waterColor!==void 0?e.waterColor:8355711),M=e.eye!==void 0?e.eye:new a(0,0,0),A=e.distortionScale!==void 0?e.distortionScale:20,B=e.side!==void 0?e.side:X,E=e.fog!==void 0?e.fog:!1,c=new O,l=new a,u=new a,y=new a,d=new S,x=new a(0,0,-1),n=new W,f=new a,p=new a,v=new W,g=new S,t=new K,_=new Y(N,F),w={name:"MirrorShader",uniforms:P.merge([b.fog,b.lights,{normalSampler:{value:null},mirrorSampler:{value:null},alpha:{value:1},time:{value:0},size:{value:1},distortionScale:{value:20},textureMatrix:{value:new S},sunColor:{value:new h(8355711)},sunDirection:{value:new a(.70707,.70707,0)},eye:{value:new a},waterColor:{value:new h(5592405)}}]),vertexShader:`
				uniform mat4 textureMatrix;
				uniform float time;

				varying vec4 mirrorCoord;
				varying vec4 worldPosition;

				#include <common>
				#include <fog_pars_vertex>
				#include <shadowmap_pars_vertex>
				#include <logdepthbuf_pars_vertex>

				void main() {
					mirrorCoord = modelMatrix * vec4( position, 1.0 );
					worldPosition = mirrorCoord.xyzw;
					mirrorCoord = textureMatrix * mirrorCoord;
					vec4 mvPosition =  modelViewMatrix * vec4( position, 1.0 );
					gl_Position = projectionMatrix * mvPosition;

				#include <beginnormal_vertex>
				#include <defaultnormal_vertex>
				#include <logdepthbuf_vertex>
				#include <fog_vertex>
				#include <shadowmap_vertex>
			}`,fragmentShader:`
				uniform sampler2D mirrorSampler;
				uniform float alpha;
				uniform float time;
				uniform float size;
				uniform float distortionScale;
				uniform sampler2D normalSampler;
				uniform vec3 sunColor;
				uniform vec3 sunDirection;
				uniform vec3 eye;
				uniform vec3 waterColor;

				varying vec4 mirrorCoord;
				varying vec4 worldPosition;

				vec4 getNoise( vec2 uv ) {
					vec2 uv0 = ( uv / 103.0 ) + vec2(time / 17.0, time / 29.0);
					vec2 uv1 = uv / 107.0-vec2( time / -19.0, time / 31.0 );
					vec2 uv2 = uv / vec2( 8907.0, 9803.0 ) + vec2( time / 101.0, time / 97.0 );
					vec2 uv3 = uv / vec2( 1091.0, 1027.0 ) - vec2( time / 109.0, time / -113.0 );
					vec4 noise = texture2D( normalSampler, uv0 ) +
						texture2D( normalSampler, uv1 ) +
						texture2D( normalSampler, uv2 ) +
						texture2D( normalSampler, uv3 );
					return noise * 0.5 - 1.0;
				}

				void sunLight( const vec3 surfaceNormal, const vec3 eyeDirection, float shiny, float spec, float diffuse, inout vec3 diffuseColor, inout vec3 specularColor ) {
					vec3 reflection = normalize( reflect( -sunDirection, surfaceNormal ) );
					float direction = max( 0.0, dot( eyeDirection, reflection ) );
					specularColor += pow( direction, shiny ) * sunColor * spec;
					diffuseColor += max( dot( sunDirection, surfaceNormal ), 0.0 ) * sunColor * diffuse;
				}

				#include <common>
				#include <packing>
				#include <bsdfs>
				#include <fog_pars_fragment>
				#include <logdepthbuf_pars_fragment>
				#include <lights_pars_begin>
				#include <shadowmap_pars_fragment>
				#include <shadowmask_pars_fragment>

				void main() {

					#include <logdepthbuf_fragment>
					vec4 noise = getNoise( worldPosition.xz * size );
					vec3 surfaceNormal = normalize( noise.xzy * vec3( 1.5, 1.0, 1.5 ) );

					vec3 diffuseLight = vec3(0.0);
					vec3 specularLight = vec3(0.0);

					vec3 worldToEye = eye-worldPosition.xyz;
					vec3 eyeDirection = normalize( worldToEye );
					sunLight( surfaceNormal, eyeDirection, 100.0, 2.0, 0.5, diffuseLight, specularLight );

					float distance = length(worldToEye);

					vec2 distortion = surfaceNormal.xz * ( 0.001 + 1.0 / distance ) * distortionScale;
					vec3 reflectionSample = vec3( texture2D( mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion ) );

					float theta = max( dot( eyeDirection, surfaceNormal ), 0.0 );
					float rf0 = 0.3;
					float reflectance = rf0 + ( 1.0 - rf0 ) * pow( ( 1.0 - theta ), 5.0 );
					vec3 scatter = max( 0.0, dot( surfaceNormal, eyeDirection ) ) * waterColor;
					vec3 albedo = mix( ( sunColor * diffuseLight * 0.3 + scatter ) * getShadowMask(), ( vec3( 0.1 ) + reflectionSample * 0.9 + reflectionSample * specularLight ), reflectance);
					vec3 outgoingLight = albedo;
					gl_FragColor = vec4( outgoingLight, alpha );

					#include <tonemapping_fragment>
					#include <colorspace_fragment>
					#include <fog_fragment>	
				}`},o=new Q({name:w.name,uniforms:P.clone(w.uniforms),vertexShader:w.vertexShader,fragmentShader:w.fragmentShader,lights:!0,side:B,fog:E});o.uniforms.mirrorSampler.value=_.texture,o.uniforms.textureMatrix.value=g,o.uniforms.alpha.value=T,o.uniforms.time.value=R,o.uniforms.normalSampler.value=U,o.uniforms.sunColor.value=k,o.uniforms.waterColor.value=V,o.uniforms.sunDirection.value=j,o.uniforms.distortionScale.value=A,o.uniforms.eye.value=M,s.material=o,s.onBeforeRender=function(r,H,m){if(u.setFromMatrixPosition(s.matrixWorld),y.setFromMatrixPosition(m.matrixWorld),d.extractRotation(s.matrixWorld),l.set(0,0,1),l.applyMatrix4(d),f.subVectors(u,y),f.dot(l)>0)return;f.reflect(l).negate(),f.add(u),d.extractRotation(m.matrixWorld),x.set(0,0,-1),x.applyMatrix4(d),x.add(y),p.subVectors(u,x),p.reflect(l).negate(),p.add(u),t.position.copy(f),t.up.set(0,1,0),t.up.applyMatrix4(d),t.up.reflect(l),t.lookAt(p),t.far=m.far,t.updateMatrixWorld(),t.projectionMatrix.copy(m.projectionMatrix),g.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),g.multiply(t.projectionMatrix),g.multiply(t.matrixWorldInverse),c.setFromNormalAndCoplanarPoint(l,u),c.applyMatrix4(t.matrixWorldInverse),n.set(c.normal.x,c.normal.y,c.normal.z,c.constant);let i=t.projectionMatrix;v.x=(Math.sign(n.x)+i.elements[8])/i.elements[0],v.y=(Math.sign(n.y)+i.elements[9])/i.elements[5],v.z=-1,v.w=(1+i.elements[10])/i.elements[14],n.multiplyScalar(2/n.dot(v)),i.elements[2]=n.x,i.elements[6]=n.y,i.elements[10]=n.z+1-L,i.elements[14]=n.w,M.setFromMatrixPosition(m.matrixWorld);let I=r.getRenderTarget(),q=r.xr.enabled,G=r.shadowMap.autoUpdate;s.visible=!1,r.xr.enabled=!1,r.shadowMap.autoUpdate=!1,r.setRenderTarget(_),r.state.buffers.depth.setMask(!0),r.autoClear===!1&&r.clear(),r.render(H,t),s.visible=!0,r.xr.enabled=q,r.shadowMap.autoUpdate=G,r.setRenderTarget(I);let D=m.viewport;D!==void 0&&r.state.viewport(D)}}};export{C as Water};
