// Material de terreno: rocha, grama, neve, gelo e lava misturados por peso, com luz assada e detalhe por projeção.
import * as T from 'three';
import { GLSL_AMB } from './ambiente.js';

export function materialTerreno(amb, op = {}) {
  const c = (h) => ({ value: new T.Color(h) });
  const u = { ...amb,
    uRochaA: c(op.rochaA ?? 0x14110f), uRochaB: c(op.rochaB ?? 0x5c5148), uNeveCor: c(op.neve ?? 0xe9f1fb), uGramaA: c(op.gramaA ?? 0x24381a), uGramaB: c(op.gramaB ?? 0x6f8f35),
    uEscala: { value: op.escala ?? 1 }, uNeveLim: { value: op.neveLim ?? 0.3 }, uColunas: { value: op.colunas ?? 0 }, uAgua: { value: op.agua ?? -1e4 }, uAmbForca: { value: op.ambForca ?? 1.9 }, uTochas: { value: op.tochas ?? 0 }, uAreia: { value: op.areia ?? 0 } };
  return new T.ShaderMaterial({ uniforms: u,
    vertexShader: /* glsl */`attribute vec4 peso; attribute vec2 luz; varying vec3 vP,vN; varying vec4 vPeso; varying vec2 vLuz;
      #ifdef USE_INSTANCING
        attribute vec2 luzI;
      #endif
      void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vPeso=peso; vLuz=luz;
      #ifdef USE_INSTANCING
        p=instanceMatrix*p; n=mat3(instanceMatrix)*n; vLuz=luzI;
      #endif
        p=modelMatrix*p; vP=p.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: GLSL_AMB + /* glsl */`varying vec3 vP,vN; varying vec4 vPeso; varying vec2 vLuz;
      uniform vec3 uRochaA,uRochaB,uNeveCor,uGramaA,uGramaB; uniform float uEscala,uNeveLim,uColunas,uAgua,uAmbForca,uTochas,uAreia;
      void main(){
        vec3 n=normalize(vN), an=abs(n); float topo=smoothstep(.45,.72,an.y); bool lx=an.x>an.z; vec2 uT=vP.xz, uL=lx?vP.zy:vP.xy; float e=uEscala;
        // cada pixel lê só a projeção que aparece nele (as duas apenas na transição)
        vec3 dX=dFdx(vP), dY=dFdy(vP); vec2 tx=dX.xz, ty=dY.xz, lX=lx?dX.zy:dX.xy, lY=lx?dY.zy:dY.xy; vec4 mT=vec4(.5),mL=vec4(.5),rT=vec4(.5),rL=vec4(.5),fT=vec4(.5),fL=vec4(.5); vec2 k;
        if(topo>.002){ k=vec2(.0045*e); mT=textureGrad(uCampo,uT*k,tx*k,ty*k); k=vec2(.031*e); rT=textureGrad(uRelevo,uT*k,tx*k,ty*k); k=vec2(.17*e); fT=textureGrad(uRelevo,uT*k,tx*k,ty*k); }
        if(topo<.998){ k=vec2(.0045,.0032)*e; mL=textureGrad(uCampo,uL*k,lX*k,lY*k); k=vec2(.031,.022)*e; rL=textureGrad(uRelevo,uL*k,lX*k,lY*k); k=vec2(.17*e); fL=textureGrad(uRelevo,uL*k,lX*k,lY*k); }
        vec4 m=mix(mL,mT,topo);
        float D=length(vP-cameraPosition), perto=exp(-D*.006*e);
        vec2 a=(rL.xy*2.-1.)+(fL.xy*2.-1.)*perto, b=(rT.xy*2.-1.)+(fT.xy*2.-1.)*perto;
        vec3 nL=lx?vec3(0.,a.y,a.x):vec3(a.x,a.y,0.), nT=vec3(b.x,0.,b.y);
        float h=mix(rL.a,rT.a,topo), hf=mix(fL.a,fT.a,topo);
        float col=texture2D(uCampo,uL*vec2(.05,.0035)*e).g*uColunas*(1.-topo);
        // cobertura
        float var=(m.r-.5)*1.3+(h-.45)*.8;
        float neve=vPeso.y*smoothstep(-.05,.10,n.y+var-uNeveLim), grama=vPeso.x*smoothstep(-.06,.12,n.y+var*.6-.52)*(1.-neve);
        float macio=max(neve,grama*.5);
        vec3 N=normalize(n+mix(nL,nT,topo)*mix(1.05,.22,macio));
        vec3 rocha=mix(uRochaA,uRochaB,clamp(m.g*.75+h*.7-.3-col*.55,0.,1.))*(.55+hf*.9);
        vec3 cor=mix(rocha,mix(uGramaA,uGramaB,clamp(m.a*.8+h*.5-.15,0.,1.)),grama);
        cor=mix(cor,uNeveCor*(.86+h*.2),neve);
        vec3 emi=vec3(0.); vec3 V=normalize(cameraPosition-vP); float brilho=0.;
        if(uAreia>0.){ float ar=smoothstep(2.6,1.2,vP.y+var*1.2)*smoothstep(.72,.9,n.y)*uAreia; cor=mix(cor,vec3(.42,.33,.24)*(.8+h*.3),ar); N=normalize(mix(N,n,ar*.7)); }
        float gelo=uTochas>0.?0.:vPeso.w*(1.-neve); if(gelo>.01){ float veio=smoothstep(.35,.75,m.g*.7+hf*.5); float fr=pow(1.-max(dot(N,V),0.),3.);
          vec3 g=mix(vec3(.012,.10,.15),vec3(.20,.56,.64),veio)+fr*vec3(.10,.24,.28); cor=mix(cor,g,gelo); emi+=gelo*vec3(.004,.035,.045)*(1.+veio*2.); brilho+=gelo*.8; }
        float lava=vPeso.z; if(lava>.01){ float t=abs(texture2D(uCampo,(topo>.5?uT:uL)*vec2(.011,.006)*e+vec2(0.,uTempo*.004)).r-.5); float f=smoothstep(.016,.0,t)*smoothstep(.70,.92,m.a*.7+m.b*.5)*smoothstep(.45,.62,m.r); cor=mix(cor,cor*.55,lava); emi+=lava*f*vec3(5.5,1.0,.10); }
        float molhado=smoothstep(uAgua+5.,uAgua+.5,vP.y); cor*=1.-.55*molhado; brilho+=molhado*.4;
        // luz
        float cavado=mix(.45+h*.95,.62+hf*.7,macio*.8); float dif=max(dot(N,uSolDir),0.); vec3 H=normalize(uSolDir+V);
        vec3 ceu=mix(uAmbChao,uAmbCeu,.5+.5*N.y)*vLuz.y*cavado;
        vec3 luz=uSolCor*dif*vLuz.x*3.1+ceu*uAmbForca+uSolCor*neve*.05*vLuz.x;
        vec3 c=cor*luz+emi+uSolCor*vLuz.x*pow(max(dot(N,H),0.),mix(18.,60.,macio))*(.06+brilho*.8+neve*.10)*dif;
        if(uTochas>0.) c+=(cor+.012)*vec3(1.,.40,.13)*vPeso.w*uTochas*(.45+.8*max(0.,N.y*-.3+.7))*cavado;
        gl_FragColor=vec4(nevoa(c,vP),1.); }`,
  });
}
