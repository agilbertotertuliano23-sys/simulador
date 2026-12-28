// Alvos: mostradores redondos de holograma, projetados do mar por boias. Cada um se mexe, conta o tempo e reage à mira.
import * as T from 'three';
import { atlas, GLSL_NUM } from './numeros.js';

export const MAX = 14; // alvos vivos ao mesmo tempo
/** Tipos: raio em graus de visão, vida em segundos, pontos do centro e cor. */
export const TIPOS = {
  broto: { graus: 2.9, vida: 9, valor: 100, cor: 0 }, trilho: { graus: 2.7, vida: 9, valor: 130, cor: 0 }, orbita: { graus: 2.5, vida: 10, valor: 150, cor: 0 }, pulso: { graus: 3.1, vida: 9, valor: 160, cor: 1 },
  escudo: { graus: 3.0, vida: 12, valor: 220, cor: 2, casca: 1 }, corrente: { graus: 2.4, vida: 13, valor: 120, cor: 1 }, ouro: { graus: 1.6, vida: 7, valor: 400, cor: 3 }, longe: { graus: 1.15, vida: 17, valor: 300, cor: 1 } };

const CORES = /* glsl */`vec3 tomA(float c){ return c<.5?vec3(.0,.055,.62):c<1.5?vec3(.0,.24,.34):c<2.5?vec3(.62,.03,.035):vec3(.66,.24,.0); } vec3 tomB(float c){ return c<.5?vec3(.0,.52,1.30):c<1.5?vec3(.02,1.05,.74):c<2.5?vec3(1.35,.24,.14):vec3(1.40,.80,.06); }`;
const VERT = /* glsl */`attribute float camada; attribute vec4 iPos,iNor,iEst,iTip,iHit; uniform float uT; varying vec2 vQ; varying float vCam; varying vec4 vEst,vTip,vHit; varying float vDist;
  void main(){ vQ=position.xy*1.62; vCam=camada; vEst=iEst; vTip=iTip; vHit=iHit; vec3 n=normalize(iNor.xyz), r=normalize(cross(vec3(0.,1.,0.),n)), u=cross(n,r); float R=iPos.w, abre=1.+iEst.w*(.25+camada*.55); // cada camada flutua a uma altura
    float prof=(camada-1.)*(.26+.10*sin(uT*1.3+iTip.y*6.)-.16*iEst.z)+iEst.w*(camada-1.)*.9; vec3 p=iPos.xyz+(r*vQ.x+u*vQ.y)*R*abre+n*prof*R; vec4 mv=viewMatrix*vec4(p,1.); vDist=-mv.z; gl_Position=iEst.x<.01?vec4(2.,2.,2.,1.):projectionMatrix*mv; }`;
