import {outline} from './contours.js'
export function roselle(){
 const points=[[396,398],[553,454],[426,516],[246,708],[832,734]]
 const d=157
 const fit={reader:true,softLids:true,lidSlope:[.46,.366],lw:60/d,rw:80/d,lh:31/d,rh:37/d,mw:56/d,open:.158,curve:.043,tilt:.093,sway:.58,length:1.72,brow:.396,travel:.034,lash0:.09,lash1:.096,shut0:.73,shut1:.71,irisX0:.166,irisX1:.03,irisY0:.07,irisY1:-.05,irisR0:.34,irisR1:.35}
 const rows=[
 [[382,376,376,378,381,385,391,400,413],[382,403,410,414,417,419,422,422,413]],
 [[442,437,434,434,436,439,444,452,466],[442,457,461,465,470,474,476,474,466]]
 ]
 rows.forEach((paths,i)=>{
  const o=outline(points,fit,i),offset={}
  o.rows.forEach((row,k)=>row.forEach((p,j)=>offset[p.id]=[0,(paths[k][j]-p.y)/o.h]))
  fit['path'+i]=offset
 })
 fit.motion=[
 ['Ponytail',884,205,166,210,15,-6],['Right curl',961,482,125,211,18,8],['Left curl',247,357,98,166,-9,6],
 ['Right bow',840,290,98,124,7,-3],['Ribbon curl',861,505,92,168,12,4],
 ['Temple charm',756,394,45,82,7,2],['Long charm',862,526,38,133,10,1],['Earring charm',646,592,38,63,6,2],
 ['Pendant',540,878,54,111,6,1],['Fringe curl',583,572,32,111,4,1],
 ['Book',553,1240,503,282,0,0],['Pen',369,575,128,123,0,0]
 ]
 return {name:'Roselle',points,fit,info:'Roselle · hand-fitted eyes and smile'}
}
