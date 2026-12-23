import {outline} from './contours.js'
// Reference coordinates for the uncropped two-gift illustration, screen order.
export function gift(w,h){
 const sx=w/1086,sy=h/1448,d=182
 const points=[[478,414],[660,350],[627,459],[406,569],[689,556]].map(([x,y])=>[x*sx,y*sy])
 const fit={gift:true,softLids:true,anime:true,style:'Shy',comfort:'still',lw:104/d,rw:84/d,lh:51/d,rh:46/d,
  tilt:-.12,mw:30/d,open:.137,curve:.008,sway:0,length:1,brow:.41,travel:.027,
  lash0:.061,lash1:.055,cover:1,shut0:.73,shut1:.72,
  irisX0:2/104,irisX1:-10/84,irisY0:0,irisY1:4/46,irisR0:33/104,irisR1:26/84,irisManual0:true,irisManual1:true,
  smileBox:[614/1086,443/1448,640/1086,475/1448],keepOpen:true}
 const lids=[
 [[438,419,405,395,389,385,383,384,414],[438,445,447,445,440,432,425,419,414]],
 [[366,351,340,333,328,326,326,329,337],[366,378,376,374,374,372,369,361,337]]]
 lids.forEach((pair,i)=>{
  const o=outline(points,fit,i),path={}
  o.rows.forEach((row,k)=>row.forEach((p,j)=>path[p.id]=[0,(pair[k][j]*sy-p.y)/o.h]))
  fit['path'+i]=path
 })
 return {points,fit,room:false,name:'Stella',sourceWidth:w,sourceHeight:h,info:'Stella · original scene locked · screen left gold / right lavender',
 tracking:{eyesOnly:true,follow:true,pageFollow:true,gazeLeft:52,gazeRight:52,gazeUp:38,gazeDown:34,deadZone:5,response:.83,sensitivity:1.18,gazeDrift:0,returnAfter:1.4}}
}
