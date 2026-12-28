// A nave-arraia: uma forma só, com quatro matérias (metal, água, gelo, fogo) e a troca varrendo do nariz à cauda.
import * as T from 'three';
import { juntar, mover } from '../../nucleo/geo.js';
import { forma, MOTOR as M } from './nave-forma.js';

export const ELEM = ['metal', 'agua', 'gelo', 'fogo'];

/** Cristais de gelo nas bordas e nas pontas: nascem da própria superfície e só aparecem no estado de gelo. */
function espinhos(g) {
  const l = [], p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, cima = new T.Vector3(0, 1, 0), v = new T.Vector3(), q = new T.Quaternion();
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let t = 0; t < 9000 && l.length < 120; t++) {
    const i = Math.floor(r() * p.count), a = u.getX(i), c = u.getY(i); if (a < 0.38 || (c > 0.07 && c < 0.94)) continue;
    v.set(n.getX(i) + (r() - 0.5) * 0.7, n.getY(i) + 0.25 + (r() - 0.5) * 0.5, n.getZ(i) + (r() - 0.5) * 0.7).normalize(); const h = (0.16 + r() * 0.42) * (0.6 + a * 0.7), e = new T.Euler().setFromQuaternion(q.setFromUnitVectors(cima, v));
    l.push(mover(new T.ConeGeometry(0.03 + r() * 0.045, h, 5), [p.getX(i) + v.x * h * 0.35, p.getY(i) + v.y * h * 0.35, p.getZ(i) + v.z * h * 0.35], [e.x, e.y, e.z]));
  }
  return juntar(l);
}

/** Bocal: parede interna, palhetas radiais e cubo, em oval como a boca do casco. */
function bocal() {
  const k = M.ry / M.rx, casca = [], pas = [], esc = [1, k, 1];
  for (const s of [-1, 1]) {
    const c = [s * M.x, M.y, 0];
    casca.push(mover(new T.CylinderGeometry(M.rx * 1.0, M.rx * 0.93, 0.78, 48, 1, true).rotateX(Math.PI / 2), [c[0], c[1], 2.48], [0, 0, 0], esc)); pas.push(mover(new T.SphereGeometry(0.17, 20, 12), [c[0], c[1], 2.28], [0, 0, 0], [1, k * 1.15, 1.7]));
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, g = new T.PlaneGeometry(0.46, 0.20, 3, 1), v = g.attributes.position; for (let j = 0; j < v.count; j++) { const r = 0.40 + v.getX(j), w = v.getY(j), f = a + w * 0.55 + (r - 0.4) * 0.35; v.setXYZ(j, Math.cos(f) * r, Math.sin(f) * r, 2.42 + w * 0.9); } g.computeVertexNormals(); pas.push(mover(g, c, [0, 0, 0], esc)); }
  }
  return { casca: juntar(casca), pas: juntar(pas) };
}

