import * as T from 'three'

const maps=new Map(),loader=new T.TextureLoader()
function textura(nome,escala,cor=false){
 const id=nome+'-'+escala
 if(maps.has(id))return maps.get(id)
 const t=loader.load('fotos/materiais/'+nome+'.webp')
 if(cor)t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.repeat.setScalar(escala)
 t.anisotropy=4
 maps.set(id,t)
 return t
}
export const tempo={value:0}
const manchas=textura('varzea',1)
const baseUV=`
 vec3 pCedro = position;
 vec3 nCedro = normal;
 #ifdef USE_INSTANCING
  pCedro = (instanceMatrix*vec4(position,1.)).xyz;
  nCedro = normalize(mat3(instanceMatrix)*normal);
 #endif
 vCedro = (modelMatrix*vec4(pCedro,1.)).xyz;
`
const projecao=`
 vec3 normalCedro=abs(normalize(mat3(modelMatrix)*nCedro));
 vec2 tCedro=normalCedro.y>.62 ? vCedro.xz : (normalCedro.x>.65?vCedro.zy:vCedro.xy);
 vec2 uvCedro=(mapTransform*vec3(tCedro,1.)).xy;
 vMapUv=uvCedro;
 vNormalMapUv=uvCedro;
 vRoughnessMapUv=uvCedro;
 vAoMapUv=uvCedro;
`
const efeitos={
 'grass-main':`
  vec3 capim=texture2D(map,vMapUv).rgb;
  vec3 seco=texture2D(cedroNoise,vCedro.xz*.037).rgb;
  float verde=clamp(.46+capim.g*6.1,.32,1.66);
  float barro=smoothstep(.47,.84,seco.r*.65+seco.g*.35);
  float nuvem=smoothstep(.29,.78,texture2D(cedroNoise,vCedro.xz*.005+vec2(.0014,.00048)*cedroTime).r);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.225,.089),barro*.62)
    *verde*(.69+.61*seco.b)*(.82+.31*nuvem);
 `,
 'areal':`
  vec3 sal=texture2D(cedroNoise,vCedro.zx*.033).rgb;
  float trilho=sin(vCedro.x*8.2+3.1*sal.g+sin(vCedro.z*.31));
  diffuseColor.rgb*=(.7+.56*sal.r+.045*trilho)*vec3(1.,.90+.18*sal.b,.82+.34*sal.g);
 `,
 'concrete-pavement':`
  vec3 terra=texture2D(cedroNoise,vCedro.xz*.087).rgb;
  float risco=abs(abs(vCedro.x)-.87+.055*terra.b);
  float via=(1.-smoothstep(.08,.29,risco))*smoothstep(9.,13.,vCedro.z);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.74,.63,.51),terra.r*.75+via*.75);
 `,
 'barro':`
  vec3 lodo=texture2D(cedroNoise,(vCedro.xz+.18*vCedro.y)*.081).rgb;
  diffuseColor.rgb*=vec3(.77+.42*lodo.r,.68+.61*lodo.g,.61+.72*lodo.g);
 `,
 geral:`
  float po=texture2D(cedroNoise,(vCedro.xy+vCedro.z*.72)*.27).g;
  diffuseColor.rgb*=mix(vec3(.53,.4,.29),vec3(1.),smoothstep(-.1,.56+po*.42,vCedro.y))*(.81+po*.35);
 `
}
export function superficie(nome,escala,tom,forca=.55,mundo=false){
 const orm=textura(nome+'-orm',escala)
 const m=new T.MeshStandardMaterial({color:tom,map:textura(nome,escala,true),normalMap:textura(nome+'-normal',escala),
  normalScale:new T.Vector2(forca,forca),roughnessMap:orm,aoMap:orm,aoMapIntensity:.71,roughness:1})
 m.name=nome
 m.customProgramCacheKey=()=>nome+':'+mundo
 m.onBeforeCompile=s=>{
  s.uniforms.cedroNoise={value:manchas}
  s.uniforms.cedroTime=tempo
  s.vertexShader='varying vec3 vCedro;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n'+baseUV+(mundo?projecao:''))
  s.fragmentShader='uniform sampler2D cedroNoise; uniform float cedroTime; varying vec3 vCedro;\n'+s.fragmentShader.replace('#include <map_fragment>',(nome==='grass-main'?'':'#include <map_fragment>\n')+(efeitos[nome]||efeitos.geral))
 }
 return m
}
export function vidroRefletivo(m){
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 ceu=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
   float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   float linha=smoothstep(.015,.21,ceu.y+.06*sin(ceu.x*27.));
   vec3 ref=mix(vec3(.038,.066,.032),vec3(.39,.54,.61),linha);
   outgoingLight=mix(outgoingLight,ref,(.17+.62*fres)*(1.-min(1.,emissive.r*.85)));
   #include <opaque_fragment>
  `)
 }
 return m
}

