// Algarismos para os hologramas e para a luneta: uma textura e as funções que leem dela.
import { textura } from '../../nucleo/tela2d.js';

export const atlas = () => textura(1024, 96, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 82px Bahnschrift, "DIN Alternate", "Segoe UI", sans-serif'; [...'0123456789mx'].forEach((c, i) => x.fillText(c, i * 64 + 32, h / 2 + 5)); }, { cor: false });
/** glifo(p 0..1, d) e numero(p, valor, unidade): unidade 10 = m, 11 = x, negativa = nenhuma. */
export const GLSL_NUM = /* glsl */`uniform sampler2D uAtlas;
  float glifo(vec2 p,float d){ if(p.x<0.||p.x>1.||p.y<0.||p.y>1.) return 0.; return textureLod(uAtlas,vec2((d+.04+p.x*.92)/16.,p.y),clamp(log2(96.*max(fwidth(p.y),1e-4)),0.,4.)).a; }
  float numero(vec2 p,float v,float un){ float c=v>99.5?3.:v>9.5?2.:1., tot=c+step(0.,un); float x=p.x*4., i=floor(x); if(i<0.||i>=tot||p.y<0.||p.y>1.) return 0.; if(i>=c) return glifo(vec2(fract(x),p.y),un); return glifo(vec2(fract(x),p.y),floor(mod(v/pow(10.,c-1.-i)+.0001,10.))); }
`;
