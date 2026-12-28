// Portais de energia e os anéis que se abrem quando a nave passa.
import * as T from 'three';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { PORTAIS, meio } from './percurso.js';

const VERT = 'varying vec2 v; varying vec3 vP; void main(){ v=position.xy; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }';

export function criarPortais(amb) {
  const grupo = new T.Group(), geo = new T.PlaneGeometry(2.7, 2.7);
  const lista = PORTAIS.map((g) => {
    const u = { ...amb, uAceso: { value: 0 }, uPassou: { value: 0 }, uFalta: { value: 0 } };
    const m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: VERT, fragmentShader: GLSL_AMB + /* glsl */`varying vec2 v; varying vec3 vP; uniform float uAceso,uPassou,uFalta;
      float arcos(float a,float n,float cheio,float g){ return smoothstep(cheio,cheio-.03,fract(a*n/6.2832+g)); }
      void main(){ float r=length(v), a=atan(v.y,v.x), t=uTempo; float D=length(vP-cameraPosition), px=.0016*D/15.+.004;
        float an=smoothstep(.055,.03,abs(r-1.))*arcos(a,18.,.86,t*.05); float fio=smoothstep(px+.006,px,abs(r-1.085)); float dent=smoothstep(.022,.012,abs(r-1.15))*arcos(a,72.,.35,-t*.02); float seg=smoothstep(.022,.010,abs(r-1.23))*arcos(a,6.,.42,t*.08);
        float filme=smoothstep(1.,.97,r)*(.05+.30*pow(r,6.))*(.7+.6*texture2D(uCampo,v*.3+t*.03).g);
        vec3 c=mix(vec3(.05,.95,.80),vec3(.85,.10,.08),uFalta); float k=an*2.4+fio*.9+(dent+seg)*.75*uAceso+filme*(.55+.55*uAceso); k*=(.55+.6*uAceso+.25*uAceso*sin(t*5.))*(1.-uPassou); k*=exp(-D*uNevoaDens*.55); if(k<.004) discard; gl_FragColor=vec4(c*k,1.); }` }));
    m.position.set(g.x, g.y, -g.p); m.rotation.y = -Math.atan2(meio(g.p + 40) - meio(g.p - 40), 80); m.scale.setScalar(g.r); m.renderOrder = 12; grupo.add(m);
    return { ...g, obj: m, u, estado: 0 };
  });
  // anéis presos à nave
  const uA = { uK: { value: 1 }, uT: { value: 0 }, uCor: { value: new T.Color(0.7, 1, 0.95) } };
  const aneis = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: uA, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, vertexShader: VERT, fragmentShader: /* glsl */`varying vec2 v; uniform float uK,uT; uniform vec3 uCor;
    float ar(float a,float n,float c,float g){ return smoothstep(c,c-.02,fract(a*n/6.2832+g)); }
    void main(){ float r=length(v), a=atan(v.y,v.x), k=1.-pow(1.-uK,3.); float A=.14+k*.24, B=.22+k*.62; float c=smoothstep(.0035,.0012,abs(r-A)); c+=smoothstep(.0045,.002,abs(r-B))*ar(a,3.,.8,uT*.05); c+=smoothstep(.012,.007,abs(r-B*.90))*ar(a,48.,.22,0.)*.7; c+=smoothstep(.010,.006,abs(r-B*.80))*ar(a,7.,.32,-uT*.1);
      gl_FragColor=vec4(uCor*c*pow(1.-uK,.9)*.55,1.); }` }));
  aneis.renderOrder = 30; aneis.visible = false; grupo.add(aneis);
  return { grupo, lista,
    pulsar(cor) { uA.uK.value = 0; if (cor) uA.uCor.value.copy(cor); },
    reiniciar() { lista.forEach((g) => { g.estado = 0; g.u.uPassou.value = 0; g.u.uFalta.value = 0; g.obj.visible = true; }); uA.uK.value = 1; },
    atualizar(dt, t, pos, camera, atual) {
      uA.uT.value = t; uA.uK.value = Math.min(1, uA.uK.value + dt * 1.5); aneis.visible = uA.uK.value < 1; aneis.position.copy(pos); aneis.quaternion.copy(camera.quaternion); aneis.scale.setScalar(pos.distanceTo(camera.position) * 1.5);
      lista.forEach((g, i) => { g.u.uAceso.value += ((i === atual ? 1 : 0.15) - g.u.uAceso.value) * Math.min(1, dt * 5); if (g.estado) g.u.uPassou.value = Math.min(1, g.u.uPassou.value + dt * 1.6); g.obj.visible = g.u.uPassou.value < 1 && -g.p < camera.position.z + 40 && i < atual + 6; });
    } };
}
