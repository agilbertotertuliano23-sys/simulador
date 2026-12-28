// Mira de holograma: um mostrador que flutua no mundo, no ponto para onde o rifle aponta, encosta no alvo e mostra as folhas que restam.
import * as T from 'three';

export function criarMira() {
  const u = { uT: { value: 0 }, uFoco: { value: 0 }, uAbre: { value: 0 }, uFolhas: { value: 8 }, uTiro: { value: 0 }, uLuneta: { value: 0 }, uAcerto: { value: 0 }, uCentro: { value: 0 }, uRec: { value: 0 }, uV: { value: 1 }, uEsc: { value: 0.05 }, uDir: { value: new T.Vector3(1, 0, 0) }, uSobe: { value: new T.Vector3(0, 1, 0) } };
  const obj = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide,
    vertexShader: 'uniform vec3 uDir,uSobe; uniform float uEsc; varying vec2 vQ; void main(){ vQ=position.xy; vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; vec3 p=c+(uDir*position.x+uSobe*position.y)*uEsc; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: /* glsl */`varying vec2 vQ; uniform float uCentro,uT,uFoco,uAbre,uFolhas,uTiro,uLuneta,uAcerto,uRec,uV; float li(float d,float w){ float f=fwidth(d); return smoothstep(w+f,w-f*.3,abs(d)); }
      void main(){ vec2 q=vQ; float r=length(q), a=atan(q.y,q.x); if(r>1.) discard; vec3 F=mix(vec3(.0,.62,1.25),vec3(.34,1.30,.0),uFoco), G=mix(vec3(.0,.16,.95),vec3(.12,.80,.0),uFoco); vec3 c=vec3(0.); float s=0.;
        float R=mix(.50,.38,uFoco)+uAbre*.22; // anel de dentro: fecha quando encontra um alvo
        c+=F*li(r-R,.010)*step(abs(fract(a*.6366198+.5)-.5),.36)*1.2; for(int i=0;i<4;i++){ float g=float(i)*1.5707963; vec2 p=vec2(cos(g)*q.x+sin(g)*q.y,-sin(g)*q.x+cos(g)*q.y); float e=p.x-(R+.015); c+=F*li(p.y,.008)*step(0.,e)*step(e,.12+uFoco*.04)*1.2; }
        c+=vec3(1.4,1.5,1.4)*smoothstep(.030,.014,r); s=max(s,smoothstep(.05,.02,r)*.5); float g=a+uT*.5; c+=G*li(r-.715,.006)*.9; c+=G*step(abs(fract(g*7.6394373)-.5),.06)*step(.735,r)*step(r,.765); c+=F*smoothstep(.014,.008,abs(r-.80))*step(fract(g*-.3183099+uT*.12),.16)*1.1;
        float k=fract(.25-a*.1591549)*8., n=floor(k), f=abs(fract(k)-.5); float seg=step(f,.41)*smoothstep(.040,.030,abs(r-.905)); float cheia=step(n+.5,uFolhas); c+=mix(vec3(.02,.05,.08),mix(vec3(.04,1.10,.30),F,.25),cheia)*seg*1.15; s=max(s,seg*.35); if(uRec>0.) c+=vec3(.30,1.6,.60)*seg*step(k/8.,uRec);
        float o=uTiro; if(o>0.) c+=F*smoothstep(.05,.0,abs(r-(1.-o)*.98))*o*1.3; if(uAcerto>0.){ vec2 d=vec2(q.x+q.y,q.x-q.y)*.7071; float x=min(abs(d.x),abs(d.y)), L=max(abs(d.x),abs(d.y)); float ab=(1.-uAcerto)*.10*(1.+uCentro); c+=mix(vec3(1.7,1.75,1.6),vec3(2.2,1.05,.05),uCentro)*smoothstep(.034+.02*uCentro,.012,x)*step(.20+ab,L)*step(L,.42+ab+.08*uCentro)*min(1.,uAcerto*2.)*1.3; s=max(s,smoothstep(.06,.03,x)*step(.18+ab,L)*step(L,.44+ab)*uAcerto*.6); }
        c*=.88+.12*sin(q.y*70.-uT*8.); s=max(s,.16*smoothstep(.97,.94,r)*(1.-uLuneta*.7)); s=max(s,min(.94,max(c.r,max(c.g,c.b))*.95)); gl_FragColor=vec4(c*uV,s*uV); }` })); obj.frustumCulled = false; obj.renderOrder = 80;
  const d = { v: 60 }, z = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3();
  return { obj, u,
    /** h: alvo na linha de tiro (ou nada). abre: 0 firme … 1 solta. */
    atualizar(dt, t, camera, dir, h, { abre = 0, folhas = 8, tiro = 0, acerto = 0, centro = 0, rec = 0, luneta = 0, v = 1 } = {}) {
      const longe = h ? h.d : 62; d.v += (longe - d.v) * (1 - Math.exp(-(h ? 16 : 7) * dt)); obj.position.copy(camera.position).addScaledVector(dir, d.v); u.uT.value = t; u.uFoco.value += ((h ? 1 : 0) - u.uFoco.value) * (1 - Math.exp(-16 * dt)); Object.entries({ uAbre: abre, uFolhas: folhas, uTiro: tiro, uAcerto: acerto, uCentro: centro, uRec: rec, uLuneta: luneta, uV: v }).forEach(([k, q]) => { u[k].value = q; });
      z.set(0, 0, 1).applyQuaternion(camera.quaternion); if (h) z.lerp(h.o.n, u.uFoco.value * 0.85).normalize(); x.set(0, 1, 0).cross(z).normalize(); y.copy(z).cross(x); u.uDir.value.copy(x); u.uSobe.value.copy(y); u.uEsc.value = d.v * Math.tan(camera.fov * Math.PI / 360) * 0.170; } };
}
