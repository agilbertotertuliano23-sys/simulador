// O dragão montado: couro escuro e brilhante, asas com três juntas que se fecham no mergulho, e a sombra vista do sol.
import * as T from 'three';
import { limitar, seguir } from '../../nucleo/util.js';
import { geoCorpo, geoAsa, OMBRO, COTO, PULSO } from './dragao-forma.js';
import { GLSL_COURO, escamas } from './couro.js';

const DOBRA = /* glsl */`uniform vec4 uCauda; uniform vec2 uPesc; uniform float uT;
  vec3 dobra(vec3 p){ float c=smoothstep(2.4,21.,p.z), k=1.-smoothstep(-9.5,-3.0,p.z); p.x+=uCauda.x*c*c+sin(p.z*.34-uT*1.9)*c*.95; p.y+=uCauda.y*c*c+sin(p.z*.28-uT*1.45+1.)*c*.70; p.xy+=uPesc*k*k; return p; }`;
const V_CORPO = DOBRA + 'attribute vec3 dado; varying vec3 vP,vN,vL,vM,vD; void main(){ vL=position; vM=normal; vD=dado; vec3 a=dobra(position), t=(dobra(position+vec3(0.,0.,.05))-a)/.05; vec3 n=normal; n.z-=dot(n.xy,t.xy); vec4 p=modelMatrix*vec4(a,1.); vP=p.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*p; }';
const pv = (v) => `vec2(${v[0].toFixed(3)},${v[2].toFixed(3)})`;
const V_ASA = /* glsl */`attribute vec4 osso,dado; attribute vec2 gr; uniform mat4 uJ[3]; uniform float uFecha,uEstufa,uT; varying vec3 vP,vN,vL; varying vec4 vD; varying vec2 vUv;
  void main(){ vL=position; vD=dado; vUv=uv; vec3 p=position, n=dado.w>.5?normal:normalize(normal+vec3(-gr.x,0.,-gr.y)*uEstufa); float bate=sin(dado.z*8.-uT*12.+uv.x*4.)*.07*dado.z*dado.z*dado.y; p.y+=dado.y*uEstufa+(dado.w<.5?bate:0.);
    float a=-dado.x*uFecha*.86; vec2 q=p.xz-${pv(PULSO)}; vec3 pm=p,nm=n; mat2 g=mat2(cos(a),sin(a),-sin(a),cos(a)); pm.xz=g*q+${pv(PULSO)}; nm.xz=g*n.xz; // os dedos se juntam ao fechar
    vec3 r=p*osso.x+(uJ[0]*vec4(p,1.)).xyz*osso.y+(uJ[1]*vec4(p,1.)).xyz*osso.z+(uJ[2]*vec4(pm,1.)).xyz*osso.w; vec3 m=n*osso.x+mat3(uJ[0])*n*osso.y+mat3(uJ[1])*n*osso.z+mat3(uJ[2])*nm*osso.w;
    vec4 w=modelMatrix*vec4(r,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*m); gl_Position=projectionMatrix*viewMatrix*w; }`;

