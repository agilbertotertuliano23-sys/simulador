import * as T from 'three'
import {construirCasaPorPlanta} from './casasPlanta3d.js'
import {reboco,alvenaria,pi,group,paint,box,post,beam,roof,plaque,lantern,wood,oak,glass,iron,stone,ivory,brass,timber,lamp,fence} from './oficina.js'

export const lotes=[
 // planta, x, z, rotação, escala horizontal, escala vertical
 [6,0,-25,0,1.85,1.4],
 [1,-26,-12,pi/2,1.28,1.15],
 [4,-26,5,pi/2,1.28,1.15],
 [3,-49,-24,pi/2,1.34,1.14],
 [2,-49,-6,pi/2,1.48,1.18],
 [5,-49,11,pi/2,1.34,1.15]
]
function coluna(g,x,z,h){
 box(g,wood,x,h/2,z,.18,h,.18)
 box(g,stone,x,.36,z,.31,.72,.31)
 box(g,ivory,x,.73,z,.34,.08,.34)
 box(g,oak,x,h-.18,z,.28,.12,.28)
}
const materiais={lajePiso:stone,parede:reboco,caixilho:paint(wood),madeira:timber,inox:paint(brass),pedra:stone,luz:lamp,manta:paint(wood),vidro:glass}
export function casas(scene){
 return lotes.map(([num,x,z,ang,s,sy],i)=>{
  const g=group(scene,x,0,z,ang),main=i===0
  g.scale.set(s,sy,s);g.name='CS-0'+num
  const {cobertura,layout:L}=construirCasaPorPlanta(g,{num},materiais,[])
  const w=L.PW,d=L.PD,front=4.1
  g.remove(cobertura)
  // Esquadrias e pingadeiras externas na face voltada ao jardim.
  for(const [u,v,right,v2,dir,,alto] of L.d.janelas){
   if(dir!=='h'||v<.74)continue
   const cx=L.toX((u+right)/2),larg=L.toX(right)-L.toX(u)
   const zz=L.toZ(v2)+.034,peitoril=alto?.21:.98
   const alt=2.18-peitoril
   for(const s of [-1,0,1])box(g,wood,cx+s*larg*.5,peitoril+alt/2,zz,.038,alt+.082,.075)
   box(g,wood,cx,2.18,zz,larg+.076,.068,.074)
   box(g,wood,cx,peitoril+alt*.69,zz,larg,.032,.06)
   box(g,stone,cx,peitoril,zz,larg+.135,.072,.162)
  }
  if(main){
   box(g,wood,0,1.18,4.112,1.05,2.02,.085)
   for(let j=-3;j<=3;j++)box(g,timber,j*.131,1.15,4.166,.123,1.88,.047)
   for(const yy of [.37,1.95])box(g,wood,0,yy,4.207,.93,.083,.054)
   post(g,brass,.313,1.17,4.267,.019,.61)
  }
  box(g,stone,0,.04,L.cz+.36,w+.75,.08,d+1.5)
  box(g,timber,0,.127,front+.22,w+.4,.084,1.59)
  for(let n=0;n<3;n++)box(g,stone,0,.06-n*.015,front+1.02+n*.19,2.36+n*.2,.13-n*.036,.25)
  for(const side of [-1,1]){
   for(const f of [.19,.49]){
    const xx=w*side*f
    coluna(g,xx,front+.82,2.66)
    for(const v of [-1,1])beam(g,wood,[xx,2.05,front+.82],[xx+v*.43,2.57,front+.82],.082)
    lantern(g,xx,1.84,front+.98)
   }
   if(main){
    const wing=side*(w/2+1.67)
    box(g,timber,wing,.099,L.cz,3.35,.19,4.9)
    for(const a of [-1,1])for(const b of [-1,1])coluna(g,wing+a*1.42,L.cz+b*2.15,2.55)
    roof(cobertura,wing,2.55,L.cz,4.02,5.5,1.16)
    post(g,wood,wing,.75,L.cz,.64,.09)
    post(g,iron,wing,.4,L.cz,.09,.69)
    for(const a of [-1,1]){
     box(g,oak,wing+a,.47,L.cz,.48,.1,1.5)
     box(g,wood,wing+a*1.2,.72,L.cz,.06,.52,1.5)
     for(const b of [-.57,.57])box(g,wood,wing+a,.24,L.cz+b,.38,.44,.09)
    }
   }
  }
  box(g,wood,0,2.58,front+.82,w+.55,.24,.18)
  for(const v of [-1,1]){
   const x=w*v*.34
   for(const k of [-1,1])box(g,wood,x+.41*k,.27,front+.41,.09,.26,.42)
   box(g,oak,x,.42,front+.41,1.08,.068,.42)
   box(g,oak,x,.59,front+.22,1.06,.28,.048)
  }
  roof(cobertura,0,2.82,L.cz+.52,w+1.2,d+2,main?2.05:1.56)
  if(main){
   const gable=group(cobertura,0,2.83,front-.2,pi/2)
   roof(gable,0,.02,0,4,3.62,1.53,false)
   for(const s of [-1,1])beam(gable,wood,[-2.04,0,1.82*s],[-2.04,1.56,0],.13)
   beam(gable,wood,[-2.04,0,0],[-2.04,1.56,0],.11)
   plaque(cobertura,'A R A U J O',0,3.23,front+1.93,1.68,.49)
   box(cobertura,alvenaria,2.9,3.7,L.cz-1,.62,2.7,.62)
   box(cobertura,ivory,2.9,5.06,L.cz-1,.75,.18,.75)
  }
  g.add(cobertura)
  return g
 })
}

