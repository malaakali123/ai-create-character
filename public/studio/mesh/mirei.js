import {outline} from './contours.js'

// All measurements in the 1122 x 1402 transparent master, from viewer left.
export const mireiTuning={personality:'Friendly',comfort:'calm',physics:.89,wind:.26,breath:.47,energy:.76,
 pinShoulders:true,shoulderGuard:1,eyesOnly:true,blink:true,lips:true,follow:true,pageFollow:true,
 zoom:1.01,y:.036,accents:false,indicator:true,tears:.62,flush:.55,gain:1.06,
 rangeX:1.24,rangeY:.99,gazeLeft:77,gazeRight:77,gazeUp:63,gazeDown:57,deadZone:4,response:.85,sensitivity:1.4,gazeDrift:12,returnAfter:1.9}
export async function mirei(){
 const points=[[485.5,416],[661,411],[578,540.7],[267,854],[877,852]]
 const d=175.5
 const fit={tidePaint:true,anime:true,softLids:true,style:'Friendly',comfort:'calm',lw:93/d,rw:92/d,lh:34/d,rh:34/d,
 lidSlope:[.085,-.105],tilt:.002,mw:89/d,curve:.077,open:.151,sway:.49,length:2.06,brow:.29,
 travel:.039,lash0:.077,lash1:.077,cover:1,shut0:.68,shut1:.68,
 irisX0:3/93,irisX1:-3.3/92,irisY0:-3.4/34,irisY1:-3/34,irisR0:26.7/93,irisR1:26.5/92,
 irisManual0:true,irisManual1:true,
 irisEdge0:[1,.99,1.01,1,1,1.01,1,1,1,1,1,1],
 irisEdge1:[1,1,1,1,1,1,1,1,1,1,1,1]}
 const guides=[
  [[414,407,403,401,401,403,407,414,424],[414,425,431,433,433,432,431,429,424]],
  [[420,410,402,398,396,396,398,401,407],[420,425,427,428,428,427,424,418,407]],
  [[542,545,546.3,546.8,548,546.5,545,543.5,539],[542,545,546.3,546.8,548,546.5,545,543.5,539]]
 ]
 guides.forEach((pair,i)=>{
  const eye=outline(points,fit,i),path={}
  eye.rows.forEach((row,k)=>row.forEach((p,j)=>path[p.id]=[0,(pair[k][j]+(i===2?(k-.5)*4.2*j*(8-j)/16:0)-p.y)/eye.h]))
  fit['path'+i]=path
 })
 fit.motion=[
  ['Left curl',227,574,103,203,-8,3],['Right curl',874,561,96,182,7,4],
  ['Left wave',125,840,123,212,-10,5],['Right wave',996,808,116,197,10,4],
  ['Left tip',291,1098,106,197,-9,4],['Right tip',877,1070,94,173,8,5],
  ['Moon charm',790,401,36,92,4,1],['Pearl drop',823,478,20,71,5,1],
  ['Pendant',596,855,37,65,2,1],['Silk bow',554,1040,126,159,3,1]]
 const r=await fetch('../assets/mirei-bay.webp')
 if(!r.ok)throw Error('Missing Mirei background')
 return {name:'Mirei',points,fit,tracking:{...mireiTuning},background:await r.blob(),room:true,info:'Mirei · Moonlit Tide · fitted portrait'}
}
