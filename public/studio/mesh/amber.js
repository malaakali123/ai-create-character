import {outline} from './contours.js'
// Separate contours for the two crops. Each row follows the illustrated lash line.
export function amber(original=false,width=1254,height=1254){
 const sx=width/1254,sy=height/1254
 const points=(original?[[637,515],[858,467],[769,571],[589,728],[945,713]]:[[620,537],[845,493],[759,591],[566,761],[961,735]]).map(([x,y])=>[x*sx,y*sy])
 const paths=original?[
 [[537,507,491,480,475,475,481,492,532],[537,551,556,554,548,543,540,537,532]],
 [[477,446,433,429,428,430,435,444,457],[477,500,504,501,500,500,495,480,457]]
 ]:[
 [[548,519,505,498,497,499,506,520,554],[548,568,575,577,576,570,565,561,554]],
 [[498,472,462,458,457,459,465,475,491],[498,533,534,533,532,531,525,515,491]]
 ]
 const d=points[1][0]-points[0][0]
 const fit={softLids:true,lw:(original?114:118)*sx/d,rw:(original?112:104)*sx/d,lh:78*sy/d,rh:72*sy/d,mw:(original?53:44)*sx/d,open:.152,curve:original?.039:.052,tilt:original?.002:.015,sway:.72,length:1.51,brow:.39,travel:.047,lash0:.087,lash1:.079,shut0:.73,shut1:.72,irisX0:.14,irisX1:-.091,irisY0:0,irisY1:.03,irisR0:.361,irisR1:.39}
 paths.forEach((rows,i)=>{
  const o=outline(points,fit,i),offset={}
  o.rows.forEach((row,k)=>row.forEach((p,j)=>offset[p.id]=[0,(sy*rows[k][j]-p.y)/o.h]))
  fit['path'+i]=offset
 })
 fit.motion=[
 ['Left ear',original?462:426,122,143,161,-18,11],['Right ear',975,112,137,156,17,10],
 ['Tail',148,567,202,253,18,-30],['Bell',773,original?714:737,46,51,6,1],
 ['Left hand',original?703:694,original?662:694,64,71,-4,-7],['Right hand',869,original?649:674,59,69,4,-7],
 ['Left bow',346,421,94,136,-8,6],['Right bow',1071,435,98,131,8,6],
 ['Left curl',287,794,140,188,-15,7],['Right curl',1101,814,122,175,14,7],
 ['Left charm',378,528,55,103,-8,3],['Right charm',1040,523,59,112,7,3]
 ].map(([name,...v])=>[name,...v.map((n,i)=>n*(i%2?sy:sx))])
 return {name:'Amber',points,fit,info:original?'Amber · custom PNG fit · check blink':'Amber · hand-fitted portrait'}
}
