// O carro do jogador: casca que se transforma, rodas, molas e as setas de força do raio-X.
import * as T from 'three';
import { juntar, pintar, mover, caixa, cilindro } from '../../nucleo/geo.js';
import { mistura, seguir, suave } from '../../nucleo/util.js';
import { CORPOS, malhaCorpo, grade } from './carro-forma.js';
import { GLSL_CENA, matPeca } from './luz.js';

/** Material da carroceria. Vidro, faróis, frestas e arcos de roda são recortados no shader, nas coordenadas da própria forma. */
export function matCasca(luz, op = {}) {
  const u = { ...luz, uMorfo: { value: 0 }, uCorC: { value: new T.Color(op.cor ?? 0x1746d8) }, uFreio: { value: 0 }, uRX: { value: 0 }, uEixo: { value: new T.Vector4(-1.27, 1.2, 0.395, 0.345) }, uLant: { value: new T.Vector4(0.735, 0.026, 0.80, 0) }, uFarol: { value: new T.Vector3(0.6, 0.085, 0.62) }, uVidro: { value: new T.Vector2(0.634, 0.785) }, uBase: { value: 0.18 }, uTras: { value: 0 }, uSujo: { value: 0 }, uGrade: { value: new T.Vector2(op.nt ?? 132, op.nv ?? 44) } };
  return new T.ShaderMaterial({ uniforms: u, defines: op.morfo ? { MORFO: 1 } : {}, side: T.DoubleSide,
    vertexShader: /* glsl */`attribute vec2 tv; varying vec3 vL,vNl,vP,vN; varying vec2 vTv; varying float vOnda; varying vec4 vCor; uniform vec3 uCorC; uniform float uFreio;
      #ifdef MORFO
        attribute vec3 posB,norB; uniform float uMorfo;
      #endif
      #ifdef USE_INSTANCING
        attribute vec4 corI;
      #endif
      void main(){ vec3 p=position,n=normal; vTv=tv; vOnda=0.; vCor=vec4(uCorC,uFreio);
      #ifdef MORFO
        float k=clamp(uMorfo*1.5-tv.x*.5,0.,1.); k=k*k*(3.-2.*k); p=mix(p,posB,k); n=normalize(mix(n,norB,k)); vOnda=uMorfo>0.&&uMorfo<1.?4.*k*(1.-k):0.; p+=n*vOnda*.045*sin(tv.y*62.+tv.x*90.);
      #endif
        vL=p; vNl=n; vec4 w=vec4(p,1.);
      #ifdef USE_INSTANCING
        w=instanceMatrix*w; n=mat3(instanceMatrix)*n; vCor=corI;
      #endif
        w=modelMatrix*w; vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: GLSL_CENA + /* glsl */`varying vec3 vL,vNl,vP,vN; varying vec2 vTv; varying float vOnda; varying vec4 vCor;
      uniform vec4 uEixo,uLant; uniform vec3 uFarol; uniform vec2 uVidro,uGrade; uniform float uRX,uBase,uTras,uSujo;
      float faixa(float a,float b,float v,float s){ return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v)); }
      void main(){
        float ax=abs(vL.x); vec2 z=vL.zy; float da=min(length(z-vec2(uEixo.x,uEixo.w)),length(z-vec2(uEixo.y,uEixo.w)))-uEixo.z; if(da<0.&&ax>.42) discard;
        if(uRX>.01&&hash2(gl_FragCoord.xy)<uRX*1.05) discard;
        vec3 n=normalize(vN), nl=normalize(vNl), V=normalize(cameraPosition-vP); if(!gl_FrontFacing){ n=-n; }
        float t=vTv.x, v=vTv.y, st=max(fwidth(t),.0006), sv=max(fwidth(v),.001);
        // vidros
        float cab=faixa(.392,.742,t,st)*faixa(.525,.728,v,sv)*(1.-faixa(.572,.580,t,st)); float frente=faixa(.349,.452,t,st)*smoothstep(.768-sv,.768+sv,v), tras=faixa(uVidro.x,uVidro.y,t,st)*smoothstep(.782-sv,.782+sv,v); float porta=uTras*step(.4,nl.z)*faixa(1.34,1.98,vL.y,.01)*(1.-smoothstep(.70,.71,ax));
        float vidro=clamp(cab+frente+tras+porta,0.,1.); float moldura=clamp(faixa(.386,.750,t,st)*faixa(.514,.740,v,sv)+faixa(.343,.458,t,st)*smoothstep(.756-sv,.756+sv,v)+faixa(uVidro.x-.008,uVidro.y+.008,t,st)*smoothstep(.768-sv,.768+sv,v),0.,1.)*(1.-vidro);
        // luzes
        float tr=smoothstep(.10,.30,nl.z)*step(0.,vL.z), fr0=smoothstep(.12,.30,-nl.z)*step(vL.z,0.); float dl=abs(vL.y-uLant.x); float lant=tr*(1.-smoothstep(uLant.y-.004,uLant.y+.004,dl))*(1.-smoothstep(uLant.z-.01,uLant.z+.01,ax))*smoothstep(uLant.w-.01,uLant.w+.01,ax); float poco=tr*(1.-smoothstep(uLant.y+.018,uLant.y+.026,dl))*(1.-smoothstep(uLant.z+.01,uLant.z+.03,ax))*(1.-lant);
        vec2 qf=vec2((ax-uFarol.z)/.17,(vL.y-uFarol.x)/uFarol.y); float rf=length(qf); float farol=step(vL.z,-.8)*smoothstep(-.05,.10,-nl.z+nl.y*.3)*(1.-smoothstep(.94,1.02,rf));
        // partes pretas: difusor, entradas de ar, frestas
        float preto=tr*(1.-smoothstep(uBase+.215,uBase+.225,vL.y))*step(1.2,vL.z)+fr0*faixa(uBase+.04,uBase+.17,vL.y,.006)*(1.-smoothstep(.58,.60,ax))+(1.-smoothstep(uBase+.028,uBase+.036,vL.y)); preto=clamp(preto+moldura+smoothstep(.030,.020,da)*step(.42,ax)*.85+poco,0.,1.);
        float fresta=max(max(faixa(.3795,.3815,t,st),faixa(.5985,.6005,t,st))*step(v,.52)*step(.10,v),max(faixa(.075,.0765,t,st)*step(.4,v),faixa(.10,.345,t,st)*faixa(.598,.602,v,sv))); fresta=max(fresta,faixa(.915,.9165,t,st)*step(.30,v)); fresta=max(fresta,faixa(.82,.90,t,st)*step(.80,v)*smoothstep(.32,.42,abs(fract(t*220.)-.5))*step(uVidro.y,.80));
        vec2 pl=vec2(vL.x/.255,(vL.y-uBase-.34)/.062); float placa=tr*step(1.5,vL.z)*(1.-step(1.,max(abs(pl.x),abs(pl.y)))); float letra=placa*step(.28,abs(pl.x*0.+pl.y))*0.+placa*step(abs(pl.y),.55)*step(abs(pl.x),.82)*step(.45,hash2(floor(vec2(pl.x*14.,pl.y*4.))));
        vec3 tinta=vCor.rgb; vec3 cor=mix(tinta,vec3(.012),preto); cor=mix(cor,vec3(.008),fresta*.9); cor=mix(cor,vec3(.010,.012,.014),vidro); cor=mix(cor,mix(vec3(.62),vec3(.05),letra),placa);
        // neve e sujeira de estrada
        float nz=texture2D(uCampo,vL.xz*.55+vL.y*.3).b*.6+texture2D(uCampo,vL.zy*2.1+.3).r*.4; float suja=smoothstep(.35,.75,nz+.42*smoothstep(1.0,.25,vL.y)*(tr+.5)-.18); float neve=uNeveQ*clamp(smoothstep(.62,.95,n.y+(nz-.5)*.9)*.9+suja*.85,0.,1.)*(1.-vidro*.6)*(1.-lant)*(1.-farol*.7); cor=mix(cor,vec3(.78,.80,.83),neve);
        // luz
        float metal=(1.-preto)*(1.-vidro)*(1.-placa)*(1.-neve); float lustro=clamp(metal+vidro+preto*.25,0.,1.)*(1.-neve*.9); float nv=max(dot(n,V),.02), fr=.045+.955*pow(1.-nv,5.); vec3 R=reflect(-V,n); vec2 q=naPista(vP);
        float ao=mix(.42,1.,smoothstep(-.9,.35,nl.y+smoothstep(.1,.9,vL.y)*.7)); vec3 chao=(uAmbCeu*.10+uSolCor*max(uSolDir.y,0.)*.12)*(1.+uNeveQ*3.); vec3 amb_=mix(uAmbChao+chao,uAmbCeu,n.y*.5+.5)*1.75*ao; float ls=max(dot(n,uSolDir),0.);
        float ps=postes(q)*uNoite; vec3 dif=uSolCor*ls*3.0+amb_+LAMP*ps*(.25+.75*max(n.y,0.))*.75;
        vec3 env=mundoR(R,chao)+LAMP*espelhoPostes(vP,R,q,1.1)*uNoite*7.; float br=pow(max(dot(normalize(uSolDir+V),n),0.),420.)*5.+pow(max(dot(normalize(uSolDir+V),n),0.),40.)*.22;
        vec3 c=cor*dif*(1.-metal*.35)+env*fr*lustro+tinta*env*metal*.42*ao+uSolCor*br*lustro;
        float dentro=vidro*(1.-fr); c=mix(c,c*.6+vec3(.010,.011,.013)*(amb_*2.+uSolCor),dentro*.5);
        // lanternas e faróis
        float listra=.75+.25*smoothstep(.2,.4,abs(fract(vL.x*26.)-.5)); vec3 verm=vec3(1.,.035,.025); c=mix(c,verm*(.9+uNoite*1.6+vCor.a*6.)*listra+env*fr*.6,lant); float olho=smoothstep(.55,.35,rf); c=mix(c,vec3(.05,.055,.06)+env*.35+vec3(1.,.96,.88)*olho*(1.2+uNoite*9.),farol);
        c=nevoa(c,vP); float fio=linhas(vTv*uGrade*vec2(1.,1.),1.); vec3 tintaC=mix(cor,verm,lant); tintaC=mix(tintaC,vec3(.8),farol*olho); c=compor(c,tintaC,n,fio,ao*(1.-fresta*.6)*(1.-vidro*.18)*(1.-preto*.25),vP);
        c+=vec3(.15,.75,1.2)*vOnda*(.25+fio*1.6); gl_FragColor=vec4(c,1.); }` });
}

const raioX = (luz, casca) => new T.ShaderMaterial({ uniforms: casca.uniforms, defines: { MORFO: 1 }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: casca.vertexShader,
  fragmentShader: GLSL_CENA + /* glsl */`varying vec3 vL,vNl,vP,vN; varying vec2 vTv; varying float vOnda; varying vec4 vCor; uniform float uRX; uniform vec2 uGrade;
    void main(){ vec3 n=normalize(vN), V=normalize(cameraPosition-vP); float f=pow(1.-abs(dot(n,V)),2.4); float fio=linhas(vTv*uGrade*vec2(.5,.5),1.); float cx=max(smoothstep(.006,.002,abs(vTv.x-.38)),smoothstep(.006,.002,abs(vTv.x-.60)))*step(vTv.y,.75)+smoothstep(.010,.004,abs(vTv.y-.52))+smoothstep(.010,.004,abs(vTv.y-.735))*step(.36,vTv.x)*step(vTv.x,.78);
      gl_FragColor=vec4((vec3(.16,.62,.80)*(f*.75+fio*.13)+vec3(.55,.95,1.)*min(cx,1.)*.45)*uRX,1.); }` });

/** Roda completa, com o eixo em X. Raio 1; largura relativa ao raio. */
export function geoRoda(seg = 40, raios = 10, larg = 0.40) {
  const pneu = new T.LatheGeometry([[0.70, -larg], [0.86, -larg * 1.02], [0.965, -larg * 0.86], [1, -larg * 0.62], [1, larg * 0.62], [0.965, larg * 0.86], [0.86, larg * 1.02], [0.70, larg]].map(([r, x]) => new T.Vector2(r, x)), seg); pneu.rotateZ(Math.PI / 2);
  const partes = [pintar(pneu, 0x0b0b0c), cilindro(0.715, 0.70, larg * 1.7, [0, 0, 0], [0, 0, Math.PI / 2], 0x1b1c1f, seg, true), cilindro(0.60, 0.60, 0.07, [larg * 0.25, 0, 0], [0, 0, Math.PI / 2], 0x4a4c50, seg)];
  for (const s of [1]) { for (let i = 0; i < raios; i++) { const a = i / raios * Math.PI * 2; partes.push(caixa(0.09, 0.70, 0.085, [s * larg * 0.72, Math.cos(a) * 0.36, Math.sin(a) * 0.36], [a, 0, 0], 0x63666b)); } partes.push(cilindro(0.12, 0.12, 0.12, [s * larg * 0.74, 0, 0], [0, 0, Math.PI / 2], 0x2a2b2e, 14)); const aro = new T.TorusGeometry(0.70, 0.030, 6, seg).rotateY(Math.PI / 2).translate(s * larg * 0.92, 0, 0); partes.push(pintar(aro, 0x85888d)); }
  return juntar(partes);
}

const DENTRO = [0, 0, 0.58, 0.30];
export const NOMES = ['turbo', 'lamina', 'bruta', 'classico'];
const VIDRO = { turbo: [0.634, 0.785], lamina: [0.636, 0.755], bruta: [0.808, 0.922], classico: [0.634, 0.785], seda: [0.634, 0.785], furgao: [2, 2.1] };
export function ajustarForma(u, nome) { const c = CORPOS[nome]; u.uEixo.value.set(c.eixos[0], c.eixos[1], c.arco, c.roda); u.uLant.value.set(...c.lanterna, nome === 'seda' ? 0.44 : nome === 'furgao' ? 0.74 : DENTRO[NOMES.indexOf(nome)] || 0); u.uFarol.value.set(...c.farol); u.uVidro.value.set(...VIDRO[nome]); u.uBase.value = c.l[2][3]; u.uTras.value = nome === 'furgao' ? 1 : 0; }

export function criarCarro(luz) {
  const obj = new T.Group(), corpo = new T.Group(); obj.name = 'veiculo'; obj.rotation.order = corpo.rotation.order = 'YXZ'; obj.add(corpo);
  const NT = 132, NV = 44, formas = NOMES.map((n) => { const m = malhaCorpo(n, NT, NV); return { p: new T.BufferAttribute(m.p, 3), n: new T.BufferAttribute(m.n, 3) }; }), g0 = grade(NT, NV), g = new T.BufferGeometry();
  g.setAttribute('tv', new T.BufferAttribute(g0.uv, 2)); g.setIndex(g0.idx); g.setAttribute('position', formas[0].p); g.setAttribute('normal', formas[0].n); g.setAttribute('posB', formas[0].p); g.setAttribute('norB', formas[0].n); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.6, 0), 3.4);
  const casca = matCasca(luz, { morfo: true }), u = casca.uniforms, lata = new T.Mesh(g, casca), rx = new T.Mesh(g, raioX(luz, casca)); rx.renderOrder = 30; corpo.add(lata, rx);
  const peca = matPeca(luz, { brilho: 0.4, dupla: true }), pecaRX = matPeca(luz, { brilho: 0.2 }), assoalho = new T.Mesh(caixa(1.24, 0.34, 3.7, [0, 0.36, 0], [0, 0, 0], 0x060607), peca); corpo.add(assoalho);
  // retrovisores, asa e escapes mudam de lugar com a forma
  const espelho = juntar([pintar(mover(new T.SphereGeometry(1, 16, 10), [0, 0, 0], [0, 0, 0], [0.105, 0.062, 0.075]), 0x101216), caixa(0.10, 0.018, 0.05, [-0.12, -0.03, 0], [0, 0, 0.2], 0x0c0d0f)]), esp = [1, -1].map((s) => { const m = new T.Mesh(espelho, peca); m.scale.x = s; m.material = matPeca(luz, { brilho: 0.8, dupla: true }); corpo.add(m); return m; });
  const uAsa = matPeca(luz, { brilho: 0.7 }), asa = new T.Mesh(juntar([caixa(1, 0.016, 0.55, [0, 0.002, -0.22], [0.05, 0, 0], 0x101216), caixa(1, 0.012, 0.50, [0, 0.022, 0.24], [-0.09, 0, 0], 0x101216)]), uAsa), pes = new T.Mesh(juntar([-1, 1].map((s) => caixa(0.02, 1, 0.12, [s * 0.36, -0.5, 0], [0, 0, 0], 0x0c0d0f))), peca), abas = new T.Mesh(juntar([-1, 1].map((s) => caixa(0.012, 0.13, 1, [s * 0.5, 0, 0], [0, 0, 0], 0x101216))), peca); corpo.add(asa, pes, abas);
  const cano = juntar([cilindro(0.052, 0.052, 0.12, [0, 0, 0], [Math.PI / 2, 0, 0], 0x4d5055, 20, true), cilindro(0.046, 0.046, 0.02, [0, 0, 0], [Math.PI / 2, 0, 0], 0x030303, 20)]), esc = [-1, 1].flatMap((s) => [0, 1].map((k) => { const m = new T.Mesh(cano, matPeca(luz, { brilho: 0.9, dupla: true })); m.userData.s = s; m.userData.k = k; corpo.add(m); return m; }));
  const pocoG = juntar([pintar(new T.CylinderGeometry(1, 1, 1, 28, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), 0x050506), pintar(new T.CircleGeometry(1, 28, 0, Math.PI).rotateY(Math.PI / 2).translate(-0.5, 0, 0), 0x050506)]);
  const roda = geoRoda(), rodas = [0, 1, 2, 3].map(() => { const eixo = new T.Group(), m = new T.Mesh(roda, matPeca(luz, { brilho: 0.7, dupla: true })); const poco = new T.Mesh(pocoG, peca); eixo.add(m); obj.add(eixo); corpo.add(poco); return { eixo, m, poco }; });
  // raio-X: molas, carga (branca), força no asfalto (vermelha) e o círculo de aderência
  const fx = new T.Group(); fx.visible = false; obj.add(fx); const basico = (cor) => new T.MeshBasicMaterial({ color: new T.Color(...cor), transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending });
  const heli = new T.TubeGeometry(new (class extends T.Curve { getPoint(k, a = new T.Vector3()) { const q = k * Math.PI * 14; return a.set(Math.cos(q) * 0.085, k, Math.sin(q) * 0.085); } })(), 150, 0.013, 6), matMola = basico([1.6, 0.75, 0.12]), matCarga = basico([1.3, 1.5, 1.6]), matForca = basico([2.4, 0.16, 0.08]), matCirc = basico([0.08, 0.75, 0.62]);
  const seta = juntar([new T.CylinderGeometry(0.014, 0.014, 0.86, 8).translate(0, 0.43, 0), new T.ConeGeometry(0.045, 0.14, 12).translate(0, 0.93, 0)]), circ = juntar([new T.RingGeometry(0.985, 1.0, 72).rotateX(-Math.PI / 2), ...Array.from({ length: 24 }, (_, i) => new T.PlaneGeometry(0.012, 0.06).rotateX(-Math.PI / 2).translate(0, 0, 0.96).rotateY(i / 24 * Math.PI * 2))]);
  const cantos = [0, 1, 2, 3].map(() => { const o = { mola: new T.Mesh(heli, matMola), carga: new T.Mesh(seta, matCarga), forca: new T.Mesh(seta, matForca), circ: new T.Mesh(circ, matCirc) }; for (const m of Object.values(o)) { m.renderOrder = 34; fx.add(m); } return o; });
  const sombra = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), matSombra(luz)); sombra.renderOrder = 2; obj.add(sombra);

  let de = 0, para = 0, k = 1; const at = {}, junta = (a, b, f) => { const A = CORPOS[NOMES[a]], B = CORPOS[NOMES[b]], m = (x, y) => (Array.isArray(x) ? x.map((q, i) => mistura(q, y[i], f)) : mistura(x, y, f)); for (const c of ['roda', 'eixos', 'bitola', 'arco', 'lanterna', 'farol', 'asa', 'escape', 'retro']) at[c] = m(A[c], B[c]); at.vidro = m(VIDRO[NOMES[a]], VIDRO[NOMES[b]]); at.base = m(A.l[2][3], B.l[2][3]); at.cauda = m(A.l[8][1], B.l[8][1]); };
  const CORES = [0x0b2fae, 0xc83c06, 0x1f4f31, 0x930a12].map((c) => new T.Color(c)), cor = new T.Color();
  function medidas() {
    const f = suave(0, 1, k); junta(de, para, f); u.uMorfo.value = k >= 1 ? 0 : k; u.uEixo.value.set(at.eixos[0], at.eixos[1], at.arco, at.roda); u.uLant.value.set(at.lanterna[0], at.lanterna[1], at.lanterna[2], mistura(DENTRO[de], DENTRO[para], f)); u.uFarol.value.set(...at.farol); u.uVidro.value.set(...at.vidro); u.uBase.value = at.base; u.uCorC.value.copy(cor.lerpColors(CORES[de], CORES[para], f));
    esp.forEach((m, i) => m.position.set((i ? -1 : 1) * (at.retro[0] + 0.03), at.retro[1], at.retro[2])); asa.position.set(0, at.asa[0] + 0.03, at.asa[1]); asa.scale.set(at.asa[2], 1, at.asa[3]); pes.position.set(0, at.asa[0] + 0.03, at.asa[1]); pes.scale.set(at.asa[2], 0.22, 1); abas.position.copy(asa.position); abas.scale.set(at.asa[2], at.asa[4], at.asa[3] * 1.05);
    esc.forEach((m) => m.position.set(m.userData.s * (at.escape[1] + (m.userData.k - 0.5) * 0.13), at.escape[0], at.cauda - 0.05)); assoalho.position.y = at.base - 0.16; sombra.scale.set(2.9, 1, 5.9);
  }
  medidas();
  return { obj, corpo, u, asa, esc, cantos, get medida() { return at; }, get tipo() { return para; }, get mudando() { return k < 1; },
    vestir(i) { de = para = i; k = 1; g.setAttribute('position', formas[i].p); g.setAttribute('normal', formas[i].n); g.setAttribute('posB', formas[i].p); g.setAttribute('norB', formas[i].n); medidas(); },
    mudar(i) { if (i === para) return; de = para; para = i; k = 0; g.setAttribute('position', formas[de].p); g.setAttribute('normal', formas[de].n); g.setAttribute('posB', formas[para].p); g.setAttribute('norB', formas[para].n); medidas(); },
    /** c: estado da física. x: quanto do raio-X aparece (0..1). */
    atualizar(dt, c, x) {
      if (k < 1) { k = Math.min(1, k + dt / 1.15); medidas(); if (k >= 1) { de = para; g.setAttribute('position', formas[para].p); g.setAttribute('normal', formas[para].n); } }
      corpo.position.y = c.alto; corpo.rotation.set(c.arf, 0, c.rol); u.uFreio.value = seguir(u.uFreio.value, c.freando ? 1 : 0, 14, dt); u.uRX.value = x; rx.visible = x > 0.01; lata.visible = x < 0.985; for (const m of [assoalho, asa, pes, abas, ...esp, ...esc]) m.visible = x < 0.5; fx.visible = x > 0.02;
      rodas.forEach((r, i) => { const l = i % 2 ? 1 : -1, t = i > 1 ? 1 : 0; r.eixo.position.set(l * at.bitola, at.roda, at.eixos[t]); r.eixo.rotation.y = (l < 0 ? Math.PI : 0) - (t ? 0 : c.esterco); r.m.rotation.x = l < 0 ? c.giro : -c.giro; r.m.scale.setScalar(at.roda); r.poco.visible = x < 0.5; r.poco.position.set(l * (at.bitola - 0.10), at.roda, at.eixos[t]); r.poco.scale.set(l * 0.40, at.arco * 1.01, at.arco * 1.01);
        const q = cantos[i], b = at.roda + 0.05, comp = 0.44 - c.mola[i]; q.mola.position.set(l * (at.bitola - 0.24), b, at.eixos[t]); q.mola.scale.set(1, comp, 1); const g4 = c.cargas[i] / (c.massa * 9.81 / 4); q.carga.position.set(l * at.bitola, 0.02, at.eixos[t]); q.carga.scale.set(1.3, 0.75 * g4, 1.3); q.circ.position.set(l * at.bitola, 0.03, at.eixos[t]); q.circ.scale.setScalar(Math.max(0.05, 0.62 * g4 * c.aderencia)); const fxz = c.forcas[i], m = Math.hypot(fxz[0], fxz[1]); q.forca.position.set(l * at.bitola, 0.05, at.eixos[t]); q.forca.scale.set(1.6, Math.max(0.001, m * 0.62), 1.6); q.forca.quaternion.setFromUnitVectors(CIMA, dir.set(fxz[0] / (m || 1), 0, -fxz[1] / (m || 1) || 1e-6).normalize()); });
      for (const m of [matMola, matCarga, matForca, matCirc]) m.opacity = x;
    } };
}
const CIMA = new T.Vector3(0, 1, 0), dir = new T.Vector3();

/** Sombra de contato: mancha macia sob o carro, puxada para o lado oposto ao sol. */
export function matSombra(luz) {
  return new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: luz, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv*2.-1.; vec4 p=vec4(position,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      p=modelMatrix*p; p.y+=.025; vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: GLSL_CENA + `varying vec2 vUv; varying vec3 vP; void main(){ vec2 q=abs(vUv)-vec2(.46,.62); float d=length(max(q,0.))+min(max(q.x,q.y),0.); float a=smoothstep(.36,-.18,d); a*=a; float e=estagio(vP); if(e<.5) discard; gl_FragColor=vec4(0.,0.,0.,a*mix(.88,.55,uNeveQ)*exp(-length(vP-cameraPosition)*.004)); }` });
}
