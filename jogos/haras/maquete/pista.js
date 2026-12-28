import * as T from 'three'
import {pi,tau,mesh,box,post,floor,group,fence,roof,beam,plaque,wood,ivory,iron,oak,lamp,timber,rand} from './oficina.js'

export const centro=56
export const meiaLargura=z=>7+10*(z+68)/120

function arquibancada(root,x,z){
 const angle=-pi/2-Math.atan(1/12)
 const g=group(root,x,0,z,angle)
 for(let row=0;row<7;row++){
  const h=.4+.31*row,y=1.96-row*.78
  box(g,ivory,0,h/2,y,27,h,.79)
  for(const col of [-9,0,9]){
   box(g,oak,col,h+.24,y,7.5,.12,.35)
   for(const a of [-3,0,3])box(g,iron,col+a,h+.12,y,.12,.25,.31)
  }
 }
 for(let j=-3;j<=3;j++){
  for(const a of [-2.9,2.36]){
   post(g,iron,j*4.4,2.74,a,.1,5.48)
   for(const s of [-1,1])beam(g,iron,[j*4.4,4.55,a],[j*4.4+s*.84,5.47,a],.09)
  }
  box(g,wood,j*4.4,5.42,-.2,.14,.18,6.55)
 }
 roof(g,0,5.61,-.23,28.62,7.84,1.52)
 plaque(g,'P A R Q U E   D E   V A Q U E J A D A',0,5.24,3.51,11,.92)
}
export function pista(p){
 const g=group(p,centro,0,0)
 const a=-68,b=52
 for(const s of [-1,1]){
  fence(g,s*7,a,s*17,b,ivory,1.75,4)
  fence(g,s*17,b,s>0?11.8:-8.6,b,ivory,1.75,4)
  for(const z of [12,22]){
   const x=s*(meiaLargura(z)+.31)
   post(g,0xa0311c,x,1.74,z,.105,3.48)
   box(g,0xffe0a6,x,3.13,z,.085,.55,1)
  }
  for(const z of [-58,-33,-9,37]){
   const x=s*(meiaLargura(z)+1.45)
   post(g,iron,x,4.6,z,.11,9.2)
   box(g,iron,x,9.2,z,.4,1.1,2.45)
   for(const v of [-.8,0,.8])box(g,lamp,x-s*.22,9.2,z+v,.11,.81,.67)
  }
 }
 for(const z of [12,22])floor(g,ivory,0,z,meiaLargura(z)*2,.32,.067)
 arquibancada(g,meiaLargura(15)+5,15)
 for(const z of [-51,-36,-21,-6,9,24,39]){
  const local=group(g,meiaLargura(z)-.14,0,z,-pi/2-Math.atan(1/12))
  plaque(local,'H A R A S    A R A U J O',0,.89,0,5.29,.86)
 }
 for(const z of [3,27]){
  for(let n=0;n<3;n++){
   const x=meiaLargura(z)+3+n*1.4
   post(g,iron,x,6.32,z,.046,5.4)
   box(g,[0x325443,0xb65633,0xe4b76b][n],x,8.42,z+.8,.062,.94,1.65)
  }
 }
 // Cabine do juiz no lado oposto às arquibancadas.
 const j=group(g,-meiaLargura(17)-3.25,0,17,pi/2+Math.atan(1/12))
 for(const s of [-1,1])for(const t of [-1,1])post(j,wood,2*s,2,1.3*t,.118,4)
 box(j,timber,0,2,0,4.55,.27,3.5)
 box(j,ivory,0,2.51,0,4.44,.97,3.2)
 roof(j,0,4.08,0,5.3,4.3,1.02)
 plaque(j,'J Ú R I',0,2.6,1.69,2,.51)
 for(let i=0;i<9;i++)box(j,oak,-2.35-i*.23,2-i*.23,0,.29,.21,1)
}
export function redondel(root){
 const g=group(root,17,0,28)
 for(let i=0;i<32;i++){
  const t=i*tau/32,u=(i+1)*tau/32
  const x=Math.cos(t)*10,z=Math.sin(t)*10,X=Math.cos(u)*10,Z=Math.sin(u)*10
  post(g,wood,x,.83,z,.107,1.66)
  if(i===16||i===17)continue
  for(let n=0;n<4;n++)beam(g,oak,[x,.34+n*.39,z],[X,.34+n*.39,Z],.124)
 }
 for(const r of [6.96,7.25]){
  const track=mesh(g,new T.RingGeometry(r,r+.11,96),0xbd8c56,0,.066,0)
  track.rotation.x=-pi/2;track.castShadow=false
 }
 for(let i=0;i<100;i++){
  const t=rand(0,tau),r=rand(6.77,7.46)
  box(g,0xb98851,r*Math.cos(t),.064,r*Math.sin(t),.11,.02,.16).rotation.y=-t
 }
}
export function pastos(root){
 for(const [l,r,a,b] of [[-30,-7,16,41],[-34,-9,-60,-38],[8,33,-60,-38]]){
  fence(root,l,a,r,a);fence(root,l,b,r,b);fence(root,l,a,l,b)
  fence(root,r,a,r,a+4);fence(root,r,a+7,r,b)
  const gate=fence(root,r,a+4,r,a+7,wood)
  beam(gate,wood,[0,.21,0],[3,1.27,0],.12)
  box(root,wood,l+2,.37,a+2,1.21,.74,2.65)
  box(root,0x709996,l+2,.75,a+2,1.07,.04,2.45)
 }
}

