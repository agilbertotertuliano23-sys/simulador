// Material único das peças: madeira molhada com veio, tábuas, latão, corda, lona e vidro aceso, sob as luzes da noite.
import * as T from 'three';
import { GLSL_LUZ } from './luzes.js';

export function materialPeca(u, { bandeira = false, instancia = false, extra = {} } = {}) {
  return new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...u, uRumo: { value: 0 }, uAcesa: { value: 1 }, ...extra },
    vertexShader: /* glsl */`attribute vec2 dado; uniform float uTempo; varying vec3 vP,vN,vL; varying vec2 vUv,vD; ${instancia ? 'attribute float fase; varying float vF;' : ''}
      void main(){ vUv=uv; vD=dado; vec3 p=position,n=normal; ${bandeira ? 'float k=uv.x; float a=k*7.-uTempo*11.+uv.y*1.3; p.x+=sin(a)*.13*k+sin(a*.47+1.)*.10*k; p.y-=k*k*.10+sin(a*.7)*.03*k; n=normalize(vec3(1.,0.,-cos(a)*.95*k-.1));' : ''} vL=p; ${instancia ? 'vF=fase; mat4 mm=modelMatrix*instanceMatrix;' : 'mat4 mm=modelMatrix;'}
        vec4 w=mm*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(mm)*n); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: GLSL_LUZ + /* glsl */`varying vec3 vP,vN,vL; varying vec2 vUv,vD; uniform float uRumo,uAcesa; ${instancia ? 'varying float vF;' : 'const float vF=0.;'}
      void main(){ vec3 n=normalize(vN), V=normalize(cameraPosition-vP); if(dot(n,V)<0.) n=-n; int k=int(vD.x+.5); vec3 cor=vec3(.1), emi=vec3(0.); float rug=.5,f0=.045,D=length(cameraPosition-vP),pt=exp(-D*.05);
        vec4 g=texture2D(uCampo,vec2(vUv.x*.10,vUv.y*1.7)), g2=texture2D(uCampo,vec2(vUv.x*.42,vUv.y*5.)+.3), suj=texture2D(uCampo,vL.xz*.23+vL.y*.17); vec2 t=vec2(0.);
        if(k==0||k==1||k==15){ float larg=k==0?7.5:k==15?4.:0.; float junta=0., id=0.; if(larg>0.){ float q=vUv.y*larg; id=floor(q); q=fract(q); float w=fwidth(vUv.y*larg)*.7+.03; junta=1.-smoothstep(w*.5,w,min(q,1.-q)); junta*=pt*.9+.1; }
          float veio=g.r*.6+g2.g*.4+fract(sin(id*41.7)*917.3)*.35; if(k==0) cor=mix(vec3(.115,.034,.012),vec3(.42,.155,.050),smoothstep(.30,1.0,veio)); else if(k==1) cor=mix(vec3(.018,.016,.016),vec3(.052,.043,.037),veio); else cor=mix(vec3(.030,.025,.021),vec3(.110,.088,.068),veio);
          cor*=1.-junta*.8; cor*=.65+.55*suj.r; rug=mix(.62,.42,smoothstep(.4,.7,suj.g))+(g2.r-.5)*.16; t=vec2((g2.g-.5)*.30,(g.r-.5)*.25)*pt; }
        else if(k==2){ cor=vec3(.50,.32,.11)*(.6+.5*suj.r); rug=.26; f0=.5; } else if(k==3){ float s=sin(vUv.x*3.+vUv.y*12.5); cor=vec3(.33,.23,.12)*(.65+.35*s*pt); rug=.8; }
        else if(k==4){ cor=vec3(.52,.018,.014)*(.65+.5*suj.r); rug=.34; } else if(k==5){ cor=vec3(.62,.60,.54)*(.6+.5*suj.r); rug=.36; } else if(k==6||k==10||k==13||k==14){ vec3 q=k==6?vec3(1.,.56,.20):k==10?vec3(.80,.92,1.):k==13?vec3(1.,.05,.03):vec3(.05,1.,.32); float a=k==6?uAcesa*(.92+.08*sin(uTempo*17.)):k==10?1.:smoothstep(.55,.62,fract(uTempo*.45+vF)); emi=q*(k==6?7.:k==10?9.:14.)*a+q*.05; cor=q*.05; }
        else if(k==7){ cor=vec3(.030,.030,.032)*(.6+.8*suj.r); rug=.42; f0=.10; } else if(k==8){ cor=mix(vec3(.42,.12,.030),vec3(.60,.22,.07),g.r)*(.65+.5*suj.r); rug=.62; t=vec2(0.,(g.b-.5)*.5); }
        else if(k==9){ vec2 q=abs(fract(mat2(.7,.7,-.7,.7)*vec2(atan(vL.x-.72,vL.z+.35)*3.6,vL.y*9.+length(vL.xz)*7.))-.5); float m=smoothstep(.10,.03,min(q.x,q.y)); cor=mix(vec3(.010,.020,.018),vec3(.055,.16,.13),m); rug=.75; }
        else if(k==11){ float r=length(vUv), a=atan(vUv.x,-vUv.y)-uRumo; float tr=step(.80,r)*step(.93,cos(a*32.))+step(.70,r)*step(.985,cos(a*4.)); vec2 q=vec2(sin(a),cos(a))*r; float ag=step(abs(q.x),.10*(1.-abs(q.y)/.66))*step(abs(q.y),.66); vec3 z=vec3(.010,.012,.012)+vec3(.9,.72,.42)*min(tr,1.)*step(r,.95); z=mix(z,q.y>0.?vec3(1.,.10,.05):vec3(.8),ag); emi=z*.55; cor=z*.2; rug=.12; }
        else if(k==12){ cor=vec3(.012,.24,.09)*(.65+.5*suj.r); rug=.36; }
        vec3 X=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), Z=cross(X,n); vec4 rg=texture2D(uRelevo,(abs(n.y)>.6?vL.xz:abs(n.x)>.6?vL.zy:vL.xy)*.9); t+=(rg.xy*2.-1.)*.16*pt; vec3 N=normalize(n+X*t.x+Z*t.y);
        vec3 esp; vec3 luz=lampadas(vP,N,V,rug,esp); float dl=max(dot(N,uSolDir),0.); luz+=uSolCor*dl*2.4+mix(uAmbChao,uAmbCeu,.5+.5*N.y)*1.7*vD.y; float nv=max(dot(N,V),.03), F=f0+(1.-f0)*pow(1.-nv,5.)*(1.-rug*.8); vec3 R=reflect(-V,N); vec3 c=cor*luz+(f0>.2?cor*1.6:vec3(.055))*(min(esp,vec3(14.))+uSolCor*dl*1.2*espelha(N,V,uSolDir,max(rug,.45)))+corCeu(normalize(vec3(R.x,abs(R.y)+.05,R.z)))*F*(f0>.2?cor*2.:vec3(1.))*vD.y*.8+emi;
        gl_FragColor=vec4(nevoa(c,vP),1.); }` });
}
