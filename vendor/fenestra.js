/*! Local adaptation, bundled from three-fenestra 0.3.0. See NOTICES.txt for copyrights and licences. */
import{MeshStandardMaterial as m,Vector2 as c,Color as s,Vector3 as f}from"three";var d=`
  float imHash(vec3 p, float seed) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3) + seed);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  vec3 imWindowEmissive(vec3 windowId, float litRatio, vec3 warm, vec3 cool,
                        float coolChance, vec2 bright, vec3 dim) {
    float hLit    = imHash(windowId, 3.71);
    float hTone   = imHash(windowId, 9.27);
    float hBright = imHash(windowId, 5.43);
    if (hLit >= litRatio) return dim;
    vec3 tone = mix(warm, cool, step(1.0 - coolChance, hTone));
    return tone * (bright.x + bright.y * hBright);
  }

  vec2 imAtlasUV(vec2 cellUV, vec3 windowId, float cols, float rows, float seed) {
    float total = cols * rows;
    float idx   = floor(imHash(windowId, seed) * total);
    float col   = mod(idx, cols);
    float row   = floor(idx / cols);
    vec2 cellSize   = vec2(1.0 / cols, 1.0 / rows);
    vec2 inset      = cellSize * 0.001;
    vec2 cellOrigin = vec2(col * cellSize.x, 1.0 - (row + 1.0) * cellSize.y) + inset;
    return cellOrigin + clamp(cellUV, 0.0, 1.0) * (cellSize - 2.0 * inset);
  }

  vec2 imRoomBoxUV(vec3 camLocal, vec2 localXY, float depth, float backScale) {
    vec3 origin = vec3(localXY, 0.0);
    vec3 dir    = normalize(origin - camLocal);
    vec3 invDir = 1.0 / dir;
    vec3 tNear  = (vec3(-0.5, -0.5, -depth) - origin) * invDir;
    vec3 tFar   = (vec3(0.5, 0.5, 0.0) - origin) * invDir;
    vec3 tMax   = max(tNear, tFar);
    float t     = min(min(tMax.x, tMax.y), tMax.z);
    vec3 hit    = origin + dir * t;
    float bs      = clamp(backScale, 0.05, 0.999);
    float camDist = bs * depth / (1.0 - bs);
    float scale   = camDist / (camDist - hit.z);
    return hit.xy * scale + 0.5;
  }
`,h=`
  varying vec2 vInteriorLocalXY;
  varying vec3 vInteriorCameraLocal;
  varying vec3 vImWindowId;
  varying float vImLod;
  varying float vImFade;
  uniform vec2 uPlaneSize;
  uniform vec3 uWindowId;
  uniform float uLod;
  #ifdef IM_INSTANCED
    // one InstancedMesh = thousands of windows in a single draw call;
    // per-window identity/LOD/fade live in instanced attributes
    attribute vec3 instanceWindowId;
    attribute float instanceLod;
    attribute float instanceFade;
  #endif
`,v=`
  vInteriorLocalXY = position.xy / uPlaneSize;
  #ifdef IM_INSTANCED
    mat4 _imModel = modelMatrix * instanceMatrix;
    vImWindowId = instanceWindowId;
    vImLod = instanceLod;
    vImFade = instanceFade;
  #else
    mat4 _imModel = modelMatrix;
    vImWindowId = uWindowId;
    vImLod = uLod;
    vImFade = 1.0;
  #endif
  vec3 _imCamLocal = (inverse(_imModel) * vec4(cameraPosition, 1.0)).xyz;
  vInteriorCameraLocal = vec3(
    _imCamLocal.xy / uPlaneSize,
    _imCamLocal.z / max(uPlaneSize.x, uPlaneSize.y)
  );
`,g=`
  varying vec2 vInteriorLocalXY;
  varying vec3 vInteriorCameraLocal;
  varying vec3 vImWindowId;
  varying float vImLod;
  varying float vImFade;

  uniform sampler2D uBackAtlas;
  uniform float uBackAtlasCols;
  uniform float uBackAtlasRows;
  uniform float uDepth;
  uniform float uBackScale;
  uniform vec3  uWindowId;
  uniform vec3  uInteriorEmissive;
  uniform float uFrontTransmission;
  uniform float uFrontAlphaBoost;
  uniform float uGlassThickness;
  uniform float uRefractionStrength;
  uniform float uGlassDirtStrength;
  uniform float uGlassFresnelStrength;
  uniform vec3  uGlassFresnelColor;
  uniform float uGlassSmudgeStrength;

  // Front cols/rows are always declared (cheap floats); samplers are gated by #define.
  uniform float uFrontAtlasCols;
  uniform float uFrontAtlasRows;
  #ifdef HAS_FRONT_ATLAS
    uniform sampler2D uFrontAtlas;
  #endif
  #ifdef HAS_FRONT_NORMAL
    uniform sampler2D uFrontNormalAtlas;
    uniform float uFrontNormalScale;
  #endif
  #ifdef HAS_FRONT_ROUGHNESS
    uniform sampler2D uFrontRoughnessAtlas;
  #endif
  #ifdef HAS_FRONT_METALNESS
    uniform sampler2D uFrontMetalnessAtlas;
  #endif
  #ifdef HAS_GLASS_DIRT
    uniform sampler2D uGlassDirtMap;
  #endif

  // LOD blend: 1 = full interior mapping + glass effects, 0 = flat impostor
  // (the back cell sampled straight onto the plane, no parallax/fresnel/
  // refraction). Drive by camera distance to crossfade against a cheap
  // far-LOD shader that samples the same atlas cell flat.
  uniform float uLod;

  // Optional GPU-side per-window emissive variation (lit/unlit, warm/cool,
  // brightness jitter) derived from uWindowId so an impostor shader can
  // reproduce the exact same look from the same id. Hash seeds are part of
  // the public contract: lit = 3.71, tone = 9.27, brightness = 5.43.
  uniform float uVarEnabled;
  uniform float uVarLitRatio;
  uniform vec3  uVarWarm;
  uniform vec3  uVarCool;
  uniform float uVarCoolChance;
  uniform vec2  uVarBright; // (min, range)
  uniform vec3  uVarDim;

  // thin varying-bound wrappers over the public glslCore (injected above by
  // InteriorMappingMaterial) \u2014 one implementation, every consumer
  float _imHash(vec3 p, float seed) { return imHash(p, seed); }

  vec3 _imWindowEmissive() {
    if (uVarEnabled < 0.5) return uInteriorEmissive;
    return imWindowEmissive(vImWindowId, uVarLitRatio, uVarWarm, uVarCool,
                            uVarCoolChance, uVarBright, uVarDim);
  }

  vec2 _imAtlasUV(vec2 cellUV, float cols, float rows, float seed) {
    return imAtlasUV(cellUV, vImWindowId, cols, rows, seed);
  }

  vec2 _imFrontUVAt(vec2 localXY) {
    return _imAtlasUV(localXY + 0.5, uFrontAtlasCols, uFrontAtlasRows, 7.13);
  }
  vec2 _imFrontUV() { return _imFrontUVAt(vInteriorLocalXY); }

  // Parallax-shift the local-XY where we sample the front overlay so it appears
  // to sit on the INSIDE face of a thin glass pane of thickness uGlassThickness.
  // Without this the overlay reads like a sticker glued to the outside.
  vec2 _imFrontShiftedXY() {
    vec3 origin = vec3(vInteriorLocalXY, 0.0);
    vec3 dir    = normalize(origin - vInteriorCameraLocal);
    // dir.z is negative when camera is in front of the plane (its expected case).
    // Step along the ray to depth -uGlassThickness.
    float dz = dir.z;
    float safe = (abs(dz) < 0.05) ? 0.05 * sign(dz + 1e-6) : dz;
    return vInteriorLocalXY + dir.xy * (-uGlassThickness * vImLod / safe);
  }

  vec3 _imInteriorRGB(vec2 refractOffset) {
    vec2 cellUV = imRoomBoxUV(vInteriorCameraLocal, vInteriorLocalXY, uDepth, uBackScale) + refractOffset;
    // uLod = 0 collapses the room to a flat cell sample (LOD impostor match)
    cellUV = mix(vInteriorLocalXY + 0.5, cellUV, vImLod);
    vec2 atlasUV = _imAtlasUV(cellUV, uBackAtlasCols, uBackAtlasRows, 0.0);
    return texture2D(uBackAtlas, atlasUV).rgb;
  }
`,p=`
  // Sample dirt once and reuse for refraction perturbation + roughness modulation.
  vec2 _imRefractOffset = vec2(0.0);
  float _imDirt = 0.0;
  #ifdef HAS_GLASS_DIRT
    vec3 _imDirtSample = texture2D(uGlassDirtMap, _imFrontUV()).rgb;
    _imDirt = _imDirtSample.r;
    _imRefractOffset = (_imDirtSample.rg - 0.5) * uRefractionStrength;
  #endif

  vec3 _imInterior = _imInteriorRGB(_imRefractOffset);
  float _imFrontA  = 0.0;

  #ifdef HAS_FRONT_ATLAS
    // Sample the overlay at the parallax-shifted XY so it reads as INSIDE the glass.
    vec4 _imFront = texture2D(uFrontAtlas, _imFrontUVAt(_imFrontShiftedXY()));
    // alphaBoost > 1 makes semi-transparent pixels read as more opaque (pow with 1/boost
    // is a gamma-like curve on alpha). Useful for night mode with sheer curtain textures
    // that would otherwise leak a lot of interior light.
    _imFrontA = pow(clamp(_imFront.a, 0.0, 1.0), 1.0 / max(uFrontAlphaBoost, 0.001));
    diffuseColor.rgb *= _imFront.rgb * _imFrontA;
  #else
    diffuseColor.rgb = vec3(0.0);
  #endif

  diffuseColor.a = 1.0;

  // Interior light transmission through the front layer. Where front alpha = 0 (glass),
  // the interior passes through unchanged. Where alpha = 1 (curtain), a fraction
  // (uFrontTransmission) of the interior bleeds through, tinted by the front color \u2014
  // so a red curtain glows red against a lit room.
  vec3 _imLitRoom = _imInterior * _imWindowEmissive();
  #ifdef HAS_FRONT_ATLAS
    vec3  _imTransmitTint = mix(_imFront.rgb, vec3(1.0), 1.0 - _imFrontA);
    float _imTransmitAmt  = mix(uFrontTransmission, 1.0, 1.0 - _imFrontA);
    vec3 _imInteriorEmissive = _imLitRoom * _imTransmitTint * _imTransmitAmt;
  #else
    vec3 _imInteriorEmissive = _imLitRoom;
  #endif
`,S=`
  float roughnessFactor = roughness;
  #ifdef HAS_FRONT_ROUGHNESS
    roughnessFactor *= texture2D(uFrontRoughnessAtlas, _imFrontUV()).g;
  #endif
  #ifdef HAS_GLASS_DIRT
    // Dirt only roughens the glass area (where the front overlay alpha is ~0).
    // Centered noise around 0.5; positive contribution raises roughness, negative lowers.
    float _imGlassMask = 1.0 - _imFrontA;
    roughnessFactor += (_imDirt - 0.5) * uGlassDirtStrength * _imGlassMask;
    roughnessFactor = clamp(roughnessFactor, 0.0, 1.0);
  #endif
`,_=`
  float metalnessFactor = metalness;
  #ifdef HAS_FRONT_METALNESS
    metalnessFactor *= texture2D(uFrontMetalnessAtlas, _imFrontUV()).b;
  #endif
`,A=`
  #ifdef HAS_FRONT_NORMAL
    vec3 _imNTex = texture2D(uFrontNormalAtlas, _imFrontUV()).xyz * 2.0 - 1.0;
    _imNTex.xy *= uFrontNormalScale;
    vec3 _imN = normalize(normal);
    vec3 _imT = normalize(vec3(1.0, 0.0, 0.0) - dot(vec3(1.0, 0.0, 0.0), _imN) * _imN);
    vec3 _imB = cross(_imN, _imT);
    normal = normalize(mat3(_imT, _imB, _imN) * _imNTex);
  #endif
`,F=`
  gl_FragColor.rgb += _imInteriorEmissive;
  gl_FragColor.a *= vImFade; // per-instance LOD fade (1.0 unless instanced)

  // \u2500\u2500 Glass surface pass \u2500\u2500
  // Compositing model now: bottom = interior (already added above), top = a
  // visible glass surface layer that exists only where _imFrontA is ~0.
  // Two cues sell the surface: (1) Schlick fresnel sheen so the pane catches
  // sky/light at grazing angles, (2) the dirt noise becomes a faint additive
  // smudge so you literally see particles ON the glass in front of the room.
  float _imGlassSurfaceMask = 1.0 - _imFrontA;
  vec3 _imViewLocal = normalize(vInteriorCameraLocal - vec3(vInteriorLocalXY, 0.0));
  float _imNdotV   = clamp(_imViewLocal.z, 0.0, 1.0);
  float _imFresnel = pow(1.0 - _imNdotV, 5.0) * vImLod; // glass cues fade out with LOD
  gl_FragColor.rgb += uGlassFresnelColor * uGlassFresnelStrength * _imFresnel * _imGlassSurfaceMask;

  #ifdef HAS_GLASS_DIRT
    // Subtle bright dust/smudges sitting on the glass. View-angle weighted so
    // they catch most at grazing \u2014 same way real grime reads on a window.
    float _imSmudge = max(_imDirt - 0.45, 0.0) * (0.35 + 0.65 * _imFresnel);
    gl_FragColor.rgb += vec3(_imSmudge) * uGlassSmudgeStrength * _imGlassSurfaceMask * vImLod;
  #endif
`,l=class extends m{constructor(e){let{backAtlas:a,planeSize:i,windowId:n,...u}=e,t={...u};delete t.backAtlasCols,delete t.backAtlasRows,delete t.depth,delete t.backScale,delete t.frontAtlas,delete t.frontAtlasCols,delete t.frontAtlasRows,delete t.frontNormalAtlas,delete t.frontNormalScale,delete t.frontRoughnessAtlas,delete t.frontMetalnessAtlas,delete t.interiorEmissive,delete t.frontTransmission,delete t.frontAlphaBoost,delete t.glassThickness,delete t.refractionStrength,delete t.glassDirtMap,delete t.glassDirtStrength,delete t.glassFresnelStrength,delete t.glassFresnelColor,delete t.glassSmudgeStrength,delete t.lod,delete t.emissiveVariation,delete t.instanced,super(t),this.isInteriorMappingMaterial=!0,this._instanced=!1,this.onBeforeCompile=(o,I)=>{Object.assign(o.uniforms,this.interiorUniforms),o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
${h}`).replace("#include <begin_vertex>",`#include <begin_vertex>
${v}`),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
${d}
${g}`).replace("#include <map_fragment>",p).replace("#include <roughnessmap_fragment>",S).replace("#include <metalnessmap_fragment>",_).replace("#include <normal_fragment_maps>",A).replace("#include <tonemapping_fragment>",`${F}
#include <tonemapping_fragment>`)},this._instanced=e.instanced??!1;let r=e.emissiveVariation;this.interiorUniforms={uBackAtlas:{value:a},uBackAtlasCols:{value:e.backAtlasCols??4},uBackAtlasRows:{value:e.backAtlasRows??4},uDepth:{value:e.depth??1},uBackScale:{value:e.backScale??.66},uPlaneSize:{value:i.clone()},uWindowId:{value:(n??new f).clone()},uInteriorEmissive:{value:(e.interiorEmissive??new s(1,1,1)).clone()},uFrontTransmission:{value:e.frontTransmission??.25},uFrontAlphaBoost:{value:e.frontAlphaBoost??1},uFrontAtlas:{value:e.frontAtlas??null},uFrontAtlasCols:{value:e.frontAtlasCols??1},uFrontAtlasRows:{value:e.frontAtlasRows??1},uFrontNormalAtlas:{value:e.frontNormalAtlas??null},uFrontNormalScale:{value:e.frontNormalScale??1},uFrontRoughnessAtlas:{value:e.frontRoughnessAtlas??null},uFrontMetalnessAtlas:{value:e.frontMetalnessAtlas??null},uGlassThickness:{value:e.glassThickness??0},uRefractionStrength:{value:e.refractionStrength??0},uGlassDirtMap:{value:e.glassDirtMap??null},uGlassDirtStrength:{value:e.glassDirtStrength??.35},uGlassFresnelStrength:{value:e.glassFresnelStrength??0},uGlassFresnelColor:{value:(e.glassFresnelColor??new s(.85,.92,1)).clone()},uGlassSmudgeStrength:{value:e.glassSmudgeStrength??0},uLod:{value:e.lod??1},uVarEnabled:{value:r?1:0},uVarLitRatio:{value:r?.litRatio??.5},uVarWarm:{value:(r?.warm??new s(1.7,1.35,.95)).clone()},uVarCool:{value:(r?.cool??new s(.9,1.15,1.5)).clone()},uVarCoolChance:{value:r?.coolChance??.22},uVarBright:{value:new c(r?.brightMin??.3,r?.brightRange??.35)},uVarDim:{value:(r?.dim??new s(.07,.08,.1)).clone()}},this.applyDefines()}setBackAtlas(e){this.interiorUniforms.uBackAtlas.value=e}setEmissiveVariation(e){let a=this.interiorUniforms;a.uVarEnabled.value=e?1:0,e&&(e.litRatio!==void 0&&(a.uVarLitRatio.value=e.litRatio),e.warm&&a.uVarWarm.value.copy(e.warm),e.cool&&a.uVarCool.value.copy(e.cool),e.coolChance!==void 0&&(a.uVarCoolChance.value=e.coolChance),e.brightMin!==void 0&&(a.uVarBright.value.x=e.brightMin),e.brightRange!==void 0&&(a.uVarBright.value.y=e.brightRange),e.dim&&a.uVarDim.value.copy(e.dim))}setFrontAtlas(e,a=1,i=1){this.interiorUniforms.uFrontAtlas.value=e,this.interiorUniforms.uFrontAtlasCols.value=a,this.interiorUniforms.uFrontAtlasRows.value=i,this.applyDefines()}setFrontNormalAtlas(e,a=1){this.interiorUniforms.uFrontNormalAtlas.value=e,this.interiorUniforms.uFrontNormalScale.value=a,this.applyDefines()}setFrontRoughnessAtlas(e){this.interiorUniforms.uFrontRoughnessAtlas.value=e,this.applyDefines()}setFrontMetalnessAtlas(e){this.interiorUniforms.uFrontMetalnessAtlas.value=e,this.applyDefines()}setGlassDirtMap(e){this.interiorUniforms.uGlassDirtMap.value=e,this.applyDefines()}applyDefines(){this.defines=this.defines??{};let e=this.interiorUniforms,a=(i,n)=>{n?this.defines[i]="":delete this.defines[i]};a("HAS_FRONT_ATLAS",!!e.uFrontAtlas.value),a("HAS_FRONT_NORMAL",!!e.uFrontNormalAtlas.value),a("HAS_FRONT_ROUGHNESS",!!e.uFrontRoughnessAtlas.value),a("HAS_FRONT_METALNESS",!!e.uFrontMetalnessAtlas.value),a("HAS_GLASS_DIRT",!!e.uGlassDirtMap.value),a("IM_INSTANCED",this._instanced),this.needsUpdate=!0}get depth(){return this.interiorUniforms.uDepth.value}set depth(e){this.interiorUniforms.uDepth.value=e}get backScale(){return this.interiorUniforms.uBackScale.value}set backScale(e){this.interiorUniforms.uBackScale.value=e}get interiorEmissive(){return this.interiorUniforms.uInteriorEmissive.value}set interiorEmissive(e){this.interiorUniforms.uInteriorEmissive.value.copy(e)}get frontTransmission(){return this.interiorUniforms.uFrontTransmission.value}set frontTransmission(e){this.interiorUniforms.uFrontTransmission.value=e}get frontAlphaBoost(){return this.interiorUniforms.uFrontAlphaBoost.value}set frontAlphaBoost(e){this.interiorUniforms.uFrontAlphaBoost.value=e}get glassThickness(){return this.interiorUniforms.uGlassThickness.value}set glassThickness(e){this.interiorUniforms.uGlassThickness.value=e}get refractionStrength(){return this.interiorUniforms.uRefractionStrength.value}set refractionStrength(e){this.interiorUniforms.uRefractionStrength.value=e}get glassDirtStrength(){return this.interiorUniforms.uGlassDirtStrength.value}set glassDirtStrength(e){this.interiorUniforms.uGlassDirtStrength.value=e}get glassFresnelStrength(){return this.interiorUniforms.uGlassFresnelStrength.value}set glassFresnelStrength(e){this.interiorUniforms.uGlassFresnelStrength.value=e}get glassFresnelColor(){return this.interiorUniforms.uGlassFresnelColor.value}set glassFresnelColor(e){this.interiorUniforms.uGlassFresnelColor.value.copy(e)}get glassSmudgeStrength(){return this.interiorUniforms.uGlassSmudgeStrength.value}set glassSmudgeStrength(e){this.interiorUniforms.uGlassSmudgeStrength.value=e}get lod(){return this.interiorUniforms.uLod.value}set lod(e){this.interiorUniforms.uLod.value=e}};export{l as InteriorMappingMaterial};