export function baias(root){
 const g=group(root,24,0,-4,-pi/2)
 const w=32
 box(g,stone,0,.06,0,w+.5,.12,8.5)
 box(g,reboco,0,1.72,-3.04,w,3.4,.23)
 for(let i=0;i<=8;i++){
  const x=i*4-16
  box(g,reboco,x,1.6,-1,.18,3.2,4.3)
  coluna(g,x,3.66,3.53)
  box(g,wood,x,1.76,1.18,.28,3.5,.25)
  for(const s of [-1,1])beam(g,wood,[x,2.57,3.66],[x+s*.92,3.47,3.66],.15)
  if(i===8)break
  for(const s of [-1,1]){
   const tx=x+2+s*1.42
   box(g,ivory,tx,1.6,1.18,1,3.13,.21)
   box(g,timber,tx,.78,1.3,.98,1.45,.06)
   lantern(g,tx,2.24,1.45)
  }
  box(g,wood,x+2,3,1.18,4,.71,.25)
  box(g,oak,x+2,.73,1.22,1.9,1.18,.1)
  for(let j=0;j<=9;j++)box(g,j%2?wood:oak,x+1.1+j*.2,.72,1.29,.026,1.14,.04)
  for(const s of [-1,1]){
   beam(g,ivory,[x+1.1,.72+s*.53,1.34],[x+2.9,.72-s*.53,1.34],.095)
   box(g,wood,x+2,.72+s*.57,1.34,1.95,.125,.11)
  }
  plaque(g,'0'+(i+1),x+2,2.98,1.36,.65,.38)
  box(g,wood,x+2,3.46,.5,.18,.22,7.5)
  post(g,iron,x+2,2.99,3.3,.032,.78)
  post(g,lamp,x+2,2.64,3.3,.17,.2)
 }
 box(g,wood,0,3.41,3.66,w+.55,.26,.21)
 roof(g,0,3.64,.42,33.7,8.2,2.02)
 for(const x of [-10,0,10]){
  box(g,ivory,x,5.53,.42,2.02,1.08,1.72)
  for(let j=0;j<4;j++)box(g,wood,x,5.57+j*.114,1.31,1.57,.085,.086)
  roof(g,x,6.14,.42,2.64,2.34,.76)
  post(g,iron,x,7.16,.42,.045,.6)
 }
 plaque(g,'C A V A L A R I Ç A S',0,3.52,4.61,5,.77)
 for(const x of [-16.7,16.7]){
  for(let j=0;j<3;j++)box(g,0xce9c45,x,.44+j*.67,1,1.13,.65,1.26)
  for(const dz of [-.35,.35])box(g,wood,x,1.11,1+dz,1.15,2.02,.046)
 }
}
export function entrada(root){
 const g=group(root,0,0,48)
 for(const s of [-1,1]){
  const x=s*3.6
  box(g,alvenaria,x,2.27,0,.84,4.54,.84)
  box(g,ivory,x,4.52,0,1.1,.24,1.1)
  lantern(g,x,2.86,.55)
  for(let i=0;i<2;i++){
   const a=s*(4.6+4.6*i)
   box(g,ivory,a+s*1.54,.57,0,4.55,1.14,.36)
   box(g,wood,a+s*1.54,1.14,0,4.55,.105,.48)
   box(g,stone,a+s*3.69,.85,0,.55,1.7,.55)
  }
  fence(g,s*13.2,0,s*31,0)
 }
 box(g,wood,0,4.28,0,7,.54,.6)
 roof(g,0,4.8,0,9.86,2.94,1.1)
 plaque(g,'P A R Q U E   H A R A S   A R A U J O',0,4.26,.55,6,.94)
}

