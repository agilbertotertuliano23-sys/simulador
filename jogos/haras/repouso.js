// Respiração, orelhas, pescoço e cauda do cavalo. Vem de WEB-Haras/src/repouso.js.
import * as T from 'three'

// Expansão das costelas no espaço local da malha, antes das transformações do esqueleto.
function torax(mesh){
 const g=mesh.geometry,p=g.attributes.position
 const delta=new Float32Array(p.count*3)
 const {skinIndex,skinWeight}=g.attributes
 const ossos=mesh.skeleton.bones
 const focinho=ossos.findIndex(o=>o.name==='bone_11')
 const orelha=ossos.findIndex(o=>o.name==='tripoHead_7')
 const cabeca=ossos.findIndex(o=>o.name==='tripoHead_5')
 const local=new T.Matrix3().setFromMatrix4(mesh.matrixWorld).invert()
 const v=new T.Vector3(),s=T.MathUtils.smoothstep
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
  const {x,y,z}=v
  // O FBX original mistura pesos do focinho com um casco e da orelha com a crina.
  for(let k=0;k<4;k++){
   const id=skinIndex.getComponent(i,k)
   if(id===focinho&&y<.55)skinWeight.setComponent(i,k,0)
   if(id===orelha&&(y<.92||z<.42))skinIndex.setComponent(i,k,cabeca)
  }
  const volume=s(z,-.24,-.035)*(1-s(z,.08,.24))*s(y,.29,.43)*(1-s(y,.54,.7))
  v.set(x*.049,(y-.59)*.028,0).multiplyScalar(volume).applyMatrix3(local).toArray(delta,i*3)
 }
 mesh.normalizeSkinWeights()
 g.morphTargetsRelative=true
 const movimento=new T.BufferAttribute(delta,3)
 movimento.name='Respiração'
 g.morphAttributes.position=[movimento]
 mesh.updateMorphTargets()
 return f=>{mesh.morphTargetInfluences[0]=f}
}

export function repouso(modelo){
 let respirar
 modelo.traverse(o=>{if(o.isSkinnedMesh)respirar=torax(o)})
 // Os eixos são definidos na postura neutra, com o focinho apontando para +Z.
 function junta(nome){
  const b=modelo.getObjectByName(nome),q=b.quaternion.clone()
  const pai=b.parent.getWorldQuaternion(new T.Quaternion()),inv=pai.clone().invert()
  const e=new T.Euler(0,0,0,'YXZ')
  return (x,y=0,z=0)=>{
   b.quaternion.setFromEuler(e.set(x,y,z,'YXZ')).premultiply(inv).multiply(pai).multiply(q)
  }
 }
 const base=junta('tripoHead_2'),pescoco=junta('tripoHead_3'),nuca=junta('tripoHead_5')
 const orelhaA=junta('bone_12'),orelhaB=junta('tripoHead_6'),crina=junta('bone_16')
 const cauda=['tripoTail_0','tripoTail_1','tripoTail_2','bone_43'].map(junta)
 const {sin,cos,PI,exp}=Math
 const pulso=(t,c,w)=>exp(-(((t-c)/w)**2))
 function chicote(t){
  return pulso(t,3.6,.36)-.63*pulso(t,4.19,.43)+.21*pulso(t,4.84,.41)
       -.74*pulso(t,11.6,.5)+.36*pulso(t,12.3,.47)
 }
 return (tempo,peso=0,fase=0,corrida=false,passo=false,impulso=0,energia=0,salto=false)=>{
  const t=tempo%17
  const ar=(1-cos(tempo*2*PI/4.65+.22*sin(tempo*.82)))*.5
  respirar(ar)
  const baixa=(pulso(t,5.75,1.01)+.46*pulso(t,13.1,.72))*(1-.83*peso)
  const olha=(pulso(t,8.7,1.28)-.61*pulso(t,14.3,.92)+.45*pulso(t,2.72,.69))*(1-.67*peso)
  const balanco=.013*sin(tempo*1.35)+.007*sin(tempo*2.31)
  const onda=sin(fase*(corrida?1:2)-1.6)
  const acao=peso*(salto?impulso:1)
  const estender=acao*(salto?-.14:corrida?.138+.078*onda-.14*energia:passo?.057+.048*onda:.06+.027*onda)
  base(.098*baixa-.016*ar+balanco+estender,.119*olha-.10,-.026*olha)
  pescoco(.091*baixa+.008*sin(tempo*1.6)+.39*estender,.098*olha-.13+.023*acao*sin(fase+.31),-.024*olha)
  nuca(.104*baixa-.047*olha+balanco-.66*estender+.039*acao*sin(fase-.69),.142*olha-.17,-.044*baixa)
  const escuta=pulso(t,1.95,.23)+.8*pulso(t,7.2,.29)+.45*pulso(t,7.74,.16)
  const outra=pulso(t,2.21,.32)+.84*pulso(t,10,.32)+pulso(t,13.7,.24)
  orelhaA(-.19*escuta,.15*escuta,-.22*escuta)
  orelhaB(-.17*outra,-.12*outra,.19*outra)
  crina(.015*sin(tempo*1.89)+.065*acao*sin(fase-.46),.027*sin(tempo*1.36),.04*olha)
  cauda.forEach((girar,i)=>{
   const atraso=tempo-i*.125,impulso=chicote(t-i*.125)
   const vento=acao*(corrida?1:passo?.28:.69)
   const subir=vento*([.81,.23,-.17,-.16][i]+.115*sin(fase-.79*i)+.092*sin(4.5*atraso))
   girar(subir+.042*Math.abs(impulso),.037*sin(atraso*1.61),(.055*sin(atraso*1.22)+.29*impulso+.085*vento*sin(3.6*atraso))*(1-i*.12))
  })
 }
}

