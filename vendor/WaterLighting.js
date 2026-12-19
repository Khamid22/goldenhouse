// Three.js r180 · examples/jsm/objects/Water.js · MIT · see LICENSE
// The flat water shader's light model, with a local world-space sun.
export const waterLighting = `
void sunLight(const vec3 solar, const vec3 surfaceNormal, const vec3 eyeDirection, float shiny, float spec, float diffuse, inout vec3 diffuseColor, inout vec3 specularColor ) {
     vec3 reflection = normalize( reflect( -sunVec, surfaceNormal ) );
     float direction = max( 0.0, dot( eyeDirection, reflection ) );
     specularColor += pow( direction, shiny ) * solar * spec;
     diffuseColor += max( dot( sunVec, surfaceNormal ), 0.0 ) * solar * diffuse;
    }

float fresnelWater(vec3 eyeDirection,vec3 surfaceNormal) {
 float theta = clamp(dot(eyeDirection, surfaceNormal),0.,1.);
 float rf0 = 0.0204;
 return rf0 + (1.0 - rf0) * pow(1.0-theta,5.0);
}
`