export function criarDragao(amb, uVale, renderer) {
  const obj = new T.Group(), corpo = new T.Group(); obj.name = 'veiculo'; obj.rotation.order = 'YXZ'; obj.add(corpo);
  const u = { ...amb, ...uVale, uEscama: { value: escamas(renderer) }, uCauda: { value: new T.Vector4() }, uPesc: { value: new T.Vector2() }, uT: { value: 0 }, uBrasa: { value: 0 }, uSobreAgua: { value: 1 } };
  const mCorpo = new T.ShaderMaterial({ uniforms: u, vertexShader: V_CORPO, fragmentShader: GLSL_COURO + /* glsl */`varying vec3 vP,vN,vL,vM,vD;
    void main(){ vec3 n=normalize(vN), V=normalize(cameraPosition-vP), m=normalize(vM); float D=length(cameraPosition-vP), pt=exp(-D*.010);
      if(vD.y>2.5&&vD.y<3.5){ float f=smoothstep(.20,.05,abs(m.z*.3+m.y*.0)); vec3 c=vec3(2.2,.75,.08)*(.35+.65*f); gl_FragColor=vec4(nevoa(c+pow(max(dot(reflect(-V,n),uSolDir),0.),60.)*uSolCor*4.,vP),1.); return; }
      // escamas em volta do corpo: miúdas no flanco, placas no dorso, faixas largas na barriga
      float eixo=vL.z<-3.2?min((-3.2-vL.z)*.27+.05,1.22):0.; float ang=atan(vL.x,vL.y-eixo); float raio=vL.z>3.?mix(.85,.18,smoothstep(3.,20.,vL.z)):vL.z<-3.4?.50:1.05; float dorso=smoothstep(-.25,.70,m.y), ventre=smoothstep(-.35,-.80,m.y);
      vec2 q=vec2(ang*raio,vL.z); vec4 a=texture2D(uEscama,q*vec2(.30,.27)), b=texture2D(uEscama,q*vec2(.62,.56)+.37); float gr=smoothstep(.25,.85,dorso); vec4 e=mix(b,a,gr); vec2 t=(e.rg*2.-1.)*pt; float faixa=fract(vL.z*2.3); t=mix(t,vec2(0.,(faixa-.5)*-.9)*pt,ventre); float alt=mix(e.b,smoothstep(0.,.16,faixa)*.8,ventre);
      vec4 g=texture2D(uCampo,vL.zy*.11+vL.x*.07), rg=texture2D(uRelevo,vec2(ang*raio,vL.z)*.33); t+=(rg.xy*2.-1.)*.40;
      vec3 T1=normalize(cross(vec3(0.,0.,1.),n)+vec3(1e-4)), B1=normalize(cross(n,T1)); float couro=step(vD.y,.5); vec3 N=normalize(n+(T1*t.x+B1*t.y)*mix(.18,.95,couro));
      vec3 cor=mix(vec3(.120,.082,.055),vec3(.066,.041,.026),dorso); cor=mix(cor,vec3(.165,.120,.082),ventre*.8); cor*=.55+.95*e.a*.5+.35*g.b; cor=mix(cor,vec3(.115,.050,.028),smoothstep(.55,.85,g.r)*.35*(1.-dorso)); cor*=mix(.30,1.12,smoothstep(.12,.62,mix(.62,alt,pt)));
      float rug=mix(.68,.43,smoothstep(.25,.75,alt))+(g.a-.5)*.18; float f0=.055;
      if(couro<.5){ if(vD.y<1.5){ cor=mix(vec3(.040,.031,.026),vec3(.150,.118,.088),smoothstep(.25,1.,vD.z))*(.65+.6*texture2D(uCampo,vL.zy*.9+vL.x).r); rug=.36; } else if(vD.y<2.5){ cor=vec3(.022,.018,.016); rug=.24; } else { cor=vec3(.46,.40,.29); rug=.32; } f0=.06; }
      float sol=propria(vP,n); vec3 c=iluminar(cor,N,V,vP,clamp(rug+(1.-pt)*.22,.2,.9),f0,vD.x*mix(.55,1.,alt),sol);
      float gar=(1.-smoothstep(-9.2,-5.2,vL.z))*(1.-smoothstep(-.55,.10,vL.y-eixo)); c+=vec3(3.4,.80,.09)*uBrasa*gar*(1.-smoothstep(.15,.60,alt))*couro; c+=vec3(2.6,.7,.08)*uBrasa*smoothstep(-9.2,-10.2,vL.z)*(1.-smoothstep(.80,1.02,vL.y))*couro;
      gl_FragColor=vec4(nevoa(c,vP),1.); }` });
  const asaMat = (j) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...u, uJ: { value: j }, uFecha: { value: 0 }, uEstufa: { value: 0.8 } }, vertexShader: V_ASA, fragmentShader: GLSL_COURO + /* glsl */`varying vec3 vP,vN,vL; varying vec4 vD; varying vec2 vUv;
    void main(){ vec3 n=normalize(vN), V=normalize(cameraPosition-vP); float D=length(cameraPosition-vP), pt=exp(-D*.010); vec3 dx=dFdx(vP),dy=dFdy(vP); vec3 X=normalize(cross(n,vec3(0.,0.,1.))+vec3(1e-4)), Z=normalize(cross(X,n)); vec4 g=texture2D(uCampo,vL.xz*.052), g2=texture2D(uCampo,vL.xz*.21+.2); vec3 c;
      if(vD.w>.5){ vec4 e=texture2D(uEscama,vec2(vUv.x*.12,vUv.y*.10)); vec3 N=normalize(n+(X*(e.r*2.-1.)+Z*(e.g*2.-1.))*.75*pt); vec3 cor=vD.w>1.5?vec3(.020,.017,.015):mix(vec3(.050,.036,.027),vec3(.115,.080,.055),g2.r)*(.6+.6*e.a); cor*=vD.w>1.5?1.:mix(.4,1.1,smoothstep(.1,.6,mix(.6,e.b,pt))); c=iluminar(cor,N,V,vP,vD.w>1.5?.32:.52,.050,.85,propria(vP,n)); }
      else { if(vD.z>.975&&g2.r>.58) discard;
        // pregas: saem do pulso e acompanham os dedos; rugas finas atravessadas
        vec2 w=vL.xz-${pv(PULSO)}; float rr=length(w), an=atan(w.y,w.x); vec4 p1=texture2D(uRelevo,vec2(an*1.05,rr*.030)), p2=texture2D(uRelevo,vec2(an*2.9,rr*.085)+.4), p3=texture2D(uRelevo,vL.xz*.42), p4=texture2D(uEscama,vL.xz*.55); float per=smoothstep(.2,2.2,rr);
        vec2 rad=normalize(w+vec2(1e-4)), tan_=vec2(-rad.y,rad.x); vec4 p5=texture2D(uRelevo,vL.xz*.16+.3); vec2 t=tan_*((p1.x*2.-1.)*.40+(p2.x*2.-1.)*.16*pt)*per+(p5.xy*2.-1.)*.24*(.4+.6*pt)+(p3.xy*2.-1.)*.38*pt+(p4.rg*2.-1.)*.34*pt; float lado=dot(n,V)<0.?-1.:1.; vec3 nf=n*lado; vec3 N=normalize(nf+(vec3(1.,0.,0.)*t.x+vec3(0.,0.,1.)*t.y)*.70);
        float veia=(1.-smoothstep(.0,.045,abs(g2.r-.5)))*.6+(1.-smoothstep(0.,.03,abs(g.r-.5)))*.8; float grosso=clamp(1.-vD.y*1.25,0.,1.); grosso*=grosso; float dobra=p1.a*.6+p2.a*.4;
        vec3 cor=mix(vec3(.052,.035,.026),vec3(.128,.084,.056),smoothstep(.25,.80,g.b*.55+g2.b*.35+dobra*.14)); cor*=.70+.50*g2.b; cor*=mix(1.,mix(.62,1.08,smoothstep(.1,.6,p4.b)),pt); cor=mix(cor,cor*vec3(1.25,.80,.62),smoothstep(.5,.8,g.r)*.5); cor=mix(cor,vec3(.040,.026,.020),clamp(grosso*.45+veia*.30+smoothstep(.90,1.,vD.z)*.6,0.,.85));
        float sol=propria(vP,nf*1.4); c=iluminar(cor,N,V,vP,(.50+.16*g2.a),.045,.92,sol);
        // luz que atravessa a pele
        float tr=max(-dot(n*lado,uSolDir),0.), so=propria(vP,-nf*2.5); vec3 passa=mix(vec3(.80,.215,.060),vec3(.16,.030,.016),clamp(veia*.7+grosso*.7+(1.-dobra)*.35,0.,1.)); c+=uSolCor*passa*pow(tr,.75)*(.16+.42*g.b*g.b+.12*dobra)*so; }
      gl_FragColor=vec4(nevoa(c,vP),1.); }` });
  const juntas = [0, 1].map(() => [new T.Matrix4(), new T.Matrix4(), new T.Matrix4()]), gA = geoAsa(), tronco = new T.Mesh(geoCorpo(), mCorpo), asas = juntas.map((j, i) => { const m = new T.Mesh(gA, asaMat(j)); m.scale.x = i ? -1 : 1; corpo.add(m); return m; }); corpo.add(tronco); const pecas = [tronco, ...asas]; for (const m of pecas) m.frustumCulled = false;

  // visto do sol: r = profundidade, a = cobertura. Serve ao chão, à água, às árvores e ao próprio dragão.
  const SO = 'void main(){ gl_FragColor=vec4(gl_FragCoord.z,0.,0.,1.); }', reais = pecas.map((m) => m.material), sombras = reais.map((m) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uT: m.uniforms.uT, uCauda: u.uCauda, uPesc: u.uPesc, uJ: m.uniforms.uJ, uFecha: m.uniforms.uFecha, uEstufa: m.uniforms.uEstufa }, vertexShader: m.vertexShader, fragmentShader: SO }));
  const alvo = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType, stencilBuffer: false }), cs = new T.OrthographicCamera(-25, 25, 25, -25, 40, 120), sc = new T.Scene(), limpa = new T.Color(); uVale.uVulto.value = null;
  function sombra(r, sol) { cs.position.copy(obj.position).addScaledVector(sol, 80); cs.up.set(0, 1, 0); cs.lookAt(obj.position); cs.updateMatrixWorld(); cs.updateProjectionMatrix(); u.uMVulto.value.multiplyMatrices(cs.projectionMatrix, cs.matrixWorldInverse); const pai = obj.parent, a = r.getClearAlpha(), rt = r.getRenderTarget(); r.getClearColor(limpa); pecas.forEach((m, i) => { m.material = sombras[i]; }); sc.add(obj); r.setRenderTarget(alvo); r.setClearColor(0, 0); r.clear(); r.render(sc, cs); pai.add(obj); pecas.forEach((m, i) => { m.material = reais[i]; }); r.setRenderTarget(rt); r.setClearColor(limpa, a); uVale.uVulto.value = alvo.texture; }

  const E = new T.Euler(), M = new T.Matrix4(), A = new T.Matrix4(), B = new T.Matrix4(), est = { fecha: 0, amp: 0.3, fase: 0 };
  const gira = (m, pivo, x, y, z) => m.makeTranslation(...pivo).multiply(M.makeRotationFromEuler(E.set(x, y, z, 'YZX'))).multiply(A.makeTranslation(-pivo[0], -pivo[1], -pivo[2]));
  return { obj, corpo, u, est, sombra,
    /** v: voo. Devolve true no instante em que as asas empurram o ar (para o som). */
    atualizar(dt, t, v) {
      u.uT.value = t; u.uSobreAgua.value = seguir(u.uSobreAgua.value, v.chao < 0 ? limitar(1.2 - v.pos.y / 160, 0, 1) : 0, 2, dt); est.fecha = seguir(est.fecha, v.fecha, 3.2, dt); est.amp = seguir(est.amp, v.bate, 2.4, dt); const w = 4.9 + est.amp * 1.9, antes = est.fase; est.fase += dt * w * (est.amp > 0.12 ? 1 : 0.35); const s = Math.sin(est.fase), F = est.fecha, a = est.amp * (1 - F * 0.8) + 0.05, sobe = Math.max(0, Math.cos(est.fase)) * est.amp;
      for (let i = 0; i < 2; i++) { const j = juntas[i], l = i ? -1 : 1, tor = v.rolo * l * 0.10, fe = Math.min(1, F + sobe * 0.18); const z1 = 0.30 + s * 0.60 * a - F * 0.20 + tor, z2 = -0.24 * (1 - F) + Math.sin(est.fase - 0.8) * 0.36 * a, z3 = -0.40 * (1 - F) - 0.2 * F + Math.sin(est.fase - 1.55) * 0.62 * a + F * 0.20 - tor * 1.4; const inc = 0.13 * (1 - F) - Math.cos(est.fase) * 0.22 * a; gira(j[0], OMBRO, inc, -0.80 * fe - 0.05, z1); j[1].copy(j[0]).multiply(gira(B, COTO, 0, 1.25 * fe, z2)); j[2].copy(j[1]).multiply(gira(B, PULSO, inc * 0.6, -1.95 * fe - 0.06, z3)); }
      for (const m of [asas[0], asas[1]]) { m.material.uniforms.uFecha.value = F; m.material.uniforms.uEstufa.value = (0.85 - Math.cos(est.fase) * 0.95 * est.amp) * (1 - F * 0.6); }
      corpo.position.y = -Math.sin(est.fase - 0.5) * 0.6 * est.amp; corpo.rotation.x = Math.cos(est.fase - 0.4) * 0.045 * est.amp; const c = u.uCauda.value, p = u.uPesc.value; c.x = seguir(c.x, -v.rolo * 4.2, 1.6, dt); c.y = seguir(c.y, -v.vira * 3.6 - 0.5, 1.6, dt); p.x = seguir(p.x, v.rolo * 1.3, 2.2, dt); p.y = seguir(p.y, v.vira * 1.5 - 0.2 - est.amp * s * 0.2, 2.2, dt); u.uBrasa.value = seguir(u.uBrasa.value, v.fogo, 7, dt);
      return Math.floor((antes - 1.1) / 6.2832) !== Math.floor((est.fase - 1.1) / 6.2832) && est.amp > 0.25;
    } };
}