const FRAG = CORES + GLSL_NUM + /* glsl */`uniform float uT,uProx; varying vec2 vQ; varying float vCam; varying vec4 vEst,vTip,vHit; varying float vDist;
  float li(float d,float w){ float f=fwidth(d); return smoothstep(w+f,w,abs(d)); } float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
  float seta(float a,float n,float w){ float k=abs(fract(a*.1591549*n)-.5); return step(.5-w,k); } mat2 g2(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
  void main(){ float nasce=vEst.x, vida=vEst.y, foco=vEst.z, golpe=vEst.w, t=uT+vTip.y*20.; vec2 q=vQ; 
    float lin=floor(q.y*26.), falha=(1.-smoothstep(.0,.9,nasce))+golpe*.6; q.x+=(h1(lin+floor(uT*22.))-.5)*.55*falha*step(.45,h1(lin*1.7+floor(uT*18.)));
    float r=length(q), a=atan(q.y,q.x); if(r>1.58) discard; vec3 A=tomA(vTip.x), B=tomB(vTip.x); vec3 L=vec3(.30,1.25,.0); A=mix(A,L*.42,foco*.85); B=mix(B,L,foco*.85);
    float num=step(.5,vHit.w)*step(vHit.w,19.), vez=1.-num*(1.-step(abs(vHit.w-uProx),.5)); vec3 c=vec3(0.); float alfa=0., varre=.72+.28*sin(q.y*62.-uT*7.);
    if(vCam<.5){ // fundo: escala graduada, contagem regressiva e cantoneiras
      float tq=seta(a,72.,.075)*step(1.07,r)*step(r,1.115)+seta(a,12.,.028)*step(1.07,r)*step(r,1.17); c+=A*tq*1.1; c+=B*li(r-1.055,.006)*.8;
      float ang=fract(.25-a*.1591549), resta=step(ang,vida); vec3 cv=vida<.28?vec3(1.40,.14,.06)*(.65+.35*sin(uT*18.)):B; c+=cv*resta*smoothstep(.028,.018,abs(r-1.245))*1.25; c+=A*.45*li(r-1.245,.030)*(1.-resta);
      float giro=t*.35+foco*1.2, R2=mix(1.44,1.34,foco); float an=abs(fract((a+giro)*.6366198)-.5); c+=B*smoothstep(.020,.012,abs(r-R2))*step(an,mix(.11,.17,foco)); c+=B*step(abs(r-R2+.055),.055)*li((an-mix(.11,.17,foco))*r*1.2,.007);
      if(vHit.w<1.5){ float d=numero((q-vec2(.96,-1.30))/vec2(.36,.17),vTip.z,10.); c+=B*d*1.25; } alfa=smoothstep(1.32,1.22,r)*.34; c+=vec3(.0,.008,.022)*alfa; }
    else if(vCam<1.5){ // meio: as faixas de pontuação
      float k=r*5., faixa=floor(k), fr=fract(k); float par=mod(faixa,2.); if(r<1.){ float cheio=mix(.10,.42,par)*(.55+.45*varre); float hx=max(abs(fract(q.x*9.+.5*mod(floor(q.y*9.),2.))-.5),abs(fract(q.y*9.)-.5)); cheio*=.75+.5*smoothstep(.42,.5,hx); c+=mix(A,B,par*.35)*cheio*1.15; alfa=.30+.12*par;
        float mf=vHit.z; if(foco>.02&&abs(mf-faixa)<.5) { c+=L*foco*(.38+.30*sin(uT*14.)); } if(faixa<.5){ c+=B*(.40+.25*sin(t*3.)); } }
      float e=fr>.5?fr-1.:fr; e/=5.; if(r<1.03) c+=B*li(e,.0065)*step(.08,r)*1.35; c+=B*smoothstep(.05,.0,abs(r-1.))*.42; float onda=fract(t*.55); c+=B*smoothstep(.06,.0,abs(r-onda))*(1.-onda)*.42*step(r,1.);
      if(vTip.x>1.5&&vTip.x<2.5&&vTip.w>.02){ float s=a+t*1.5; float bl=step(abs(fract(s*.4774648)-.5),.40); float hxg=smoothstep(.30,.48,max(abs(fract(a*7.)-.5),abs(fract(r*14.)-.5))); float dentro=step(.36,r)*step(r,.985); c+=vec3(1.25,.10,.05)*bl*dentro*(.30+hxg*.8)*vTip.w; alfa=max(alfa,bl*dentro*.62*vTip.w); } }
    if(vCam>.5&&vCam<1.5&&num>.5){ float m=smoothstep(.50,.44,r); c*=1.-m; alfa=mix(alfa,.80,m); c+=vec3(.0,.02,.04)*m; }
    if(vCam>1.5) { // frente: arcos que giram, cruz e a folha no centro
      float a1=a+t*.9, a2=a-t*1.35; c+=B*smoothstep(.018,.010,abs(r-.70))*step(fract(a1*.4774648),.42)*1.1; c+=B*smoothstep(.012,.006,abs(r-.50))*step(fract(a2*.3183099),.30)*1.1; float cr=min(abs(q.x),abs(q.y)); c+=B*smoothstep(.008,.003,cr)*step(.26,r)*step(r,mix(.44,.62,foco))*.9;
      vec2 f=q*g2(sin(t*.7)*.12)/.155; if(num>.5){ c*=smoothstep(.44,.48,r); c+=mix(vec3(.30,1.25,1.05),vec3(.75,1.60,.20),vez)*glifo(q/vec2(.52,.78)+.5,vHit.w)*1.2; } else { vec2 p=vec2(abs(f.x),f.y); float fo=length(p-vec2(-.62,.10))-1.02; float folha=smoothstep(.06,-.02,fo)*step(-.92,f.y), nv=smoothstep(.10,.03,abs(f.x))+smoothstep(.16,.04,abs(fract(f.y*2.2-abs(f.x)*1.6)-.5))*.7; c+=B*folha*(.70-.55*clamp(nv,0.,1.))*1.7+B*smoothstep(.07,.03,abs(f.x))*step(-1.35,f.y)*step(f.y,-.8)*1.5; } }
    if(golpe>0.){ float d=length(q-vHit.xy), o=golpe*2.3; c+=(B+vec3(.5))*smoothstep(.16,.0,abs(d-o))*(1.-golpe)*1.9; float s=floor(a*1.9098593), e=h1(s+vCam*7.); c*=smoothstep(e*.55+.42,e*.55+.12,golpe); alfa*=1.-golpe; }
    float v=smoothstep(0.,.55,nasce)*(.90+.10*sin(uT*31.+vTip.y*9.)); float corte=smoothstep(nasce*3.4-1.65,nasce*3.4-1.85,q.y); v*=corte; c+=B*smoothstep(.07,.0,abs(q.y-(nasce*3.4-1.7)))*step(nasce,.97)*step(r,1.3)*.9; c*=mix(.42,1.,vez); alfa=max(alfa,min(.94,max(c.r,max(c.g,c.b))*.95)); gl_FragColor=vec4(c*v,alfa*v); }`;
