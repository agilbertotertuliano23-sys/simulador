// Nave de exploração: blindagem clara com juntas, faixas laranja, cabine escura, bocais que acendem com a potência.
import * as T from 'three';
import { juntar, mover, pintar, cilindro, caixa } from '../../nucleo/geo.js';
import { forma, superficies, MOTOR, PONTA, MEIO } from './nave-forma.js';

const S = [-1, 1], PINTURA = /* glsl */`{ vec3 q=vO, n=normalize(vOn); float ax=abs(q.x), px=length(fwidth(q))*.6+.0012; vec4 c1=texture2D(uCampo,(abs(n.y)>.5?q.xz:q.zy)*.21), c2=texture2D(uCampo,(abs(n.y)>.5?q.xz:q.zy)*1.1);
  #define TR(d,w) (1.-smoothstep((w),(w)+px*1.4,abs(d)))
  #define EN(a,b,v) (smoothstep((a)-px,(a)+px,v)*(1.-smoothstep((b)-px,(b)+px,v)))
  vec3 cor=vec3(.70,.715,.73); float rug=.42, met=.15, L=0.; vec2 P=abs(n.y)>.45?vec2(ax,q.z):vec2(q.y,q.z);
  // placas: cada uma com tom próprio, juntas finas e rebites
  float fila=floor(P.y/.84), lar=.46+.95*fract(sin(fila*12.7+floor(ax*.5)*3.1)*437.5); vec2 g=vec2(P.x/lar+fract(fila*.37),P.y/.84), id=floor(g), f=abs(fract(g)-.5); float tom=fract(sin(dot(id,vec2(41.3,17.7)))*4375.5); cor*=.94+.08*tom; L=max(TR((.5-f.x)*lar,.002)*step(.35,fract(tom*7.3)),TR((.5-f.y)*.84,.002))*.62; vec2 rb=vec2((.5-f.y)*.84-.035,mod(P.x,.092)-.046); L=max(L,(1.-smoothstep(.007,.010+px,length(rb)))*.55*step(px,.012));
  if(tom>.93) { cor=vec3(.36,.37,.385); rug=.5; }
  // cabine
  vec3 cb=vec3(q.x/.50,(q.y-.42)/.62,(q.z+2.55)/1.72); float ec=(length(cb)-1.)*.5, vid=smoothstep(.022+px,.022-px,ec)*smoothstep(.40,.45,q.y); float arm=max(TR(q.z+2.30,.022),max(TR(q.z+3.30,.018),TR(ax-.0,.014)*step(q.z,-3.30))); vid*=1.-arm; float aro=TR(ec-.05,.018)*step(.38,q.y);
  // faixas laranja: nariz, borda das asas, topo dos lemes, anel das naceles
  float la=EN(-5.55,-5.10,q.z)*step(ax,.6)+EN(-4.98,-4.90,q.z)*step(ax,.6); float asa=step(2.75,ax)*step(q.y,.1); la+=asa*EN(3.62,4.06,ax-(q.z-1.5)*.10); la+=asa*EN(4.14,4.22,ax-(q.z-1.5)*.10); la+=step(1.4,q.y)*EN(1.55,1.86,q.y); la+=step(1.2,ax)*step(ax,2.9)*EN(.62,.86,q.z)*step(-.75,q.y)*step(q.y,1.0); la=clamp(la,0.,1.);
  float esc=smoothstep(-.30,-.36,q.y)*step(ax,1.05)+EN(3.55,4.6,q.z)*step(length(vec2(ax-${MOTOR.x},q.y-${MOTOR.y})),.86); esc=max(esc,EN(-6.6,-5.95,q.z)); esc=max(esc,step(4.45,ax)*(1.-EN(.5,.8,q.z))); esc=clamp(esc,0.,1.);
  cor=mix(cor,vec3(.115,.12,.13)*(.8+.5*tom),esc*.96); rug=mix(rug,.50,esc); cor=mix(cor,vec3(.90,.235,.025),la); rug=mix(rug,.36,la);
  // bocas e bocais ficam escuros por dentro
  float rn=length(vec2(ax-${MOTOR.x},q.y-${MOTOR.y})); float boca=max(step(rn,.515)*step(q.z,.85),step(rn,.525)*step(3.5,q.z)); boca=max(boca,step(length(vec2(q.x,q.y-${MEIO.y})),.335)*step(3.9,q.z)); cor=mix(cor,vec3(.02),boca);
  float gasto=smoothstep(.60,.80,c1.a*.6+c2.r*.5); cor*=1.-.22*gasto*(1.-la*.5); rug+=.12*(c2.a-.5)+.10*gasto; cor*=1.-.34*smoothstep(2.4,4.4,q.z)*smoothstep(.35,.75,c1.r);
  cor*=1.-.72*clamp(L+aro*.9,0.,1.)*(1.-vid); cor=mix(cor,vec3(.006,.012,.018),vid); rug=mix(rug,.03,vid); met=mix(met,0.,vid); pinRug=clamp(rug,.03,1.); pinMet=met; diffuseColor.rgb=cor; }`;

