import {outline} from './contours.js'
export function yuzu(){
 const points=[[524.5,453],[695,493],[594,552],[360,650],[808,677]]
 const d=170.5
 const fit={softLids:true,basket:true,lidSlope:[.155,.29],lw:83/d,rw:78/d,lh:51/d,rh:48/d,mw:39/d,open:.155,curve:.047,tilt:-.031,sway:.68,length:1.87,brow:.417,travel:.044,lash0:.085,lash1:.082,shut0:.7,shut1:.68,irisX0:.056,irisX1:-.139,irisY0:0,irisY1:-.075,irisR0:.351,irisR1:.363}
 const rows=[
 [[445,436,432,429,429,431,436,444,458],[445,464,473,479,481,481,479,473,458]],
 [[493,475,469,469,471,476,482,490,501],[493,509,514,517,519,519,516,510,501]]
 ]
 rows.forEach((paths,i)=>{
  const o=outline(points,fit,i),offset={}
  o.rows.forEach((row,k)=>row.forEach((p,j)=>offset[p.id]=[0,(paths[k][j]-p.y)/o.h]))
  fit['path'+i]=offset
 })
 fit.motion=[
 ['Left ear',460,121,121,160,-15,10],['Right ear',826,162,113,149,14,11],
 ['Tail',119,675,163,255,17,-24],['Bell',574,714,46,62,6,2],
 ['Left bow',337,358,100,124,-8,5],['Right bow',887,441,87,134,9,6],
 ['Left charm',353,462,39,90,-9,2],['Right charm',877,494,45,81,8,2],
 ['Left curl',188,835,135,220,-16,6],['Right curl',907,857,112,214,13,8],
 ['Left front curl',451,738,57,135,-7,3],['Right front curl',717,727,64,152,7,3],
 ['Pendant',575,786,34,58,8,1],['Basket',568,1300,341,242,0,0]
 ]
 return {name:'Yuzu',points,fit,info:'Yuzu · hand-fitted eyes and smile'}
}
