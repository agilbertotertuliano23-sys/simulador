// Nuvens de volume: cachos de flocos iluminados pelo sol, ordenados de trás para a frente.
import * as T from 'three';
import { sorteio } from '../../nucleo/ruido.js';
import { GLSL_SINAL } from './luz.js';

export function criarNuvens(u) {
  const r = sorteio(23), r1 = () => r() * 2 - 1, F = [], nuvem = (x, y, z, rx, ry, rz, n) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()), topo = r() ** 1.2 * (1 - d * d * 0.8), px = Math.cos(a) * d * rx, pz = Math.sin(a) * d * rz, py = topo * ry, tam = (0.34 + 0.34 * r()) * Math.min(rx, rz) * (1 - topo * 0.30) * (1.1 - d * 0.45), l = Math.hypot(px / rx, topo * 1.4 - 0.25, pz / rz) || 1; F.push([x + px, y + py + tam * 0.30, z + pz, tam, r(), topo, px / rx / l, pz / rz / l]); } };
  // mar de nuvens no começo da rota
  for (let z = 10400; z > 2300; z -= 640) for (let x = -2600; x <= 2600; x += 700) { const buraco = r(); if (buraco < 0.16 + 0.30 * Math.max(0, 1 - (z - 2300) / 2200)) continue; const k = 0.75 + r() * 0.6; nuvem(x + r1() * 230, 690 + r1() * 60, z + r1() * 220, 420 * k, (r() < 0.22 ? 620 : 210) * k, 400 * k, r() < 0.3 ? 20 : 12); }
  // cúmulos soltos e a muralha no horizonte
  for (let i = 0; i < 15; i++) { const a = r() * 6.283, d = 1500 + r() * 1700; nuvem(Math.cos(a) * d, 620 + r() * 240, -1500 + Math.sin(a) * d, 210 + r() * 180, 170 + r() * 180, 210 + r() * 160, 34); } for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 + r1() * 0.07, d = 6300 + r() * 1500; nuvem(Math.cos(a) * d, 420 + r() * 160, -1500 + Math.sin(a) * d, 760 + r() * 520, 420 + r() * 760, 620, 30); }
  const n = F.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const aA = new T.InstancedBufferAttribute(A, 4).setUsage(T.DynamicDrawUsage), aB = new T.InstancedBufferAttribute(B, 4).setUsage(T.DynamicDrawUsage); g.setAttribute('floco', aA); g.setAttribute('sorte', aB); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: /* glsl */`attribute vec4 floco,sorte; varying vec2 vQ; varying vec3 vP,vX,vY,vZ; varying vec4 vS; varying float vA;
      void main(){ vec3 c=floco.xyz, f=c-cameraPosition; float D=length(f); vec3 z=-f/D, x=normalize(cross(vec3(0.,1.,0.),z)), y=cross(z,x); vX=x; vY=y; vZ=z; float a=(sorte.x-.5)*1.1; vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy; vQ=position.xy; vS=sorte; vP=c+(x*q.x*1.15+y*q.y)*floco.w; vX=x*cos(a)+y*sin(a); vY=y*cos(a)-x*sin(a); vA=smoothstep(floco.w*.25,floco.w*1.1,D); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: GLSL_SINAL + /* glsl */`varying vec2 vQ; varying vec3 vP,vX,vY,vZ; varying vec4 vS; varying float vA;
      void main(){ float r=length(vQ); if(r>1.) discard; vec2 t=vQ*.17+vS.x*vec2(7.3,3.1); vec4 a=texture2D(uCampo,t+uTempo*.0006), b=texture2D(uCampo,t*2.7+.4); float ru=a.b*.55+b.b*.30+b.a*.15; float d=1.-r+(ru-.50)*1.05; float alfa=smoothstep(.06,.72,d)*vA; if(alfa<.01) discard;
        vec2 dn=vec2(a.r-.5,b.r-.5)*.9; vec3 G=vec3(vS.z,sqrt(max(1.-vS.z*vS.z-vS.w*vS.w,0.))*(vS.y>.12?1.:-.4),vS.w); vec3 N=normalize(vX*(vQ.x*.55+dn.x)+vY*(vQ.y*.55+dn.y)+vZ*.25+G*.95); float nl=dot(N,uSolDir)*.5+.5, alto=clamp(vS.y*.75+vQ.y*.22+.22,0.,1.); vec3 V=vZ; float contra=pow(max(dot(-V,uSolDir),0.),5.);
        float luz=clamp(nl*.62+alto*.62-.22+(ru-.5)*.5,0.,1.); vec3 c=mix(uNuvemSombra*(.72+.35*alto),uNuvemLuz,smoothstep(.12,.92,luz)); c+=uSolCor*contra*(1.-smoothstep(.1,.7,d))*.40; vec3 e; c+=sinais(vP,N,V,e)*.35;
        gl_FragColor=vec4(nevoa(c,vP),alfa*.90); }` })); m.frustumCulled = false; m.renderOrder = 12;
  const ordem = F.map((_, i) => i), dist = new Float32Array(n); let q = 0;
  return { obj: m, flocos: F, ordenar(c, ja = false) { if (!ja && q++ % 7) return; for (let i = 0; i < n; i++) { const f = F[i]; dist[i] = (f[0] - c.x) ** 2 + (f[1] - c.y) ** 2 + (f[2] - c.z) ** 2; } ordem.sort((a, b) => dist[b] - dist[a]); for (let i = 0; i < n; i++) { const f = F[ordem[i]]; A.set(f.slice(0, 4), i * 4); B.set(f.slice(4), i * 4); } aA.needsUpdate = aB.needsUpdate = true; },
    /** Quanto a câmera está dentro de uma nuvem (0..1). */
    dentro(p) { let s = 0; for (const f of F) { const d = Math.hypot(f[0] - p.x, f[1] - p.y, f[2] - p.z); if (d < f[3] * 0.8) s += 1 - d / (f[3] * 0.8); } return Math.min(1, s * 0.7); } };
}
