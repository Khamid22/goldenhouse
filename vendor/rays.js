/*! Local adaptation, bundled from three-good-godrays 0.12.2. See NOTICES.txt for copyrights and licences. */
/*! Altered build with postprocessing KernelSize included and tour HDR alpha preserved. */
/*
Copyright © 2022 Casey Primozic

Adapted from original code (https://github.com/N8python/goodGodRays)
by https://github.com/n8python

This software is provided 'as-is', without any express or implied warranty. In
no event will the authors be held liable for any damages arising from the use of
this software.

Permission is granted to anyone to use this software for any purpose, including
commercial applications, and to alter it and redistribute it freely, subject to
the following restrictions:

1. The origin of this software must not be misrepresented; you must not claim
   that you wrote the original software. If you use this software in a product,
   an acknowledgment in the product documentation would be appreciated but is
   not required.

2. Altered source versions must be plainly marked as such, and must not be
   misrepresented as being the original software.

3. This notice may not be removed or altered from any source distribution.

*/
import{Pass as L}from"postprocessing";import*as h from"three";import*as H from"three";import{Pass as N}from"postprocessing";import*as _ from"three";import{Pass as Z}from"postprocessing";import*as d from"three";import{Pass as K}from"postprocessing";import*as r from"three";/*! Local alteration: the existing postprocessing bundle lacks KernelSize, so this file embeds its original constant. */var I={VERY_SMALL:0,SMALL:1,MEDIUM:2,LARGE:3,VERY_LARGE:4,HUGE:5},B=I,S=class extends H.Camera{updateProjectionMatrix(){}},W=`uniform sampler2D tInput;uniform vec2 resolution;uniform float bSigma;varying vec2 vUv;
#if (KSIZE_ENUM == 0)
#define KSIZE 2
#define MSIZE 5
const float kernel[MSIZE]=float[MSIZE](0.,0.24196934138575799,0.39894,0.24196934138575799,0.);
#elif (KSIZE_ENUM == 1)
#define KSIZE 3
#define MSIZE 7
const float kernel[MSIZE]=float[MSIZE](0.,0.39104045872899694,0.3969502784491287,0.39894,0.3969502784491287,0.39104045872899694,0.);
#elif (KSIZE_ENUM == 2)
#define KSIZE 4
#define MSIZE 9
const float kernel[MSIZE]=float[MSIZE](0.,0.3813856354024969,0.39104045872899694,0.3969502784491287,0.39894,0.3969502784491287,0.39104045872899694,0.3813856354024969,0.);
#elif (KSIZE_ENUM == 3)
#define KSIZE 5
#define MSIZE 11
const float kernel[MSIZE]=float[MSIZE](0.,0.03682680352274845,0.03813856354024969,0.039104045872899694,0.03969502784491287,0.039894,0.03969502784491287,0.039104045872899694,0.03813856354024969,0.03682680352274845,0.);
#elif (KSIZE_ENUM == 4)
#define KSIZE 6
#define MSIZE 13
const float kernel[MSIZE]=float[MSIZE](0.,0.035206331431709856,0.03682680352274845,0.03813856354024969,0.039104045872899694,0.03969502784491287,0.039894,0.03969502784491287,0.039104045872899694,0.03813856354024969,0.03682680352274845,0.035206331431709856,0.);
#elif (KSIZE_ENUM == 5)
#define KSIZE 7
#define MSIZE 15
const float kernel[MSIZE]=float[MSIZE](0.031225216,0.033322271,0.035206333,0.036826804,0.038138565,0.039104044,0.039695028,0.039894000,0.039695028,0.039104044,0.038138565,0.036826804,0.035206333,0.033322271,0.031225216);
#endif
float normpdf(in float x,in float sigma){return 0.39894*exp(-0.5*x*x/(sigma*sigma))/sigma;}void main(){ivec2 fragCoord=ivec2(vUv*resolution);vec4 centerSample=texelFetch(tInput,fragCoord,0);
#if defined(DEBUG_STEPS)
gl_FragColor=centerSample;
#else
float c=centerSample.r;float finalValue=0.;float bZ=1.0/normpdf(0.0,bSigma);float totalFactor=0.;for(int i=-KSIZE;i<=KSIZE;++i){for(int j=-KSIZE;j<=KSIZE;++j){float cc=texelFetch(tInput,fragCoord+ivec2(i,j),0).r;float factor=normpdf(cc-c,bSigma)*bZ*kernel[KSIZE+j]*kernel[KSIZE+i];totalFactor+=factor;finalValue+=factor*cc;}}gl_FragColor=vec4(vec3(finalValue/totalFactor),centerSample.a);
#endif
}`,A="varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",c=1,G=class extends _.ShaderMaterial{constructor(e){super({uniforms:{tInput:{value:e},resolution:{value:new _.Vector2(e.image.width*c,e.image.height*c)},bSigma:{value:0}},defines:{KSIZE_ENUM:I.SMALL},depthWrite:!1,depthTest:!1,vertexShader:A,fragmentShader:W})}},V=class extends N{constructor(e){super("BilateralFilterPass",void 0,new S),this.needsSwap=!1,this.material=new G(e),this.fullscreenMaterial=this.material}setSize(e,t){this.material.uniforms.resolution.value.set(e,t)}render(e,t,a,i,s){e.setRenderTarget(a),e.render(this.scene,this.camera)}updateUniforms(e){this.material.uniforms.bSigma.value=e.variance,this.material.defines.KSIZE_ENUM=e.kernelSize}updateDebugSteps(e){let t=this.material.defines.DEBUG_STEPS!==void 0;e&&!t?(this.material.defines.DEBUG_STEPS="",this.material.needsUpdate=!0):!e&&t&&(delete this.material.defines.DEBUG_STEPS,this.material.needsUpdate=!0)}dispose(){this.material.dispose(),super.dispose()}},O=`#include <common>
uniform sampler2D godrays;uniform sampler2D sceneDiffuse;uniform sampler2D sceneDepth;uniform vec2 resolution;uniform vec2 godraysResolution;uniform float near;uniform float far;uniform vec3 color;uniform bool gammaCorrection;varying vec2 vUv;
#define DITHERING
#include <dithering_pars_fragment>
float linearize_depth(float depth,float zNear,float zFar){
#if defined( USE_LOGDEPTHBUF ) || defined( USE_LOGARITHMIC_DEPTH_BUFFER )
float d=pow(2.0,depth*log2(far+1.0))-1.0;float a=far/(far-near);float b=far*near/(near-far);depth=a+b/d;
#elif defined( USE_REVERSED_DEPTH_BUFFER )
depth=1.0-depth;
#endif
return zNear*zFar/(zFar+depth*(zNear-zFar));}vec4 LinearTosRGB_(in vec4 value){return vec4(mix(pow(value.rgb,vec3(0.41666))*1.055-vec3(0.055),value.rgb*12.92,vec3(lessThanEqual(value.rgb,vec3(0.0031308)))),value.a);}void main(){float rawDepth=texture2D(sceneDepth,vUv).x;float correctDepth=linearize_depth(rawDepth,near,far);vec2 texelSize=1.0/godraysResolution;vec2 texelPos=vUv*godraysResolution-0.5;vec2 base=floor(texelPos);vec2 f=texelPos-base;float totalWeight=0.0;float totalIllum=0.0;for(int y=-JBU_EXTENT;y<=1+JBU_EXTENT;y++){for(int x=-JBU_EXTENT;x<=1+JBU_EXTENT;x++){vec2 sampleUv=(base+vec2(float(x),float(y))+0.5)*texelSize;vec4 data=texture2D(godrays,sampleUv);float sampleDepth=data.a;vec2 d=vec2(float(x),float(y))-f;float spatialW=exp(-dot(d,d)/(2.0*JBU_SPATIAL_SIGMA*JBU_SPATIAL_SIGMA));float depthDiff=(sampleDepth-correctDepth)/max(correctDepth,0.001);float depthW=exp(-0.5*depthDiff*depthDiff/(JBU_DEPTH_SIGMA*JBU_DEPTH_SIGMA));float w=spatialW*depthW;totalWeight+=w;totalIllum+=data.r*w;}}float bestChoice=totalWeight>0.0?totalIllum/totalWeight:0.0;vec4 diffuse=texture2D(sceneDiffuse,vUv);
#if defined(DEBUG_STEPS)
vec3 totalColor=vec3(0.0);float totalColorWeight=0.0;for(int y=-JBU_EXTENT;y<=1+JBU_EXTENT;y++){for(int x=-JBU_EXTENT;x<=1+JBU_EXTENT;x++){vec2 sampleUv=(base+vec2(float(x),float(y))+0.5)*texelSize;vec4 data=texture2D(godrays,sampleUv);float sampleDepth=data.a;vec2 d=vec2(float(x),float(y))-f;float spatialW=exp(-dot(d,d)/(2.0*JBU_SPATIAL_SIGMA*JBU_SPATIAL_SIGMA));float depthDiff=(sampleDepth-correctDepth)/max(correctDepth,0.001);float depthW=exp(-0.5*depthDiff*depthDiff/(JBU_DEPTH_SIGMA*JBU_DEPTH_SIGMA));float w=spatialW*depthW;totalColorWeight+=w;totalColor+=data.rgb*w;}}gl_FragColor=vec4(totalColorWeight>0.0?totalColor/totalColorWeight:vec3(0.0),diffuse.a);
#else
gl_FragColor=vec4(mix(diffuse.rgb,color,bestChoice),diffuse.a);
#endif
#include <dithering_fragment>
if(gammaCorrection){gl_FragColor=LinearTosRGB_(gl_FragColor);}}`,j=class extends d.ShaderMaterial{constructor({godrays:e,color:t,camera:a,gammaCorrection:i,upsampleQuality:s}){let o={godrays:{value:e},sceneDiffuse:{value:null},sceneDepth:{value:null},near:{value:.1},far:{value:1e3},color:{value:t},resolution:{value:new d.Vector2(1,1)},godraysResolution:{value:new d.Vector2(1,1)},gammaCorrection:{value:1}},l=s>=1?1:0,p=l===1?1:.5;super({name:"GodraysCompositorMaterial",uniforms:o,depthWrite:!1,depthTest:!1,fragmentShader:O,vertexShader:A,defines:{JBU_EXTENT:String(l),JBU_SPATIAL_SIGMA:p.toFixed(1),JBU_DEPTH_SIGMA:"0.02"}}),this.updateUniforms(t,i,a.near,a.far)}updateUniforms(e,t,a,i){this.uniforms.color.value=e,this.uniforms.near.value=a,this.uniforms.far.value=i,this.uniforms.gammaCorrection.value=t?1:0}setSize(e,t){this.uniforms.resolution.value.set(e,t)}setGodraysResolution(e,t){this.uniforms.godraysResolution.value.set(e,t)}},k=class extends Z{constructor(e){super("GodraysCompositorPass",void 0,new S),this.depthCopyTarget=null,this.fullscreenMaterial=new j(e),this.sceneCamera=e.camera}updateUniforms(e){this.fullscreenMaterial.updateUniforms(e.color,e.gammaCorrection,this.sceneCamera.near,this.sceneCamera.far)}updateDebugSteps(e){let t=this.fullscreenMaterial,a=t.defines.DEBUG_STEPS!==void 0;e&&!a?(t.defines.DEBUG_STEPS="",t.needsUpdate=!0):!e&&a&&(delete t.defines.DEBUG_STEPS,t.needsUpdate=!0)}updateUpsampleQuality(e){let t=this.fullscreenMaterial,a=e>=1?1:0,i=a===1?1:.5;t.defines.JBU_EXTENT!==String(a)&&(t.defines.JBU_EXTENT=String(a),t.defines.JBU_SPATIAL_SIGMA=i.toFixed(1),t.needsUpdate=!0)}maybeInitDepthCopyTarget(e,t){var a;(!this.depthCopyTarget||this.depthCopyTarget.width!==e||this.depthCopyTarget.height!==t)&&((a=this.depthCopyTarget)==null||a.dispose(),this.depthCopyTarget=new d.WebGLRenderTarget(e,t),this.depthCopyTarget.depthTexture=new d.DepthTexture(e,t,d.UnsignedIntType),this.depthCopyTarget.depthTexture.format=d.DepthFormat,this.depthCopyTarget.depthTexture.compareFunction=null,this.depthCopyTarget.depthTexture.minFilter=d.NearestFilter,this.depthCopyTarget.depthTexture.magFilter=d.NearestFilter)}blitDepthTexture(e,t){let a=e.getContext(),s=e.properties.get(t).__webglFramebuffer,o=e.properties.get(this.depthCopyTarget),l=o?.__webglFramebuffer;if(l||(e.setRenderTarget(this.depthCopyTarget),e.clear(),e.setRenderTarget(null),l=e.properties.get(this.depthCopyTarget).__webglFramebuffer),!s||!l)return;let p=t.width,f=t.height;a.bindFramebuffer(a.READ_FRAMEBUFFER,s),a.bindFramebuffer(a.DRAW_FRAMEBUFFER,l),a.blitFramebuffer(0,0,p,f,0,0,p,f,a.DEPTH_BUFFER_BIT,a.NEAREST),a.bindFramebuffer(a.READ_FRAMEBUFFER,null),a.bindFramebuffer(a.DRAW_FRAMEBUFFER,null)}render(e,t,a,i,s){this.fullscreenMaterial.uniforms.sceneDiffuse.value=t.texture;let o=this.fullscreenMaterial.uniforms.sceneDepth.value;o&&a&&a.depthTexture&&o===a.depthTexture&&(this.maybeInitDepthCopyTarget(a.width,a.height),this.blitDepthTexture(e,a),this.fullscreenMaterial.uniforms.sceneDepth.value=this.depthCopyTarget.depthTexture),e.setRenderTarget(a),e.render(this.scene,this.camera),this.fullscreenMaterial.uniforms.sceneDepth.value=o}setDepthTexture(e,t){if(t&&t!==d.BasicDepthPacking)throw new Error("Only BasicDepthPacking is supported");this.fullscreenMaterial.uniforms.sceneDepth.value=e}setSize(e,t){this.fullscreenMaterial.setSize(e,t)}setGodraysResolution(e,t){this.fullscreenMaterial.setGodraysResolution(e,t)}},J=`varying vec2 vUv;varying vec3 vWorldRay;uniform sampler2D sceneDepth;uniform vec3 lightPos;uniform vec3 cameraPos;uniform vec2 resolution;uniform mat4 cameraProjectionMatrixInv;uniform mat4 cameraMatrixWorld;
#if defined(USE_CUBE_SHADOW_SAMPLER)
uniform samplerCubeShadow shadowMap;
#elif defined(USE_CUBE_SHADOWMAP)
uniform samplerCube shadowMap;
#else
uniform sampler2D shadowMap;
#endif
uniform float texelSizeY;uniform float lightCameraNear;uniform float lightCameraFar;uniform float near;uniform float far;uniform float density;uniform float maxDensity;uniform float distanceAttenuation;uniform vec3[6]fNormals;uniform float[6]fConstants;uniform float raymarchSteps;uniform float raymarchStepSize;uniform float minSteps;uniform float maxSteps;uniform float shadowTexelWorldSize;uniform mat4 premultipliedLightCameraMatrix;
#include <packing>
float linearize_depth(float depth,float zNear,float zFar){
#if defined( USE_LOGDEPTHBUF ) || defined( USE_LOGARITHMIC_DEPTH_BUFFER )
float d=pow(2.0,depth*log2(zFar+1.0))-1.0;float a=zFar/(zFar-zNear);float b=zFar*zNear/(zNear-zFar);depth=a+b/d;
#elif defined( USE_REVERSED_DEPTH_BUFFER )
depth=1.0-depth;
#endif
return zNear*zFar/(zFar+depth*(zNear-zFar));}vec3 WorldPosFromDepth(float depth){
#if defined( USE_LOGDEPTHBUF ) || defined( USE_LOGARITHMIC_DEPTH_BUFFER )
float d=pow(2.0,depth*log2(far+1.0))-1.0;float a=far/(far-near);float b=far*near/(near-far);depth=a+b/d;
#endif
#if defined( USE_REVERSED_DEPTH_BUFFER )
float ndcZ=depth;
#else
float ndcZ=depth*2.0-1.0;
#endif
float invW=1.0/(cameraProjectionMatrixInv[2][3]*ndcZ+cameraProjectionMatrixInv[3][3]);return vWorldRay*invW+cameraMatrixWorld[3].xyz;}vec2 cubeToUV(vec3 v){vec3 absV=abs(v);float scaleToCube=1.0/max(absV.x,max(absV.y,absV.z));absV*=scaleToCube;v*=scaleToCube*(1.0-2.0*texelSizeY);vec2 planar=v.xy;float almostATexel=1.5*texelSizeY;float almostOne=1.0-almostATexel;if(absV.z>=almostOne){if(v.z>0.0)planar.x=4.0-v.x;}else if(absV.x>=almostOne){float signX=sign(v.x);planar.x=v.z*signX+2.0*signX;}else if(absV.y>=almostOne){float signY=sign(v.y);planar.x=v.x+2.0*signY+2.0;planar.y=v.z*signY-2.0;}return vec2(0.125,0.25)*planar+vec2(0.375,0.75);}vec3 projectToShadowMap(vec3 worldPos){vec4 lightSpacePos=premultipliedLightCameraMatrix*vec4(worldPos,1.0);lightSpacePos/=lightSpacePos.w;
#if defined( USE_REVERSED_DEPTH_BUFFER )
return vec3(lightSpacePos.xy*0.5+0.5,1.0-lightSpacePos.z);
#else
return lightSpacePos.xyz*0.5+0.5;
#endif
}vec2 inShadow(vec3 worldPos){
#if defined(USE_CUBE_SHADOWMAP)
vec3 lightToPos=worldPos-lightPos;vec3 absV=abs(lightToPos);float viewZ=max(absV.x,max(absV.y,absV.z));float dp=lightCameraFar*(viewZ-lightCameraNear)/(viewZ*(lightCameraFar-lightCameraNear));
#if defined(USE_CUBE_SHADOW_SAMPLER)
#if defined( USE_REVERSED_DEPTH_BUFFER )
dp=1.0-dp;
#endif
float lit=texture(shadowMap,vec4(lightToPos,dp));
#else
float depth=textureCube(shadowMap,lightToPos).r;
#if defined( USE_REVERSED_DEPTH_BUFFER )
depth=1.0-depth;
#endif
float lit=step(dp,depth);
#endif
return vec2(1.0-lit,length(lightToPos));
#else
#if defined(IS_POINT_LIGHT)
vec2 shadowMapUV=cubeToUV(normalize(worldPos-lightPos));
#elif defined(IS_DIRECTIONAL_LIGHT)
vec3 shadowMapUV=projectToShadowMap(worldPos);bool isOutsideShadowMap=shadowMapUV.x<0.0||shadowMapUV.x>1.0||shadowMapUV.y<0.0||shadowMapUV.y>1.0||shadowMapUV.z<0.0||shadowMapUV.z>1.0;if(isOutsideShadowMap){return vec2(1.0,0.0);}
#endif
vec4 packedDepth=texture2D(shadowMap,shadowMapUV.xy);
#if defined( USE_UNPACKED_DEPTH )
#if defined(IS_DIRECTIONAL_LIGHT)
float depth=packedDepth.x;
#else
float depth=1.-packedDepth.x;
#endif
#else
float depth=unpackRGBAToDepth(packedDepth);
#endif
#if defined( USE_REVERSED_DEPTH_BUFFER ) && defined( IS_DIRECTIONAL_LIGHT )
depth=1.0-depth;
#endif
depth=lightCameraNear+(lightCameraFar-lightCameraNear)*depth;
#if defined(IS_POINT_LIGHT)
float lightDist=distance(worldPos,lightPos);
#elif defined(IS_DIRECTIONAL_LIGHT)
float lightDist=(lightCameraNear+(lightCameraFar-lightCameraNear)*shadowMapUV.z);
#endif
float difference=lightDist-depth;return vec2(float(difference>0.0),lightDist);
#endif
}float sdPlane(vec3 p,vec3 n,float h){return dot(p,n)+h;}void main(){float depth=texture2D(sceneDepth,vUv).x;float linearDepth=linearize_depth(depth,near,far);vec3 worldPos=WorldPosFromDepth(depth);vec3 direction=normalize(worldPos-cameraPos);float distToTarget=distance(worldPos,cameraPos);float tEntry=0.0;float tExit=distToTarget;bool missed=false;for(int i=0;i<6;i++){float denom=dot(fNormals[i],direction);float dist=sdPlane(cameraPos,fNormals[i],fConstants[i]);if(abs(denom)<1e-6){if(dist>0.0){missed=true;break;}}else{float t=-dist/denom;if(denom<0.0){tEntry=max(tEntry,t);}else{tExit=min(tExit,t);}}}if(missed||tEntry>=tExit){gl_FragColor=vec4(0.0,0.0,0.0,linearDepth);return;}float startOffset=tEntry>0.0?0.001:0.0;vec3 startPos=cameraPos+(tEntry+startOffset)*direction;worldPos=cameraPos+tExit*direction;float illum=0.0;float rayLength=distance(startPos,worldPos);float densityFactor=rayLength*density;float baseSteps;if(raymarchStepSize>0.0){float effectiveStepSize=max(raymarchStepSize,shadowTexelWorldSize*0.5);baseSteps=clamp(rayLength/effectiveStepSize,minSteps,maxSteps);}else{baseSteps=raymarchSteps;}float noise=fract(52.9829189*fract(0.06711056*gl_FragCoord.x+0.00583715*gl_FragCoord.y));float samplesFloat=round(baseSteps+((baseSteps/8.0)+2.0)*noise);int samples=int(samplesFloat);float earlyOutThreshold=-log(1.0-maxDensity)*samplesFloat;int stepsTaken=samples;for(int i=0;i<samples;i++){vec3 samplePos=mix(startPos,worldPos,float(i)/samplesFloat);vec2 shadowInfo=inShadow(samplePos);float shadowAmount=1.0-shadowInfo.x;illum+=shadowAmount*densityFactor*pow(1.0-shadowInfo.y/lightCameraFar,distanceAttenuation);if(illum>earlyOutThreshold){stepsTaken=i+1;break;}}illum/=samplesFloat;
#if defined(DEBUG_STEPS)
float t=clamp(float(stepsTaken)/150.0,0.0,1.0);gl_FragColor=vec4(0.0,t,0.0,linearDepth);
#else
gl_FragColor=vec4(vec3(clamp(1.0-exp(-illum),0.0,maxDensity)),linearDepth);
#endif
}`,X="varying vec2 vUv;varying vec3 vWorldRay;uniform mat4 cameraProjectionMatrixInv;uniform mat4 cameraMatrixWorld;void main(){vec2 ndcXY=position.xy;vUv=ndcXY*0.5+0.5;vec3 viewRay=vec3(cameraProjectionMatrixInv[0][0]*ndcXY.x+cameraProjectionMatrixInv[3][0],cameraProjectionMatrixInv[1][1]*ndcXY.y+cameraProjectionMatrixInv[3][1],cameraProjectionMatrixInv[3][2]);vWorldRay=mat3(cameraMatrixWorld)*viewRay;gl_Position=vec4(ndcXY,1.0,1.0);}",Y=class extends r.ShaderMaterial{constructor(e){let t={density:{value:.0078125},maxDensity:{value:.5},distanceAttenuation:{value:2},sceneDepth:{value:null},lightPos:{value:new r.Vector3(0,0,0)},cameraPos:{value:new r.Vector3(0,0,0)},resolution:{value:new r.Vector2(1,1)},premultipliedLightCameraMatrix:{value:new r.Matrix4},cameraProjectionMatrixInv:{value:new r.Matrix4},cameraMatrixWorld:{value:new r.Matrix4},shadowMap:{value:null},texelSizeY:{value:1},lightCameraNear:{value:.1},lightCameraFar:{value:1e3},near:{value:.1},far:{value:1e3},fNormals:{value:v.map(()=>new r.Vector3)},fConstants:{value:v.map(()=>0)},raymarchSteps:{value:60},raymarchStepSize:{value:0},minSteps:{value:8},maxSteps:{value:125},shadowTexelWorldSize:{value:0}},a={};e instanceof r.PointLight||e.isPointLight?a.IS_POINT_LIGHT="":(e instanceof r.DirectionalLight||e.isDirectionalLight)&&(a.IS_DIRECTIONAL_LIGHT=""),+r.REVISION>=182&&(a.USE_UNPACKED_DEPTH=""),super({name:"GodraysMaterial",uniforms:t,depthWrite:!1,depthTest:!1,fragmentShader:J,vertexShader:X,defines:a})}},v=[new r.Vector3(1,0,0),new r.Vector3(-1,0,0),new r.Vector3(0,1,0),new r.Vector3(0,-1,0),new r.Vector3(0,0,1),new r.Vector3(0,0,-1)],Q=v.map(()=>new r.Plane),E=new r.Vector3,g=new r.Vector3,M=new r.Vector3,x=new r.Frustum,F=new r.Matrix4,q=class extends K{constructor(e,t){super("GodraysPass",void 0,new S),this.shadowMapSet=!1,this.lightWorldPos=new r.Vector3,this.needsDepthCopy=!1,this.depthCopyTarget=null,this.originalShadowMap=null,this.props=e,this.lastParams=t,this.material=new Y(e.light),this.updateUniforms(e,t),this.fullscreenMaterial=this.material}setSize(e,t){this.material.uniforms.resolution.value.set(e,t),this.material.uniforms.near.value=this.props.camera.near,this.material.uniforms.far.value=this.props.camera.far}render(e,t,a,i,s){var o;!this.shadowMapSet&&((o=this.props.light.shadow.map)!=null&&o.texture)&&(this.updateUniforms(this.props,this.lastParams),this.shadowMapSet=!0,this.checkForDepthCopy(e)),this.updateLightParams(this.props),this.needsDepthCopy&&this.originalShadowMap&&this.depthCopyTarget&&(this.copyDepthTexture(e),this.material.uniforms.shadowMap.value=this.depthCopyTarget.depthTexture),e.setRenderTarget(a),e.render(this.scene,this.camera),this.needsDepthCopy&&this.originalShadowMap&&(this.material.uniforms.shadowMap.value=this.originalShadowMap)}copyDepthTexture(e){let t=e.getContext(),a=this.props.light.shadow,s=e.properties.get(a.map).__webglFramebuffer,o=e.properties.get(this.depthCopyTarget),l=o?.__webglFramebuffer;if(l||(e.setRenderTarget(this.depthCopyTarget),e.clear(),e.setRenderTarget(null),l=e.properties.get(this.depthCopyTarget).__webglFramebuffer),!s||!l)return;let p=a.map.width,f=a.map.height;t.bindFramebuffer(t.READ_FRAMEBUFFER,s),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,l),t.blitFramebuffer(0,0,p,f,0,0,p,f,t.DEPTH_BUFFER_BIT,t.NEAREST),t.bindFramebuffer(t.READ_FRAMEBUFFER,null),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,null)}checkForDepthCopy(e){var t;let a=this.props.light;if(!(a instanceof r.DirectionalLight||a.isDirectionalLight||a instanceof r.SpotLight||a.isSpotLight)){this.needsDepthCopy=!1;return}let s=(t=a.shadow.map)==null?void 0:t.depthTexture;if(s&&s.compareFunction!==null){this.needsDepthCopy=!0,this.originalShadowMap=s;let l=a.shadow.mapSize;this.depthCopyTarget=new r.WebGLRenderTarget(l.x,l.y),this.depthCopyTarget.depthTexture=new r.DepthTexture(l.x,l.y,r.UnsignedIntType),this.depthCopyTarget.depthTexture.format=r.DepthFormat,this.depthCopyTarget.depthTexture.compareFunction=null,this.depthCopyTarget.depthTexture.minFilter=r.NearestFilter,this.depthCopyTarget.depthTexture.magFilter=r.NearestFilter}else this.needsDepthCopy=!1,this.originalShadowMap=null}setDepthTexture(e,t){if(this.material.uniforms.sceneDepth.value=e,t&&t!==r.BasicDepthPacking)throw new Error("Only BasicDepthPacking is supported")}computeEffectiveMaxDist(e,t){return t<=0?e:Math.min(e,e*(1-Math.pow(.005,1/t)))}updateLightParams({light:e}){e.getWorldPosition(this.lightWorldPos);let t=this.material.uniforms;if(t.premultipliedLightCameraMatrix.value.multiplyMatrices(e.shadow.camera.projectionMatrix,e.shadow.camera.matrixWorldInverse),e instanceof r.PointLight||e.isPointLight){let a=this.computeEffectiveMaxDist(t.lightCameraFar.value,t.distanceAttenuation.value);for(let i=0;i<v.length;i+=1){let s=v[i],o=Q[i];E.copy(e.position),E.addScaledVector(s,a),o.setFromNormalAndCoplanarPoint(s,E),t.fNormals.value[i].copy(o.normal),t.fConstants.value[i]=o.constant}t.shadowTexelWorldSize.value=2*t.lightCameraFar.value/e.shadow.mapSize.x}else if(e instanceof r.DirectionalLight||e.isDirectionalLight){let a=e.shadow.camera;F.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse),x.setFromProjectionMatrix(F,a.coordinateSystem,a.reversedDepth);let i=this.computeEffectiveMaxDist(t.lightCameraFar.value,t.distanceAttenuation.value);i<t.lightCameraFar.value&&(e.shadow.camera.getWorldDirection(g),e.shadow.camera.getWorldPosition(M),E.copy(M).addScaledVector(g,i),g.negate(),x.planes[4].setFromNormalAndCoplanarPoint(g,E));for(let s=0;s<6;s+=1){let o=x.planes[s];t.fNormals.value[s].copy(o.normal).multiplyScalar(-1),t.fConstants.value[s]=o.constant*-1}t.shadowTexelWorldSize.value=(a.right-a.left)/e.shadow.mapSize.x}}updateUniforms({light:e,camera:t},a){var i,s,o,l,p,f,T,R,y;let u=e.shadow;if(!u)throw new Error("Light used for godrays must have shadow");let m=(s=(i=u.map)==null?void 0:i.texture)!=null?s:null,P=(o=u.map)==null?void 0:o.depthTexture;P&&(e instanceof r.DirectionalLight||e.isDirectionalLight||P.isCubeDepthTexture)&&(m=P);let z=(p=(l=u.map)==null?void 0:l.height)!=null?p:1,D=!!m?.isCubeTexture;this.toggleDefine("USE_CUBE_SHADOWMAP",D),this.toggleDefine("USE_CUBE_SHADOW_SAMPLER",D&&m.compareFunction!=null);let n=this.material.uniforms;n.density.value=a.density,n.maxDensity.value=a.maxDensity,n.lightPos.value=this.lightWorldPos,n.cameraPos.value=t.position,n.cameraProjectionMatrixInv.value=t.projectionMatrixInverse,n.cameraMatrixWorld.value=t.matrixWorld,n.shadowMap.value=m,n.texelSizeY.value=1/(z*2),n.lightCameraNear.value=(f=u?.camera.near)!=null?f:.1,n.lightCameraFar.value=(T=u?.camera.far)!=null?T:1e3,n.near.value=t.near,n.far.value=t.far,n.distanceAttenuation.value=a.distanceAttenuation,n.raymarchSteps.value=a.raymarchSteps,a.adaptiveSteps?(n.raymarchStepSize.value=a.adaptiveSteps.stepSize,n.minSteps.value=(R=a.adaptiveSteps.minSteps)!=null?R:8,n.maxSteps.value=(y=a.adaptiveSteps.maxSteps)!=null?y:125):n.raymarchStepSize.value=0,this.toggleDefine("DEBUG_STEPS",!!a.debugSteps)}toggleDefine(e,t){t!==(this.material.defines[e]!==void 0)&&(t?this.material.defines[e]="":delete this.material.defines[e],this.material.needsUpdate=!0)}};var w={density:1/128,maxDensity:.5,distanceAttenuation:2,color:new h.Color(16777215),raymarchSteps:60,blur:!0,gammaCorrection:!0,resolutionScale:.5,upsampleQuality:1},C=e=>{var t;if("raymarchSteps"in e&&"adaptiveSteps"in e)throw new Error("Cannot specify both raymarchSteps and adaptiveSteps");return{...w,...e,color:new h.Color((t=e.color)!=null?t:w.color)}},b={variance:.1,kernelSize:B.SMALL},U=e=>typeof e=="boolean"?{...b}:{...b,...e},$=class extends L{constructor(e,t,a={}){super("GodraysPass",void 0,new S),this.depthTexture=null,this.depthPacking=null,this.lastWidth=1,this.lastHeight=1,this.godraysRenderTarget=new h.WebGLRenderTarget(1,1,{minFilter:h.NearestFilter,magFilter:h.NearestFilter,format:h.RGBAFormat,type:h.HalfFloatType,generateMipmaps:!1}),this.enableBlurPass=!0,this.blurPass=null,this.blurRenderTarget=null,this.props={light:e,camera:t};let i=C(a);this.lastParams=i,this.illumPass=new q(this.props,i),this.illumPass.needsDepthTexture=!0,this.compositorPass=new k({godrays:this.godraysRenderTarget.texture,color:i.color,camera:t,gammaCorrection:i.gammaCorrection,upsampleQuality:i.upsampleQuality}),this.compositorPass.needsDepthTexture=!0,this.needsDepthTexture=!0,this.setParams(a)}setParams(e){let t=this.lastParams.resolutionScale,a=C(e);if(this.lastParams=a,this.illumPass.updateUniforms(this.props,a),this.compositorPass.updateUniforms(a),this.compositorPass.updateUpsampleQuality(a.upsampleQuality),this.compositorPass.updateDebugSteps(!!a.debugSteps),a.resolutionScale!==t&&this.setSize(this.lastWidth,this.lastHeight),this.enableBlurPass=!!a.blur,a.blur&&this.blurPass){let i=U(a.blur);this.blurPass.material.defines.KSIZE_ENUM!==i.kernelSize&&(this.blurPass.dispose(),this.maybeInitBlur(this.godraysRenderTarget.texture)),this.blurPass.updateUniforms(i),this.blurPass.updateDebugSteps(!!a.debugSteps)}}maybeInitBlur(e){var t;if(!this.blurPass){this.blurPass=new V(e);let a=U(this.lastParams.blur);this.blurPass.updateUniforms(a),this.blurPass.updateDebugSteps(!!this.lastParams.debugSteps),this.depthTexture&&this.blurPass.setDepthTexture(this.depthTexture,(t=this.depthPacking)!=null?t:void 0)}this.blurRenderTarget||(this.blurRenderTarget=new h.WebGLRenderTarget(Math.ceil(this.godraysRenderTarget.width*c),Math.ceil(this.godraysRenderTarget.height*c),{minFilter:h.NearestFilter,magFilter:h.NearestFilter,format:h.RGBAFormat,type:h.HalfFloatType,generateMipmaps:!1}))}render(e,t,a,i,s){this.illumPass.render(e,t,this.godraysRenderTarget),this.enableBlurPass?(this.maybeInitBlur(this.godraysRenderTarget.texture),this.blurPass.render(e,this.godraysRenderTarget,this.blurRenderTarget),this.compositorPass.fullscreenMaterial.uniforms.godrays.value=this.blurRenderTarget.texture):this.compositorPass.fullscreenMaterial.uniforms.godrays.value=this.godraysRenderTarget.texture,this.compositorPass.render(e,t,this.renderToScreen?null:a)}setDepthTexture(e,t){this.illumPass.setDepthTexture(e,t),this.compositorPass.setDepthTexture(e,t),this.depthTexture=e,this.depthPacking=t}setSize(e,t){var a,i;this.lastWidth=e,this.lastHeight=t;let s=this.lastParams.resolutionScale,o=Math.ceil(e*s),l=Math.ceil(t*s);this.godraysRenderTarget.setSize(o,l),this.illumPass.setSize(o,l),this.compositorPass.setSize(e,t),this.compositorPass.setGodraysResolution(o,l),(a=this.blurPass)==null||a.setSize(o,l),(i=this.blurRenderTarget)==null||i.setSize(Math.ceil(o*c),Math.ceil(l*c))}dispose(){var e;this.godraysRenderTarget.dispose(),this.illumPass.dispose(),this.compositorPass.dispose(),(e=this.blurPass)==null||e.dispose(),super.dispose()}};export{$ as GodraysPass};
