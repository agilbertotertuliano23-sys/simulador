import * as T from 'three'
import {superficie,vidroRefletivo} from './superficies.js'
import {novaTela} from '../../../nucleo/tela2d.js'
export const pi=Math.PI, tau=pi*2
let seed=203048
export const rand=(a=0,b=1)=>a+(b-a)*((seed=seed*16807%2147483647)/2147483647)
export const pick=a=>a[Math.floor(rand(0,a.length))]
const mats=new Map(), loader=new T.TextureLoader()
export function paint(c,opts={}){
 if(c.isMaterial)return c
 if(!mats.has(c)||Object.keys(opts).length){
   const m=new T.MeshStandardMaterial({color:c,roughness:.84,...opts})
   if(Object.keys(opts).length)return m
   mats.set(c,m)
 }
 return mats.get(c)
}
export function map(name,repeat=1){
 const tex=loader.load('fotos/materiais/'+name+'.webp')
 tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.repeat.setScalar(repeat)
 tex.anisotropy=4
 return tex
}
export const wood=0x573323, oak=0x995a31, ivory=0xcfc2a6, iron=0x282b26, brass=0xca944a
export const glass=vidroRefletivo(paint(0x263d3f,{roughness:.21,metalness:.12}))
export const lamp=paint(0xffecbd,{emissive:0xffac45,emissiveIntensity:1.3})
export const stone=superficie('coast-stone',.65,0xf5e7d3,.68,true)
export const timber=superficie('cedar-red',.7,0xcbbaa7,.55,true)
export const alvenaria=superficie('flat-stone-wall',.4,0xfff1da,1,true)
alvenaria.color.multiplyScalar(1.72)
export const reboco=superficie('stucco',.6,0xfff6df,.31,true)
mats.set(wood,superficie('cedar-red',.54,0x786c60,.45,true))
mats.set(oak,superficie('cedar-red',.58,0xcca98c,.58,true))
export function group(parent,x=0,y=0,z=0,angle=0){
 const g=new T.Group()
 parent.add(g);g.position.set(x,y,z);g.rotation.y=angle
 return g
}
const cube=new T.BoxGeometry(), cyl=new T.CylinderGeometry(1,1,1,12), ball=new T.IcosahedronGeometry(1,0)
export function mesh(p,geo,c,x=0,y=0,z=0){
 const o=new T.Mesh(geo,paint(c))
 o.position.set(x,y,z);p.add(o)
 o.castShadow=o.receiveShadow=true
 return o
}
export function box(p,c,x,y,z,w,h,d){
 const o=mesh(p,cube,c,x,y,z);o.scale.set(w,h,d);return o
}
export function post(p,c,x,y,z,r,h){
 const o=mesh(p,cyl,c,x,y,z);o.scale.set(r,h,r);return o
}
export function bush(p,c,x,y,z,w,h=w,d=w){
 const o=mesh(p,ball,c,x,y,z);o.scale.set(w,h,d);o.rotation.y=rand(0,tau);return o
}
export function beam(p,c,start,end,w=.1,d=w,round=false){
 const a=new T.Vector3(...start),b=new T.Vector3(...end),v=b.clone().sub(a)
 const o=mesh(p,round?cyl:cube,c)
 o.position.lerpVectors(a,b,.5);o.scale.set(w,v.length(),d)
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
}
export function face(p,c,pts,uv,idx){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv.flat(),2))
 geo.setIndex(idx);geo.computeVertexNormals()
 return mesh(p,geo,c)
}
export function floor(p,c,x,z,w,d,y=.036){
 const a=w/2,b=d/2
 const o=face(p,c,[[-a,0,b],[a,0,b],[a,0,-b],[-a,0,-b]],[[0,0],[w,0],[w,d],[0,d]],[0,1,2,0,2,3])
 o.position.set(x,y,z);o.castShadow=false;return o
}
const tile=superficie('barro',1/2.4,0xffffff,.82)
tile.side=T.DoubleSide
// Quatro águas com coordenadas em metros, cumeeira e espigões cerâmicos.
export function roof(p,x,y,z,width,depth,rise,hip=true){
 let w=width/2,d=depth/2
 const g=group(p,x,y,z,w<d&&hip?pi/2:0)
 if(w<d&&hip)[w,d]=[d,w]
 const k=hip?Math.max(.035,w-d*.78):w
 for(const s of [-1,1]){
  const a=[-w,0,s*d],b=[w,0,s*d],c=[k,rise,0],e=[-k,rise,0]
  face(g,tile,[a,b,c,e],[[-w,0],[w,0],[k,Math.hypot(d,rise)],[-k,Math.hypot(d,rise)]],s>0?[0,1,2,0,2,3]:[0,2,1,0,3,2])
  box(g,wood,0,-.08,s*(d-.04),2*w,.17,.14)
  const A=[s*w,0,d],B=[s*w,0,-d],C=[s*k,rise,0]
  face(g,hip?tile:paint(ivory,{side:T.DoubleSide}),[A,B,C],[[-d,0],[d,0],[0,Math.hypot(w-k,rise)]],s>0?[0,1,2]:[0,2,1])
  for(const pt of [A,B])beam(g,0xb5522f,pt,C,.105,.105,true)
  box(g,wood,s*(w-.055),-.08,0,.13,.17,2*d)
 }
 beam(g,0xcb673c,[-k,rise,0],[k,rise,0],.125,.125,true)
 return g
}
export function plaque(p,text,x,y,z,w,h){
 const canvas=novaTela(1024,Math.round(1024*h/w))
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#253c30';ctx.fillRect(0,0,1024,canvas.height)
 ctx.strokeStyle='#d8b579';ctx.lineWidth=4;ctx.strokeRect(10,10,1004,canvas.height-20)
 ctx.fillStyle='#ffedc7';ctx.font='bold '+Math.floor(canvas.height*.55)+'px Georgia'
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,canvas.height*.53)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 box(p,wood,x,y,z,w+.08,h+.08,.14)
 mesh(p,new T.PlaneGeometry(w,h),paint(0xffffff,{map:tex}),x,y,z+.074)
}
export function fence(p,ax,az,bx,bz,color=ivory,height=1.38,num=3){
 const len=Math.hypot(bx-ax,bz-az),count=Math.ceil(len/2.55)
 const g=group(p,ax,0,az,-Math.atan2(bz-az,bx-ax));g.userData.cerca=len
 for(let j=0;j<=count;j++){
  const x=j*len/count
  box(g,color,x,height/2,0,.15,height,.15)
  box(g,wood,x,height,0,.17,.068,.17)
 }
 for(let j=1;j<=num;j++)box(g,color,len/2,height*j/(num+.32),.032,len,.115,.072)
 return g
}
export function lantern(p,x,y,z){
 box(p,iron,x,y,z,.21,.42,.21)
 box(p,lamp,x,y,z,.245,.29,.245)
 box(p,iron,x,y+.21,z,.31,.06,.31)
}