const CONE_V = /* glsl */`attribute vec4 iPos,iNor,iEst,iTip; attribute vec3 iBase; varying vec2 vU; varying vec4 vEst,vTip; void main(){ vU=uv; vEst=iEst; vTip=iTip; vec3 n=normalize(iNor.xyz), r=normalize(cross(vec3(0.,1.,0.),n)), u=cross(n,r); float a=uv.x*6.2831853; vec3 p=mix(iBase,iPos.xyz+(r*cos(a)+u*sin(a))*iPos.w*1.05,uv.y); gl_Position=iEst.x<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`;
const CONE_F = CORES + /* glsl */`uniform float uT; varying vec2 vU; varying vec4 vEst,vTip; void main(){ vec3 B=mix(tomB(vTip.x),vec3(.42,1.55,.10),vEst.z*.8); float y=vU.y; float raio=pow(.5+.5*sin(vU.x*6.2831853*9.+uT*.8),6.); float faixa=.6+.4*sin(y*60.-uT*11.); float a=(.060+.10*raio)*faixa*mix(1.7,.5,y)*smoothstep(0.,.03,y)*vEst.x*(1.-vEst.w); gl_FragColor=vec4(B*a,a*.55); }`;

export function criarAlvos({ altura }) {
  const g = new T.InstancedBufferGeometry(), P = [], C = [], I = []; for (let c = 0; c < 3; c++) { const o = c * 4; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y, 0); C.push(c); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('camada', new T.Float32BufferAttribute(C, 1)); g.setIndex(I); g.instanceCount = MAX; const at = {}; for (const [k, n] of [['iPos', 4], ['iNor', 4], ['iEst', 4], ['iTip', 4], ['iHit', 4], ['iBase', 3]]) { at[k] = new T.InstancedBufferAttribute(new Float32Array(MAX * n), n).setUsage(T.DynamicDrawUsage); g.setAttribute(k, at[k]); }
  const u = { uT: { value: 0 }, uProx: { value: 0 }, uAtlas: { value: atlas() } }, luz = { uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
  const disco = new T.Mesh(g, new T.ShaderMaterial({ ...luz, vertexShader: VERT, fragmentShader: FRAG })), cg = new T.InstancedBufferGeometry(), cil = new T.CylinderGeometry(1, 1, 1, 40, 1, true); cg.index = cil.index; cg.setAttribute('position', cil.attributes.position); cg.setAttribute('uv', cil.attributes.uv); for (const k of ['iPos', 'iNor', 'iEst', 'iTip', 'iBase']) cg.setAttribute(k, at[k]); cg.instanceCount = MAX;
  const cone = new T.Mesh(cg, new T.ShaderMaterial({ ...luz, vertexShader: CONE_V, fragmentShader: CONE_F })); for (const [m, o] of [[cone, 14], [disco, 16]]) { m.frustumCulled = false; m.renderOrder = o; } const obj = new T.Group(); obj.add(cone, disco);
  const vivos = Array.from({ length: MAX }, () => ({ vivo: false, c: new T.Vector3(), v: new T.Vector3(), n: new T.Vector3(0, 0, 1), dx: new T.Vector3(), dy: new T.Vector3(), base: new T.Vector3(), centro: new T.Vector3(), hx: 0, hy: 0, golpe: 0, foco: 0 })), a = new T.Vector3(), b = new T.Vector3(), CIMA = new T.Vector3(0, 1, 0);
  /** Projeta um alvo a partir de uma boia: alt = altura do centro acima do mar. */
  function criar(tipo, boia, olho, { alt = 11, vida = 1, fase = 0, amp = 1, vel = 1, ordem = 0, num = 0 } = {}) {
    const o = vivos.find((q) => !q.vivo); if (!o) return null; const d = TIPOS[tipo]; o.base.copy(boia.p); o.centro.set(boia.p.x, alt, boia.p.z); const dist = o.centro.distanceTo(olho); Object.assign(o, { vivo: true, tipo, d, boia, dist, R0: Math.tan(d.graus * Math.PI / 180) * dist, R: 1, t: 0, dura: d.vida * vida, fase, amp: amp * dist * 0.075, vel, ordem, num, casca: d.casca || 0, mostraCasca: d.casca ? 1 : 0, golpe: 0, foco: 0, anel: -1, morto: false, some: 0 }); mover(o, olho); o.v.set(0, 0, 0); return o; }
  function mover(o, olho) {
    const t = o.t * o.vel + o.fase, k = o.amp, lx = o.centro.z - olho.z, lz = olho.x - o.centro.x, l = Math.hypot(lx, lz) || 1; let x = 0, y = Math.sin(o.t * 0.9 + o.fase) * 0.25, r = 1; // x corre de lado, visto do jogador
    if (o.tipo === 'trilho') x = Math.sin(t * 0.95) * k * 1.35; else if (o.tipo === 'orbita') { x = Math.cos(t * 1.15) * k; y += Math.sin(t * 1.15) * k * 0.75; } else if (o.tipo === 'pulso') r = 0.72 + 0.42 * Math.sin(t * 1.9); else if (o.tipo === 'escudo') x = Math.sin(t * 0.5) * k * 0.6; else if (o.tipo === 'corrente') y += Math.sin(t * 1.0) * k * 0.45; else if (o.tipo === 'ouro') { x = Math.sin(t * 1.2) * k; y += Math.sin(t * 2.4) * k * 0.28; } else if (o.tipo === 'longe') x = Math.sin(t * 0.32) * k * 0.30;
    o.c.set(o.centro.x - lx / l * x, Math.max(o.centro.y + y, o.R0 * 1.3 + 1.2), o.centro.z - lz / l * x); o.R = o.R0 * r; o.n.copy(olho).sub(o.c).normalize(); o.n.x += Math.sin(o.t * 0.8 + o.fase * 2) * 0.20; o.n.y += Math.cos(o.t * 0.65 + o.fase) * 0.14; o.n.normalize(); o.dx.copy(CIMA).cross(o.n).normalize(); o.dy.copy(o.n).cross(o.dx); }
  /** Onde a linha de tiro cruza os alvos: devolve o mais perto { o, r (0 centro … 1 borda), x, y, d, p }. */
  function cruzar(origem, dir, folga = 0) { let m = null; for (const o of vivos) { if (!o.vivo || o.morto || o.t < 0.25) continue; const dn = dir.dot(o.n); if (dn > -0.05) continue; const d = a.copy(o.c).sub(origem).dot(o.n) / dn; if (d < 0 || (m && d > m.d)) continue; b.copy(dir).multiplyScalar(d).add(origem).sub(o.c); const x = b.dot(o.dx) / o.R, y = b.dot(o.dy) / o.R, r = Math.hypot(x, y); if (r <= 1 + folga) m = { o, r, x, y, d, p: b.add(o.c).clone() }; } return m; }
  return { obj, vivos, u, criar, cruzar, get n() { return vivos.filter((o) => o.vivo && !o.morto).length; },
    limpar() { vivos.forEach((o) => { o.vivo = false; }); },
    acertar(o, h) { o.hx = h.x; o.hy = h.y; if (o.casca > 0) { o.casca--; return false; } o.morto = true; o.golpe = 0.001; return true; },
    /** mirado: resultado de cruzar() neste quadro, ou nada. aoVencer: o tempo do alvo acabou. */
    atualizar(dt, t, olho, mirado, aoVencer) {
      u.uT.value = t; vivos.forEach((o, i) => { if (!o.vivo) { at.iEst.setXYZW(i, 0, 0, 0, 0); return; } o.t += dt; o.base.copy(o.boia.p); o.base.y += 1.25; const alvo = mirado?.o === o ? 1 : 0; o.foco += (alvo - o.foco) * (1 - Math.exp(-14 * dt)); if (alvo) o.anel = Math.min(4, Math.floor(mirado.r * 5)); o.mostraCasca += ((o.casca > 0 ? 1 : 0) - o.mostraCasca) * (1 - Math.exp(-7 * dt));
        if (o.morto) { o.golpe += dt / 0.95; if (o.golpe >= 1) o.vivo = false; } else { a.copy(o.c); mover(o, olho); if (dt > 0) o.v.copy(o.c).sub(a).divideScalar(dt); if (o.t > o.dura) { if (!o.some) aoVencer?.(o); o.some += dt / 0.4; if (o.some >= 1) o.vivo = false; } }
        const nasce = Math.min(1, o.t / 0.7) * (1 - o.some); at.iPos.setXYZW(i, o.c.x, o.c.y, o.c.z, o.R); at.iNor.setXYZW(i, o.n.x, o.n.y, o.n.z, 0); at.iEst.setXYZW(i, o.vivo ? Math.max(0.011, nasce) : 0, Math.max(0, 1 - o.t / o.dura), o.foco, Math.min(1, o.golpe)); at.iTip.setXYZW(i, o.d.cor, (o.fase * 0.37) % 1, Math.round(o.dist), o.mostraCasca); at.iHit.setXYZW(i, o.hx, o.hy, o.anel, o.num); at.iBase.setXYZ(i, o.base.x, o.base.y, o.base.z); });
      for (const k in at) at[k].needsUpdate = true; void altura; } };
}
