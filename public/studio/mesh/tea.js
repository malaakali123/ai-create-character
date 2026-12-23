import {outline} from './contours.js'
export function tea(){
 const points=[[415,453],[586,417],[526,542],[208,724],[854,830]]
 const d=171
 const fit={reader:true,tea:true,softLids:true,lidSlope:[-.14,-.205],lw:81/d,rw:94/d,lh:32/d,rh:34/d,mw:77/d,open:.181,curve:.043,tilt:.022,sway:.52,length:1.78,brow:.375,travel:.036,lash0:.10,lash1:.11,shut0:.72,shut1:.73,irisX0:.133,irisX1:.014,irisY0:-.055,irisY1:-.038,irisR0:.31,irisR1:.284}
 const rows=[
 [[456,448,443,439,438,439,441,446,455],[456,467,470,470,469,466,463,461,455]],
 [[428,419,412,407,403,402,403,405,409],[428,435,435,434,434,433,429,421,409]]
 ]
 rows.forEach((paths,i)=>{
  const o=outline(points,fit,i),offset={}
  o.rows.forEach((row,k)=>row.forEach((p,j)=>offset[p.id]=[0,(paths[k][j]-p.y)/o.h]))
  fit['path'+i]=offset
 })
 fit.motion=[
 ['Ponytail',858,166,168,193,13,-5],['Right curl',963,522,134,266,16,8],['Left curl',293,309,87,181,-8,4],
 ['Right bow',840,269,93,140,6,-3],['Ribbon curl',880,482,80,183,10,4],
 ['Temple charm',775,353,37,108,6,2],['Long charm',861,456,33,100,9,1],['Earring charm',699,574,32,91,5,1],
 ['Pendant',594,843,69,137,5,1],['Fringe curl',350,856,46,200,9,1],
 ['Teacup',543,1240,333,205,0,0],['Left charm',398,597,29,68,5,2]
 ]
 return {name:'Roselle · Starlight',points,fit,info:'Roselle · tea by moonlight'}
}
