// Pele e roupa do cavaleiro. Os rivais usam a mesma textura, com camisa e calça tingidas por cor no shader.
import * as T from 'three';

export function criarRoupa({ cor, normal, aspero, env }) {
  for (const t of [cor, normal, aspero]) { t.flipY = false; t.anisotropy = 4; } cor.colorSpace = T.SRGBColorSpace;
  return (traje) => {
    const m = new T.MeshStandardMaterial({ map: cor, normalMap: normal, roughnessMap: aspero, roughness: 1, metalness: 0, envMap: env, envMapIntensity: 0.55 }); if (!traje) return m;
    const u = { cCamisa: { value: new T.Color(traje[0]) }, cCalca: { value: new T.Color(traje[1]) }, cPele: { value: new T.Color(traje[3] ?? 0xffffff) } };
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = 'varying float vAlt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlt=position.y;'); s.fragmentShader = 'uniform vec3 cCamisa,cCalca,cPele; varying float vAlt;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c=diffuseColor.rgb; float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/max(mx,.001),lu=dot(c,vec3(.3,.6,.1)); float az=smoothstep(-.004,.025,c.b-c.r),br=(1.-smoothstep(.10,.24,sat))*smoothstep(.10,.26,lu)*(1.-az);
        diffuseColor.rgb=mix(mix(c*cPele,cCamisa*lu*1.9,br),cCalca*lu*7.,az); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.024,.011)*(.5+lu),step(vAlt,.30)*max(br,step(vAlt,.09))); }`); };
    m.customProgramCacheKey = () => 'traje'; return m;
  };
}
