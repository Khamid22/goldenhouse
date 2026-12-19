import * as T from 'three'
import {BlendFunction, BloomEffect, Effect, EffectPass, SMAAEffect, SMAAPreset,
 ToneMappingEffect, ToneMappingMode, VignetteEffect} from 'postprocessing'
import {N8AOPostPass} from 'n8ao'

// Drive the passes directly. The tour already resolves its multisampled
// beauty and depth, and supplies reflection and refraction at that pose.
export async function cameraFinish(renderer,scene,camera,rt,mobile){
 const type=rt.texture.type
 const ping=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
 ping.texture.name='Camera.Linear'
 const ao=new N8AOPostPass(scene,camera,2,2)
 ao.setQualityMode(mobile?'Performance':'Medium')
 Object.assign(ao.configuration,{
  halfRes:mobile&&renderer.extensions.has('EXT_color_buffer_float'),
  gammaCorrection:false,accumulate:false,depthMips:false,
  aoRadius:.246,distanceFalloff:.91,intensity:.68,biasOffset:.0012
 })
 ao.setDepthTexture(rt.depthTexture)
 // The bilateral filter for the large scale smooths away thin bevels,
 // feet and seat creases. In the N8AO resolve measure the residual
 // concavity at native resolution before applying its intensity and fog.
 // Use the stronger obscurance at each pixel, never their product.
 const resolve=ao.standardCompositerMaterial
 const interior=resolve.uniforms.interiorWeight={value:0}
 const contact=resolve.uniforms.contactGain={value:1}
 resolve.fragmentShader=resolve.fragmentShader
  .replace('#include <dithering_pars_fragment>',`#include <dithering_pars_fragment>
   uniform float interiorWeight,contactGain;
   float localVisibility(float depth){
    float z=linearize_depth(depth,near,far);
    float gain=interiorWeight*(1.-smoothstep(4.,6.,z));
    if(gain<=0.)return 1.;
    float pitch=2.*projectionMatrixInv[1][1]*z/resolution.y;
    float scale=z*z*(far-near)/(far*near);
    // Estimate the local slope on the same surface, ignoring the far
    // side of a step. Allow greater depth separation on grazing views.
    vec2 dx=vec2(1./resolution.x,0.),dy=vec2(0.,1./resolution.y);
    vec2 l=vec2(textureLod(sceneDepth,vUv-dx,0.).r,textureLod(sceneDepth,vUv-dy,0.).r);
    vec2 r=vec2(textureLod(sceneDepth,vUv+dx,0.).r,textureLod(sceneDepth,vUv+dy,0.).r);
    vec2 gradient=min(abs(depth-l),abs(depth-r))*(scale/pitch);
    float slope=smoothstep(.58,1.62,length(gradient));
    float reach=mix(.053,.223,slope);
    // Rotate the spiral with a static blue-noise angle to break rings.
    float angle=textureLod(blueNoise,gl_FragCoord.xy/128.,0.).r*.73;
    vec2 axis=vec2(cos(angle),sin(angle));
    float sum=0.;
    for(int i=0;i<24;i++){
     // Opposing taps at equal integer offsets cancel a tilted plane
     // because reciprocal depth varies linearly in screen space.
     float radius=.008+mix(.00159,.0038,slope)*float(i);
     vec2 stepPx=round(axis*max(1.,radius/pitch));
     vec2 uv=stepPx/resolution;
     float a=textureLod(sceneDepth,vUv+uv,0.).r;
     float b=textureLod(sceneDepth,vUv-uv,0.).r;
     vec2 h=(depth-vec2(a,b))*scale;
     float r2=dot(stepPx,stepPx)*pitch*pitch;
     float bend=dot(h,inversesqrt(h*h+r2));
     float separation=max(abs(h.x),abs(h.y));
     sum+=max(0.,bend-.027)*(1.-smoothstep(.52*reach,1.45*reach,separation));
     axis=mat2(.36237,.93203,-.93203,.36237)*axis;
    }
    float detail=.044*sum*contactGain;
    detail*=1.+.33*slope*(1.-smoothstep(.08,.54,detail));
    return 1.-gain*min(.665,detail);
   }`)
  .replace('pow(texel.r, intensity)','pow(min(texel.r,localVisibility(depth)), intensity)')

 const bloom=new BloomEffect({blendFunction:BlendFunction.ADD,luminanceThreshold:1.26,
  luminanceSmoothing:.45,intensity:.29,levels:5,radius:.64})
 // A bright wall or glint can also cross the threshold. Alpha carries the
 // visible fraction of a luminous surface through the lens pass.
 const bright=bloom.luminanceMaterial
 bright.fragmentShader=bright.fragmentShader.replace('gl_FragColor=texel*mask;',
  'gl_FragColor=vec4(texel.rgb*mask*texel.a,1.);')
 const tone=new ToneMappingEffect({mode:ToneMappingMode.AGX})
 const colour=new Effect('DisplayColour',`
  void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
   float y=luminance(inputColor.rgb);
   outputColor=vec4(max(vec3(0.),mix(vec3(y),inputColor.rgb,1.185)),1.);
  }`,{blendFunction:BlendFunction.SRC})
 const vignette=new VignetteEffect({eskil:true,offset:.37,darkness:1,blendFunction:BlendFunction.SRC})
 const film=new EffectPass(camera,bloom,tone,colour,vignette)
 const low=new EffectPass(camera,tone,colour,vignette)
 for(const pass of [film,low]){
  pass.initialize(renderer,false,type)
  pass.fullscreenMaterial.encodeOutput=false
 }
 const smaa=new SMAAEffect({preset:SMAAPreset.HIGH})
 await new Promise(resolve=>smaa.addEventListener('load',resolve))
 const edges=new EffectPass(camera,smaa)
 edges.renderToScreen=true
 edges.initialize(renderer,false,type)
 edges.setDepthTexture(rt.depthTexture)
 let active
 function shade(eco,suite){
  const w=rt.width,h=rt.height,mode=eco?low:film
  if(mode!==active||ping.width!==w||ping.height!==h){
   ping.setSize(w,h)
   active=mode
   active.setSize(w,h)
   edges.setSize(w,h)
   if(!eco)ao.setSize(w,h)
  }
  if(eco)return rt.texture
  interior.value=scene.userData.air.entry
  // Match the stronger short-range contacts on the repeated floor.
  // Only one AO compositor is used, including for the lightmapped suite.
  contact.value=1+interior.value*((suite?.041/.037:.046/.03)-1)
  ao.render(renderer,rt,ping)
  return ping.texture
 }
 function display(linear,dt){
  active.render(renderer,ping,linear,dt)
  edges.render(renderer,linear,null,dt)
 }
 return {shade,display,ping}
}
