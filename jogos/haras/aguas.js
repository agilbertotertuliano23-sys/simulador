// Lago e riacho: reflexo do céu, ondinhas e sol faiscando.
import * as T from 'three';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { LAGO } from './chao.js';

export function criarAguas(amb) {
  const m = new T.ShaderMaterial({ uniforms: { ...amb, uOndas: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 9)) } }, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: GLSL_AMB + /* glsl */`varying vec3 vP; uniform vec4 uOndas[4]; void main(){ vec3 v=normalize(vP-cameraPosition); float D=distance(vP,cameraPosition); vec2 q=vP.xz; vec3 a=texture2D(uRelevo,q*.16+uTempo*vec2(.021,.012)).xyz*2.-1., b=texture2D(uRelevo,q.yx*.37-uTempo*vec2(.017,.026)).xyz*2.-1.; vec2 s=(a.xy+b.xy*.7)*.085/(1.+D*.035);
      for(int i=0;i<4;i++){ vec2 d=q-uOndas[i].xy; float r=length(d)+.01, id=uOndas[i].w; s+=d/r*sin(r*9.-id*15.)*exp(-r*.75)*exp(-id*1.3)*uOndas[i].z*.5; } vec3 n=normalize(vec3(s.x,1.,s.y)); float f=.03+.97*pow(1.-max(dot(-v,n),0.),5.); vec3 r=reflect(v,n); r.y=abs(r.y); vec4 nu=corNuvem(r); vec3 ceu=mix(corCeu(r),nu.rgb,nu.a);
      ceu=mix(ceu,vec3(.045,.060,.020),smoothstep(.34,.10,r.y)*.72); vec3 fundo=mix(vec3(.030,.040,.018),vec3(.070,.062,.030),texture2D(uCampo,q*.09).r); vec3 c=mix(fundo,ceu,clamp(f*1.25+.05,0.,1.)); c+=uSolCor*pow(max(dot(r,uSolDir),0.),420.)*9.; float es=0.; for(int i=0;i<4;i++) es+=smoothstep(1.7,.2,distance(q,uOndas[i].xy))*exp(-uOndas[i].w*2.2)*uOndas[i].z; c=mix(c,vec3(.62,.58,.50),clamp(es*(.3+b.x),0.,.75)); gl_FragColor=vec4(nevoa(c,vP),1.); }` });
  const g = new T.Group(), y = LAGO.nivel, d = new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2); d.scale(LAGO.rx * 1.12, 1, LAGO.rz * 1.12); d.translate(LAGO.x, y, LAGO.z);
  const P = [[-44, 58], [-66, 54], [-84, 50], [-102, 47], [-126, 55], [-160, 47], [-205, 60]], v = [], ix = []; let k = 0; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < 14; j++) { const t = j / 14, x = P[i][0] + (P[i + 1][0] - P[i][0]) * t, z = P[i][1] + (P[i + 1][1] - P[i][1]) * t - 2.2 * Math.sin(x * 0.11); v.push(x, y, z - 3.8, x, y, z + 3.8); if (k) ix.push(k - 2, k, k - 1, k - 1, k, k + 1); k += 2; }
  const rib = new T.BufferGeometry(); rib.setAttribute('position', new T.Float32BufferAttribute(v, 3)); rib.setIndex(ix); m.side = T.DoubleSide; g.add(new T.Mesh(d, m), new T.Mesh(rib, m)); let prox = 0;
  return { grupo: g, /** Pisada na água. */ onda(x, z, f = 1) { m.uniforms.uOndas.value[prox].set(x, z, f, 0); prox = (prox + 1) % 4; }, atualizar(dt) { for (const o of m.uniforms.uOndas.value) o.w = Math.min(9, o.w + dt); } };
}
