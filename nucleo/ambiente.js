// Ambiente compartilhado: sol, céu, névoa e luz. Todos os materiais próprios leem os mesmos uniforms.
import * as T from 'three';

export function criarAmbiente(ruido) {
  const c = (h) => ({ value: new T.Color(h) });
  return {
    uSolDir: { value: new T.Vector3(0.4, 0.5, -0.7).normalize() }, uSolCor: c(0xfff0d8), uZenite: c(0x2f6db5), uHorizonte: c(0xa9c6dc),
    uNevoaCor: c(0xa9c6dc), uNevoaDens: { value: 0.0004 }, uNevoaAlt: { value: 400 }, uAmbCeu: c(0x6f93b8), uAmbChao: c(0x3a3f3a),
    uNuvemLuz: c(0xffffff), uNuvemSombra: c(0x8796a8), uNuvens: { value: 0.45 }, uTempo: { value: 0 },
    uCampo: { value: ruido.campo }, uRelevo: { value: ruido.relevo },
  };
}

export const GLSL_AMB = /* glsl */`
uniform vec3 uSolDir,uSolCor,uZenite,uHorizonte,uNevoaCor,uAmbCeu,uAmbChao,uNuvemLuz,uNuvemSombra;
uniform float uNevoaDens,uNevoaAlt,uNuvens,uTempo; uniform sampler2D uCampo,uRelevo;
vec3 corCeu(vec3 d){ float h=max(d.y,0.); vec3 c=mix(uHorizonte,uZenite,1.-exp(-h*3.2));
  float m=max(dot(d,uSolDir),0.); return c+uSolCor*(pow(m,6.)*.07+pow(m,48.)*.16); }
vec4 corNuvem(vec3 d){ if(d.y<.015||uNuvens<=0.) return vec4(0.);
  vec2 p=d.xz/(d.y+.10)*.105+vec2(uTempo*.0009,0.); vec2 ls=(uSolDir.xz/(abs(uSolDir.y)+.25)-d.xz/(d.y+.10))*.012;
  float n=texture2D(uCampo,p).b*.66+texture2D(uCampo,p*3.3+.31).r*.34, n2=texture2D(uCampo,p+ls).b*.66+texture2D(uCampo,(p+ls)*3.3+.31).r*.34;
  float lim=1.-uNuvens, a=smoothstep(lim,lim+.17,n)*smoothstep(.015,.11,d.y);
  float luz=clamp(.62+(n-n2)*4.5-(n-lim)*.9,0.,1.); float m=max(dot(d,uSolDir),0.);
  return vec4(mix(uNuvemSombra,uNuvemLuz,luz)+uSolCor*pow(m,10.)*.25*(1.-a*.6),a); }
uniform float uClarao; // bruma acesa em volta do sol (0 = nenhuma)
vec3 nevoa(vec3 cor,vec3 p){ vec3 v=p-cameraPosition; float D=length(v); float alt=exp(-max(min(p.y,cameraPosition.y),0.)/uNevoaAlt);
  float a=1.-exp(-pow(D*uNevoaDens*alt,1.35)); vec3 d=v/max(D,.001); float m=max(dot(d,uSolDir),0.); float g=uClarao*pow(m,5.); a=max(a,min(g*(1.-exp(-D*.0045)),.94));
  return mix(cor,uNevoaCor+uSolCor*(pow(m,6.)*.09+pow(m,40.)*.10+g*.55),a); }
`;

/** Cúpula do céu com nuvens, sempre em volta da câmera. */
export function criarCeu(amb, { nuvens = true, extra = '', uniforms = {} } = {}) {
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { ...amb, ...uniforms },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader: GLSL_AMB + /* glsl */`varying vec3 vD; ${extra.includes('vec3 ceuExtra') ? extra : 'vec3 ceuExtra(vec3 d,vec3 c){ return c; }'}
      void main(){ vec3 d=normalize(vD); vec3 c=corCeu(d); ${nuvens ? 'vec4 n=corNuvem(d); c=mix(c,n.rgb,n.a*.96);' : 'vec4 n=vec4(0.);'}
        float m=dot(d,uSolDir); c+=uSolCor*smoothstep(.99955,.99985,m)*7.*(1.-n.a); c=ceuExtra(d,c);
        c=mix(uNevoaCor+uSolCor*pow(max(m,0.),6.)*.09,c,smoothstep(-.02,.10,d.y)); gl_FragColor=vec4(c,1.); }`,
  });
  const malha = new T.Mesh(new T.SphereGeometry(10, 32, 20), m);
  malha.frustumCulled = false; malha.renderOrder = 90; // por último entre os opacos: só pinta onde nada cobre o céu
  return malha;
}

/** Mapa de reflexo para os materiais PBR (metal, vidro), assado a partir de uma cena simples. */
export function reflexo(renderer, objetos, desfoque = 0.02) {
  const cena = new T.Scene();
  objetos.forEach((o) => cena.add(o));
  const pm = new T.PMREMGenerator(renderer);
  const alvo = pm.fromScene(cena, desfoque, 0.1, 100);
  pm.dispose();
  objetos.forEach((o) => cena.remove(o));
  return alvo.texture;
}

/**
 * Encurta a conta do reflexo do Three nos materiais PBR desta página: a luz difusa vem de duas cores
 * (teto e chão) e o reflexo lê um nível de desfoque só, em vez de misturar dois. O brilho visível é o mesmo.
 */
export function reflexoEnxuto(teto = [0.30, 0.19, 0.42], chao = [0.10, 0.04, 0.13]) {
  const nome = 'envmap_physical_pars_fragment', c = T.ShaderChunk[nome], g = (a) => `vec3(${a.map((v) => v.toFixed(3)).join(',')})`;
  const novo = c.replace(/textureCubeUV\(\s*envMap,\s*envMapRotation \* worldNormal,\s*1\.0\s*\)/, `vec4(mix(${g(chao)},${g(teto)},worldNormal.y*.5+.5),1.)`)
    .replace(/textureCubeUV\(\s*envMap,\s*envMapRotation \* reflectVec,\s*roughness\s*\)/, 'vec4(bilinearCubeUV(envMap,envMapRotation*reflectVec,floor(clamp(roughnessToMip(roughness),cubeUV_m0,CUBEUV_MAX_MIP)+.5)),1.)');
  T.ShaderChunk[nome] = novo; return novo !== c;
}
