import {outline} from './contours.js'
export function portrait(){
 const points=[[532,568],[774,528],[679,685],[375,895],[967,885]]
 const fit={lw:134/242,lh:63/242,rw:126/242,rh:66/242,mw:65/242,open:.205,tilt:-.014,curve:.028,sway:1,length:1.45,lash0:.078,lash1:.08,shut0:.68,shut1:.67,travel:.035,irisX0:.095,irisX1:-.095,irisR0:.30,irisR1:.31}
 const paths=[[[161,141,130,124,122,123,128,136,154],[161,174,181,185,185,182,177,170,154]],[[119,94,82,77,75,76,79,83,90],[119,138,145,144,141,134,124,111,90]]]
 paths.forEach((rows,i)=>{
  const o=outline(points,fit,i),map={}
  o.rows.forEach((r,k)=>r.forEach(p=>map[p.id]=[0,(420+rows[k][r.indexOf(p)]-p.y)/o.h]))
  fit['path'+i]=map
 })
 fit.motion=[[ 'Left ear',309,170,160,170,-19,15],['Right ear',901,124,154,168,18,14],['Bell',687,866,60,64,10,2],['Left bow',280,612,86,160,-12,7],['Right bow',964,545,88,170,13,7],['Left curl',473,1000,84,154,-14,5],['Right curl',878,999,80,155,14,5],['Left earring',482,697,33,43,-5,2],['Right earring',875,637,32,43,5,2]]
 return {points,fit,name:'Momo',info:'Momo · hand-fitted contours'}
}
