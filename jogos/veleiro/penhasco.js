// Falésias de calcário: paredes esculpidas ao longo do contorno, praia e topo. Guarda também a versão lisa (camada 1 desligada).
import * as T from 'three';
import { fbm, cristas, ruido } from '../../nucleo/ruido.js';
import { suave, limitar } from '../../nucleo/util.js';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { arco } from '../../nucleo/formas.js';
import { fatiar } from '../../nucleo/ladrilhos.js';
import { COSTAS, ARCO, altura, sol, margem } from './costa.js';

const LINHAS = 22;
/** Quanto a rocha avança (+) ou recua (−) em cada ponto: lascas verticais, degraus e fendas. */
function relevo(x, y, z) {
  const veio = cristas(x * 0.030, y * 0.012, z * 0.030, 4) - 0.62, bloco = ruido(x * 0.085 + 3, y * 0.055, z * 0.085), miudo = fbm(x * 0.21, y * 0.16, z * 0.21, 3), deg = Math.sin(y * 0.34 + ruido(x * 0.02, 5, z * 0.02) * 5);
  return veio * 8.5 + Math.round(bloco * 2.2) * 0.75 + bloco * 0.7 + miudo * 1.7 + Math.max(0, deg) * 0.55;
}

export function criarPenhasco(amb, u, solDir) {
  const P = [], L = [], N0 = [], K = [], I = [], bordas = []; // posição, liso, normal lisa, (tipo, sol, abrigo)
  const face = (a, b, c, d) => I.push(a, b, c, b, d, c);
  for (const { p, porte, cx, cz } of COSTAS) {
    const n = p.length, base = P.length / 3, W = LINHAS + 4;
    for (let i = 0; i <= n; i++) {
      const q = p[i % n], rec = 25 * q.b, H = q.h, longe = q.z < -330 || Math.abs(q.x - 40) > 600, lean = Math.min(7, 18 * porte + 1.5);
      for (let r = 0; r < W; r++) {
        const v = Math.min(1, r / (LINHAS - 1)), extra = Math.max(0, r - LINHAS + 1), pe = -3.2 + 5.2 * q.b, y0 = pe + (H - pe) * v ** 0.94, dentro = rec + v ** 1.6 * lean + [0, 3.2, 8, 15, 26][extra] * Math.max(0.16, porte);
        let x = q.x - q.nx * dentro, z = q.z - q.nz * dentro, y = y0 + (extra ? extra * 1.3 * porte : 0);
        if (extra && porte < 0.4) { const f = extra / 4; x += (cx - x) * f; z += (cz - z) * f; } // agulha: o topo fecha no centro
        L.push(x, y, z); N0.push(q.nx, 0.22 * v + (extra ? 1.2 : 0), q.nz);
        const pesoR = longe ? 0 : (extra ? 0.35 : 1) * (0.25 + 0.75 * suave(-1.5, 5, y)) * (0.35 + 0.65 * Math.min(1, porte * 1.6)), d = relevo(x, y, z) * pesoR; x += q.nx * d; z += q.nz * d; y += (extra ? fbm(x * 0.09, 2, z * 0.09, 3) * 3 : fbm(x * 0.12, y * 0.1, z * 0.12, 2) * 1.4) * (longe ? 0 : 1) * suave(0, 4, y);
        P.push(x, y, z); K.push(0, 1, 1); if (r === LINHAS - 1 && !longe) bordas.push({ x: x - q.nx * 1.5, y, z: z - q.nz * 1.5, nx: q.nx, nz: q.nz, b: q.b, h: H });
      }
    }
    for (let i = 0; i < n; i++) for (let r = 0; r < W - 1; r++) { const a = base + i * W + r, b = a + W; face(a, a + 1, b, b + 1); }
    // praia: da água até o pé da parede
    let ant = -1; for (let i = 0; i <= n; i++) { const q = p[i % n]; if (q.b < 0.12) { ant = -1; continue; } const v0 = P.length / 3; for (let r = 0; r < 9; r++) { const o = -7 + r / 8 * (35 + 6 * q.b), x = q.x - q.nx * o * (o < 0 ? 1 : q.b), z = q.z - q.nz * o * (o < 0 ? 1 : q.b), y = o < 0 ? o * 0.085 : Math.min(3.3, o * 0.105) * (0.9 + fbm(x * 0.07, 0, z * 0.07, 2) * 0.35); P.push(x, y, z); L.push(x, y, z); N0.push(0, 1, 0); K.push(1, 1, 1); } if (ant >= 0) for (let r = 0; r < 8; r++) face(ant + r, ant + r + 1, v0 + r, v0 + r + 1); ant = v0; }
  }
  // platô: grade larga por dentro das ilhas grandes
  { const c = 13, n = 108, x0 = 40 - n / 2 * c, z0 = -560, m = new Map(); const vt = (i, j) => { const k = j * 1000 + i; if (m.has(k)) return m.get(k); const x = x0 + i * c, z = z0 + j * c, y = altura(x, z) - 1.2 + fbm(x * 0.05, 1, z * 0.05, 3) * 3, v = P.length / 3; P.push(x, y, z); L.push(x, y - 1, z); N0.push(0, 1, 0); K.push(2, 1, 1); m.set(k, v); return v; };
    const ok = (i, j) => margem(x0 + i * c, z0 + j * c) < -19 && altura(x0 + i * c, z0 + j * c) > 11; for (let j = 0; j < 70; j++) for (let i = 0; i < n; i++) if (ok(i, j) && ok(i + 1, j) && ok(i, j + 1) && ok(i + 1, j + 1)) face(vt(i, j), vt(i, j + 1), vt(i + 1, j), vt(i + 1, j + 1)); }
  // arco
  const ar = arco(ARCO); { const g = ar.geo, b = P.length / 3, q = g.attributes.position, nn = g.attributes.normal; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), d = relevo(x, y, z) * 0.42, nx = nn.getX(i), ny = nn.getY(i), nz = nn.getZ(i); L.push(x, y, z); N0.push(nx, ny, nz); P.push(x + nx * d, y + ny * d * 0.5, z + nz * d); K.push(0, 1, 1); } for (const i of g.index.array) I.push(b + i); }

  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  // faces para fora: confere pelo lado da normal lisa
  const nr = g.attributes.normal; { const ix = g.index.array; let troca = 0; for (let t = 0; t < ix.length; t += 3) { const s = [0, 1, 2].reduce((a, o) => a + nr.getX(ix[t + o]) * N0[ix[t + o] * 3] + nr.getY(ix[t + o]) * N0[ix[t + o] * 3 + 1] + nr.getZ(ix[t + o]) * N0[ix[t + o] * 3 + 2], 0); if (s < -0.6) { const a = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = a; troca++; } } if (troca > ix.length / 60) g.computeVertexNormals(); }
  for (let i = 0; i < K.length / 3; i++) { // sol e abrigo assados: dentro das fendas o céu aparece menos
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx = nr.getX(i), ny = nr.getY(i), nz = nr.getZ(i), av = (P[i * 3] - L[i * 3]) * N0[i * 3] + (P[i * 3 + 2] - L[i * 3 + 2]) * N0[i * 3 + 2];
    K[i * 3 + 1] = y < -0.5 ? 0.5 : sol(x + nx * 5, y + ny * 3 + 1.5, z + nz * 5, solDir); K[i * 3 + 2] = K[i * 3] === 0 ? limitar(0.62 + av * 0.11, 0.28, 1) : 1; }
  g.setAttribute('liso', new T.Float32BufferAttribute(L, 3)); g.setAttribute('nLiso', new T.Float32BufferAttribute(N0, 3)); g.setAttribute('dado', new T.Float32BufferAttribute(K, 3));

  const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...amb, ...u },
    vertexShader: /* glsl */`attribute vec3 liso,nLiso,dado; uniform float uCamada[7]; varying vec3 vP,vN,vD;
      void main(){ vec4 p=vec4(mix(liso,position,uCamada[0]),1.); vP=p.xyz; vN=normalize(mix(normalize(nLiso),normal,uCamada[0])); vD=dado; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: GLSL_AMB + /* glsl */`uniform float uCamada[7]; uniform sampler2D tCaus; uniform float uMetros; varying vec3 vP,vN,vD;
      void main(){ vec3 n=normalize(vN); vec3 V=cameraPosition-vP; float D=length(V); V/=D; bool lx=abs(n.x)>abs(n.z); float topo=smoothstep(.55,.80,abs(n.y)); vec2 pl=lx?vP.zy:vP.xy, pt=vP.xz; float tipo=vD.x;
        vec3 dX=dFdx(vP), dY=dFdy(vP); bool deCima=topo>.5; vec2 q=deCima?pt:pl, qx=deCima?dX.xz:lx?dX.zy:dX.xy, qy=deCima?dY.xz:lx?dY.zy:dY.xy;
        #define LER(s,k,o) textureGrad(s,q*(k)+(o),qx*(k),qy*(k))
        vec4 a=LER(uCampo,vec2(.011,.008),0.), b=LER(uCampo,vec2(.047,.034),.37), f=LER(uCampo,vec2(.21),.13), r1=LER(uRelevo,vec2(.050,.036),0.), r2=LER(uRelevo,vec2(.23),0.), r3=LER(uRelevo,vec2(.9),0.);
        float perto=exp(-D*.010), rui=uCamada[0]; vec2 g=((r1.xy*2.-1.)*1.05+(r2.xy*2.-1.)*.75+(r3.xy*2.-1.)*.45*perto)*rui; vec3 t=lx?vec3(0.,g.y,g.x):vec3(g.x,g.y,0.); if(topo>.5) t=vec3(g.x,0.,g.y);
        float areia=smoothstep(.5,.95,tipo)*smoothstep(1.5,1.05,tipo), mato=max(smoothstep(1.4,1.9,tipo),smoothstep(.60,.80,n.y)*(1.-areia)*smoothstep(4.,9.,vP.y));
        vec3 N=normalize(n+t*mix(.85,.16,areia));
        // calcário: creme, ocre nos escorridos, cinza no alto, fendas escuras
        float fenda=1.-smoothstep(.0,.050,abs(a.r-.5+(f.a-.5)*.10)), fenda2=1.-smoothstep(.0,.060,abs(b.r-.5+(f.r-.5)*.12)), furo=smoothstep(.62,.80,b.b*.75+f.a*.30);
        float esc=LER(uCampo,vec2(.030,.0035),0.).r, h=r1.a*.6+r2.a*.55;
        vec3 roc=mix(vec3(.37,.305,.225),vec3(.70,.625,.505),clamp(h*1.25-.12,0.,1.)); roc=mix(roc,vec3(.60,.40,.21),smoothstep(.52,.74,esc)*.62); roc=mix(roc,vec3(.47,.46,.44),smoothstep(.50,.72,a.a)*.42);
        float cav=1.-clamp(fenda*.62+fenda2*.40+furo*.35,0.,.85); roc*=mix(1.,cav,rui)*(.80+.40*r3.a*perto+.15*(1.-perto));
        float beira=smoothstep(1.7,.35,vP.y); roc=mix(roc,vec3(.13,.115,.085)*(.6+h),beira*.80); roc=mix(roc,vec3(.80,.77,.70),smoothstep(1.2,1.9,vP.y)*smoothstep(3.6,2.1,vP.y)*.30);
        vec3 are=mix(vec3(.74,.64,.48),vec3(.84,.76,.61),r2.a)*(.93+.10*r3.a); are=mix(are,vec3(.52,.45,.34),smoothstep(.42,.05,vP.y));
        vec3 terr=mix(vec3(.050,.066,.022),vec3(.115,.135,.045),clamp(b.a*.9+f.a*.5-.35,0.,1.)); terr=mix(terr,vec3(.27,.22,.13),smoothstep(.60,.72,b.r)*.6);
        vec3 real=mix(mix(roc,terr,mato),are,areia), chapa=mix(vec3(.66,.60,.47),vec3(.80,.73,.58),areia); vec3 cor=mix(chapa*(1.-.25*(1.-cav)*rui),real,uCamada[1]);
        float dif=max(dot(N,uSolDir),0.), so=mix(1.,vD.y,uCamada[4]), ab=mix(1.,vD.z*mix(1.,cav,rui),max(uCamada[1],rui*.6));
        vec3 luz=uSolCor*dif*so*2.35+mix(uAmbChao,uAmbCeu,.5+.5*N.y)*1.25*ab;
        // luz devolvida pela água e pela areia, com as cáusticas dançando ao pé da pedra
        float baixo=exp(-max(vP.y,0.)/7.); float dan=textureGrad(tCaus,(q+vec2(uTempo*.05))/uMetros*1.3,qx/uMetros*1.3,qy/uMetros*1.3).r; luz+=uCamada[6]*(vec3(.06,.42,.42)*baixo*(.45+.55*max(-N.y+.35,0.))*(.45+.55*dan*uCamada[3])+vec3(.16,.12,.08)*(1.-topo)*vD.y*.8);
        vec3 H=normalize(uSolDir+V); vec3 c=cor*luz+uSolCor*pow(max(dot(N,H),0.),36.)*beira*.35*so*uCamada[1];
        gl_FragColor=vec4(nevoa(c,vP),1.); }` });
  return { malha: fatiar(g, 130, mat), bordas, esferas: ar.esferas, tri: I.length / 3 };
}