export function criarNave(env, ruido) {
  const u = { uDe: { value: 0 }, uPara: { value: 0 }, uTroca: { value: 1 }, uT: { value: 0 }, uCampo: { value: ruido.campo }, uRelevo: { value: ruido.relevo },
    uFaixa: { value: [[1.98, 2.75, 0.075], [1.86, 2.2, 0.075], [1.58, 1.5, 0.07], [1.20, 0.85, 0.065], [0.92, 0.2, 0.07], [0.88, -0.35, 0.085], [1.02, -0.85, 0.12], [1.36, -1.16, 0.16], [2.2, -1.30, 0.19]].map((v) => new T.Vector3(...v)) } };
  const m = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.1, envMap: env, envMapIntensity: 1, transparent: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vOn; varying vec2 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vOn=normal; vS=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      varying vec3 vO,vOn; varying vec2 vS; uniform vec3 uFaixa[9]; uniform float uDe,uPara,uTroca,uT; uniform sampler2D uCampo,uRelevo;
      struct Mat{ vec3 cor; float rug,met,alfa,relevo; vec3 emi; };
      Mat materia(float e,vec3 N,vec3 V,vec4 c1,vec4 c2,vec3 mk){ Mat m; float fr=pow(1.-max(dot(N,V),0.),2.6);
        if(e<.5){ m.cor=mix(vec3(.90,.905,.93),vec3(.012,.30,.29),mk.x); m.cor=mix(m.cor,vec3(.004,.060,.062),mk.y); m.cor=mix(m.cor,vec3(.010,.011,.014)*(1.+2.5*step(.5,fract(vO.z*9.))),mk.z); m.rug=mix(mix(.22,.05,mk.y),.5,mk.z); m.met=.12*(1.-mk.y); m.alfa=1.; m.relevo=0.; m.emi=vec3(0.); }
        else if(e<1.5){ m.cor=mix(vec3(.02,.20,.21),vec3(.30,.66,.62),fr); m.rug=.03; m.met=0.; m.alfa=.42+fr*.58; m.relevo=.55; m.emi=vec3(.02,.20,.18)*(c2.g*.8+.15)+vec3(.35,.75,.70)*smoothstep(.62,.80,c2.r)*.5+mk.x*vec3(.0,.10,.09); }
        else if(e<2.5){ float v=smoothstep(.55,.85,c1.g); m.cor=mix(vec3(.16,.34,.46),vec3(.86,.94,1.),clamp(v+fr*.8,0.,1.)); m.rug=mix(.10,.42,v); m.met=0.; m.alfa=.72+fr*.28+v*.2; m.relevo=.8; m.emi=vec3(.03,.10,.16)*(.6+v); }
        else { float t=abs(c1.r-.5), k=smoothstep(.060,.0,t)+smoothstep(.034,.0,abs(c2.r-.5))*.6; k*=.55+.7*c2.a; m.cor=vec3(.030,.018,.014); m.rug=.75; m.met=0.; m.alfa=1.; m.relevo=1.; m.emi=mix(vec3(1.,.10,.005),vec3(1.,.55,.10),clamp(k*.9,0.,1.))*k*4.6+vec3(1.4,.28,.03)*fr*.9; }
        return m; }`)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', /* glsl */`
        vec3 on=normalize(vOn); vec2 q=abs(on.y)>.35?vO.xz:vO.zy; vec4 c1=texture2D(uCampo,q*.085+vec2(0.,-uT*.02)), c2=texture2D(uCampo,q*.23+vec2(uT*.015,uT*.05)), cr=texture2D(uRelevo,q*.16+vec2(0.,uT*.03));
        vec3 Vw=normalize(vViewPosition), Ng=normalize(vNormal); if(!gl_FrontFacing) Ng=-Ng;
        float ax=abs(vO.x), px=length(fwidth(vO))*.7+.0015; vec3 vMarca=vec3(0.); float vLinha=0.;
        { vec3 cb=vec3(vO.x/.70,(vO.y-.46)/.86,(vO.z+1.62)/1.95); float ec=(length(cb)-1.)*.70; float cima=smoothstep(.44,.50,vO.y);
          vMarca.y=smoothstep(.030+px,.030-px,ec)*cima; vLinha=max(vLinha,(1.-smoothstep(.0,.016+px,abs(ec-.055)))*cima*.8);
          float a=(ax-.92)*.287+(vO.z+2.26)*.958, b=(ax-.92)*.958-(vO.z+2.26)*.287, fi=clamp(.5-a,0.,1.); float ee=(length(vec3(a/(a<0.?1.10:.70),(vO.y-.33+.17*fi)/(.34*(1.-.46*fi)),b/.55))-1.)*.34;
          vMarca.z=smoothstep(.012+px,.012-px,ee);
          // faixa verde: do motor ao flanco, alargando até descer atrás da entrada de ar
          float d=9., la=.1; vec2 P=vec2(ax,vO.z); for(int i=0;i<8;i++){ vec3 A=uFaixa[i], B=uFaixa[i+1]; vec2 ba=B.xy-A.xy; float h=clamp(dot(P-A.xy,ba)/dot(ba,ba),0.,1.); float e=length(P-A.xy-ba*h)-mix(A.z,B.z,h); d=min(d,e); }
          vMarca.x=smoothstep(px,-px,d)*step(-.30,vO.y)*(1.-vMarca.y)*(1.-vMarca.z);
          float bt=smoothstep(.62,.98,vS.x)*.42; float pt=smoothstep(.62,.64,vS.x)*smoothstep(bt+.02,bt-.02,vS.y); vMarca.x=max(vMarca.x,min(1.,pt));
          // juntas de painel
          float w=.007+px*.8; float bocaL=abs(vO.z-2.55), aro=abs(vO.z-1.35-.10*cos((ax-1.08)*2.)); vLinha=max(vLinha,(1.-smoothstep(0.,w,aro))*step(.55,ax)*step(ax,1.75)*step(.1,on.y)*.5);
          vLinha=max(vLinha,(1.-smoothstep(0.,w,abs(vS.y-.80)*1.6))*step(.40,vS.x)*step(vS.x,.86)*.5); vLinha=max(vLinha,(1.-smoothstep(0.,w,abs(vS.x-.62)*5.))*step(.12,vS.y)*step(vS.y,.80)*.45);
          vLinha=max(vLinha,(1.-smoothstep(0.,w,abs(ax-.30-.10*(vO.z-.2))))*step(.15,vO.z)*step(vO.z,1.9)*step(.3,on.y)*.45); vLinha*=(1.-vMarca.y)*(1.-vMarca.z); }
        float frente=mix(-5.4,5.8,uTroca)+(c2.r-.5)*2.4; float w=smoothstep(frente+.25,frente-.25,vO.z); float borda=(1.-smoothstep(0.,.55,abs(vO.z-frente)))*step(.001,uTroca)*step(uTroca,.999);
        Mat A=materia(uDe,Ng,Vw,c1,c2,vMarca), B=materia(uPara,Ng,Vw,c1,c2,vMarca);
        A.cor*=1.-vLinha*.75; B.cor*=1.-vLinha*.75;
        vec3 pCor=mix(A.cor,B.cor,w), pEmi=mix(A.emi,B.emi,w); float pRug=mix(A.rug,B.rug,w), pMet=mix(A.met,B.met,w), pRel=mix(A.relevo,B.relevo,w);
        vec3 brilhoTroca=uPara<.5?vec3(.55,.35,1.):uPara<1.5?vec3(.1,1.,.9):uPara<2.5?vec3(.5,.85,1.):vec3(1.,.4,.05); pEmi+=borda*brilhoTroca*3.5;
        vec4 diffuseColor=vec4(pCor,mix(A.alfa,B.alfa,w));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=pRug;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=pMet;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(normal+(viewMatrix*vec4((cr.xyz*2.-1.).xzy*vec3(1.,0.,1.),0.)).xyz*pRel*.55);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=pEmi;');
  };
  const g0 = forma(), corpo = new T.Mesh(g0, m), b = bocal(); corpo.renderOrder = 8;
  const matAnel = new T.MeshStandardMaterial({ color: 0x4a4658, metalness: 0.9, roughness: 0.32, envMap: env, side: T.DoubleSide }), casca = new T.Mesh(b.casca, matAnel);
  const fogoCor = { value: new T.Color(0x9a5cff) }, forca = { value: 1 };
  const oval = [1, M.ry / M.rx, 1], par = (fn) => juntar([-1, 1].map((l) => mover(fn(), [l * M.x, M.y, 0], [0, 0, 0], oval)));
  const VERT = 'varying vec3 vP,vN,vV; void main(){ vP=position; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }', RAIO = `vec2 c=vec2((abs(vP.x)-${M.x})/${M.rx},(vP.y-${M.y})/${M.ry}); float r=length(c);`;
  const luzes = { uCor: fogoCor, uF: forca, uT: u.uT };
  // palhetas: metal claro na beira, tomado pela cor do jato perto do centro; fundo aceso; filete de luz na boca
  const pas = new T.Mesh(b.pas, new T.ShaderMaterial({ uniforms: luzes, side: T.DoubleSide, vertexShader: VERT, fragmentShader: `varying vec3 vP,vN,vV; uniform vec3 uCor; uniform float uF; void main(){ ${RAIO} float l=.35+.65*abs(dot(normalize(vN),normalize(vec3(.4,.7,.6)))); vec3 k=mix(uCor*(.34+uF*1.1),vec3(.050,.045,.070)+uCor*.05,smoothstep(.22,.85,r))*l; gl_FragColor=vec4(k+uCor*(.22*uF+exp(-r*r*14.)*(.55+uF)),1.); }` }));
  const miolo = new T.Mesh(par(() => new T.CircleGeometry(M.rx * 0.97, 40).translate(0, 0, 2.18)), new T.ShaderMaterial({ uniforms: luzes, side: T.DoubleSide, vertexShader: VERT, fragmentShader: `varying vec3 vP; uniform vec3 uCor; uniform float uF; void main(){ ${RAIO} gl_FragColor=vec4(uCor*(exp(-r*r*2.)*(.55+2.4*uF)+.08)+vec3(1.)*exp(-r*r*9.)*uF*1.3,1.); }` }));
  const filete = new T.Mesh(par(() => new T.TorusGeometry(M.rx * 0.965, 0.018, 8, 56).translate(0, 0, 2.80)), new T.ShaderMaterial({ uniforms: luzes, vertexShader: VERT, fragmentShader: 'uniform vec3 uCor; uniform float uF; void main(){ gl_FragColor=vec4(mix(uCor,vec3(.25,.95,1.),.45)*(.7+uF*1.3),1.); }' }));
  // jato: feixe grosso que sai do bocal e se desfaz
  const chama = new T.Mesh(par(() => new T.CylinderGeometry(0.62, 1, 1, 28, 14, true).translate(0, 0.5, 0).rotateX(Math.PI / 2).scale(M.rx * 0.78, M.rx * 0.78, 1)), new T.ShaderMaterial({ uniforms: luzes, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying float vZ; varying vec3 vN,vV; uniform float uF; void main(){ vZ=position.z; vec3 p=position; p.z=p.z*(3.+uF*5.5)+2.35; vec4 mv=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying float vZ; varying vec3 vN,vV; uniform vec3 uCor; uniform float uF,uT; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); float k=pow(1.-clamp(vZ,0.,1.),1.8)*pow(f,1.6); k*=.86+.14*sin(vZ*30.-uT*46.); gl_FragColor=vec4((uCor+vec3(.35)*pow(f,5.)*(1.-vZ))*k*(.5+uF*1.0),1.); }' }));
  chama.renderOrder = 16;
  const gelo = new T.Mesh(espinhos(g0), new T.MeshPhysicalMaterial({ color: 0xd8efff, roughness: 0.12, envMap: env, envMapIntensity: 1.3, transparent: true, opacity: 0.85, emissive: 0x0c2a3a }));
  gelo.visible = false; gelo.renderOrder = 9;
  const g = new T.Group(); g.name = 'veiculo'; g.add(corpo, casca, pas, miolo, filete, chama, gelo);
  return { obj: g, u, fogoCor: fogoCor.value, forca, gelo, matAnel,
    atualizar(t, elem, troca, para) {
      u.uT.value = t; const k = para === 2 ? troca : elem === 2 ? 1 - troca : 0; gelo.visible = k > 0.02; if (gelo.visible) gelo.scale.setScalar(0.94 + 0.06 * k), (gelo.material.opacity = 0.85 * k);
    } };
}