export function criarNave(env, ruido) {
  const g = new T.Group(); g.name = 'veiculo'; const u = { uCampo: { value: ruido.campo } };
  const pele = new T.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.25, envMap: env, envMapIntensity: 1.0 }); pele.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vOn=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vOn; uniform sampler2D uCampo; float pinRug=.4,pinMet=.1;').replace('#include <color_fragment>', '#include <color_fragment>\n' + PINTURA).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=pinRug;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=pinMet;'); };
  const por = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; }; por(forma(), pele); por(superficies(), pele);
  // peças: turbina na boca, pétalas do bocal, canhões, propulsores de manobra, antenas
  const pc = [], M = MOTOR, ESC = 0x24262a, ACO = 0x8d9298;
  for (const s of S) {
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; pc.push(pintar(mover(new T.BoxGeometry(0.40, 0.012, 0.13), [s * M.x + Math.cos(a) * 0.26, M.y + Math.sin(a) * 0.26, 0.10], [0.7, 0, a]), ACO)); } pc.push(pintar(mover(new T.SphereGeometry(0.13, 20, 14), [s * M.x, M.y, 0.02], undefined, [1, 1, 2.1]), 0xe07a2a));
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; pc.push(pintar(mover(new T.BoxGeometry(0.155, 0.022, 0.62), [s * M.x + Math.cos(a) * 0.555, M.y + Math.sin(a) * 0.555, 4.50], [0, 0, a - 1.5708]).applyMatrix4(new T.Matrix4()), i % 2 ? 0x35373c : 0x1c1d20)); } pc.push(pintar(mover(new T.TorusGeometry(0.60, 0.035, 10, 48), [s * M.x, M.y, 4.22]), ACO), pintar(mover(new T.TorusGeometry(0.565, 0.02, 8, 48), [s * M.x, M.y, 4.78]), 0x3a3c40));
    pc.push(cilindro(0.038, 0.045, 1.5, [s * PONTA.x, PONTA.y, -0.55], [Math.PI / 2, 0, 0], ESC, 14), cilindro(0.062, 0.062, 0.32, [s * PONTA.x, PONTA.y, -1.18], [Math.PI / 2, 0, 0], ACO, 14));
    for (const [x, y, z] of [[0.52, 0.12, -4.55], [0.90, 0.38, 3.2]]) for (let k = 0; k < 2; k++) pc.push(cilindro(0.045, 0.028, 0.06, [s * (x + 0.03), y, z + k * 0.14], [0, 0, -s * Math.PI / 2], ESC, 12)); pc.push(caixa(0.05, 0.10, 0.9, [s * 1.03, 0.28, -1.55], undefined, 0x101114)); for (let i = 0; i < 6; i++) pc.push(caixa(0.10, 0.018, 0.96, [s * 1.03, 0.16 + i * 0.048, -1.55], [0, 0, s * 0.5], ACO));
  }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; pc.push(pintar(mover(new T.BoxGeometry(0.13, 0.02, 0.36), [Math.cos(a) * 0.345, MEIO.y + Math.sin(a) * 0.345, 4.62], [0, 0, a - 1.5708]), 0x26282c)); } pc.push(cilindro(0.010, 0.014, 0.75, [0.18, 1.18, 0.7], [0.35, 0, 0], ACO, 8), cilindro(0.09, 0.10, 0.10, [0, 0.93, 2.4], undefined, ESC, 18), cilindro(0.006, 0.012, 1.0, [0, -0.10, -6.85], [Math.PI / 2, 0, 0], ACO, 8));
  por(juntar(pc), new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.38, envMap: env, envMapIntensity: 1.1 }));
  // piloto e painel aceso dentro da bolha
  const luz = { uF: { value: 1 }, uT: { value: 0 }, uCor: { value: new T.Color(0.30, 0.62, 1.0) } }, VERT = 'varying vec3 vP; varying vec3 vN,vV; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }';
  const discos = []; for (const s of S) discos.push(mover(new T.CircleGeometry(0.50, 36), [s * M.x, M.y, 3.72])); discos.push(mover(new T.CircleGeometry(0.31, 30), [0, MEIO.y, 4.10])); const miolo = new T.Mesh(juntar(discos), new T.ShaderMaterial({ uniforms: luz, side: T.DoubleSide, vertexShader: VERT, fragmentShader: `varying vec3 vP; uniform vec3 uCor; uniform float uF; void main(){ vec2 c=abs(vP.x)>1.?vec2(abs(vP.x)-${M.x},vP.y-${M.y})/.5:vec2(vP.x,vP.y-${MEIO.y})/.31; float r=length(c); float an=.6+.4*cos(r*22.); gl_FragColor=vec4(uCor*(1.6*an+.4)*(.35+uF*2.2)*smoothstep(1.05,.5,r)+vec3(1.,.95,.9)*exp(-r*r*5.)*(.4+uF*3.4),1.); }` })); g.add(miolo);
  const cones = []; for (const s of S) cones.push(new T.CylinderGeometry(0.10, 0.47, 1, 26, 10, true).translate(0, 0.5, 0).rotateX(Math.PI / 2).translate(s * M.x, M.y, 0)); cones.push(new T.CylinderGeometry(0.06, 0.28, 0.7, 20, 8, true).translate(0, 0.35, 0).rotateX(Math.PI / 2).translate(0, MEIO.y, 0));
  const chama = new T.Mesh(juntar(cones), new T.ShaderMaterial({ uniforms: luz, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: 'varying float vZ; varying vec3 vN,vV; uniform float uF; void main(){ vZ=position.z; vec3 p=position; p.z=4.55+p.z*(1.2+uF*6.); vec4 m=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying float vZ; varying vec3 vN,vV; uniform vec3 uCor; uniform float uF,uT; void main(){ float f=abs(dot(normalize(vN),normalize(vV))), z=clamp(vZ,0.,1.); float ch=.62+.38*cos(z*34.-1.)*exp(-z*2.); float k=pow(1.-z,1.7)*pow(f,1.5)*ch*(.94+.06*sin(uT*70.)); gl_FragColor=vec4((uCor*1.5+vec3(.9,.8,.7)*pow(f,4.)*(1.-z)*(1.-z))*k*(.25+uF*1.7),1.); }' })); chama.renderOrder = 16; chama.frustumCulled = false; g.add(chama);
  // luzes de navegação e faróis
  const nav = [[-PONTA.x - 0.16, PONTA.y, 1.4, 4, 0.12, 0.08], [PONTA.x + 0.16, PONTA.y, 1.4, 0.1, 3.4, 0.5], [0, 1.02, 3.3, 2.6, 2.6, 2.6]].map(([x, y, z, a, b, c]) => { const m = new T.Mesh(new T.SphereGeometry(0.045, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(a, b, c) })); m.position.set(x, y, z); g.add(m); return m; });
  g.traverse((o) => { if (o.isMesh && o.material.isShaderMaterial) o.castShadow = false; });
  return { obj: g, luz, atualizar(t, forca) { luz.uT.value = t; luz.uF.value = forca; nav[2].visible = t % 1.2 < 0.12; } };
}
