import {outline} from './contours.js'

export const petalTuning={
 personality:'Friendly',comfort:'calm',physics:.77,wind:.22,breath:.39,energy:.74,
 pinShoulders:true,shoulderGuard:1,eyesOnly:true,blink:true,lips:true,follow:true,pageFollow:true,
 zoom:.945,y:.006,accents:false,indicator:true,tears:.54,flush:.49,gain:1.02,
 rangeX:1.13,rangeY:.95,gazeLeft:72,gazeRight:72,gazeUp:56,gazeDown:48,deadZone:4,response:.86,sensitivity:1.28,gazeDrift:8,returnAfter:1.8
}
// Coordinates are in the uncropped Petal master. Screen left and right are independent.
export function petal(width=1230,height=1278){
 const sx=width/1230,sy=height/1278
 const points=[[575,497],[767,442],[689,538],[501,698],[879,665]].map(([x,y])=>[x*sx,y*sy])
 const d=192,fit={petal:true,softLids:true,anime:true,tidePaint:false,style:'Friendly',comfort:'calm',
 lw:98/d,rw:96/d,lh:73/d,rh:70/d,tilt:.013,mw:36/d,open:.112,curve:.017,
 sway:.48,length:1.81,brow:.4,travel:.041,lash0:.077,lash1:.078,cover:1,shut0:.73,shut1:.73,
 irisX0:5/104,irisX1:-7/102,irisY0:-4/73,irisY1:3/70,irisR0:40/104,irisR1:39/102,
 irisManual0:true,irisManual1:true,irisEdge0:[1.03,1.08,1.04,1.02,1,1,1,1,1,1,1,1.01],irisEdge1:[1,1,1,1,1.02,1.05,1,1,1,1,1,1]}
 const guides=[
  [[511,487,473,465,461,460,462,467,487],[511,529,535,535,529,522,517,513,487]],
  [[450,427,415,409,406,406,408,414,424],[450,472,477,474,472,470,464,452,424]],
  [[542,543,542,540,538,537.5,537,536,533],[542,543,542,540,538,537.5,537,536,533]]]
 guides.forEach((pair,i)=>{
  const o=outline(points,fit,i),path={}
  o.rows.forEach((row,k)=>row.forEach((p,j)=>path[p.id]=[0,(sy*(pair[k][j]+(i===2?(k-.5)*4.6*j*(8-j)/16:0))-p.y)/o.h]))
  if(i===0){path[8]=[6/98,(492-o.rows[0][8].y/sy)*sy/o.h];path[15][0]=5/98;path[7][0]=3/98}
  if(i===1){path[0]=[-6/96,(446-o.rows[0][0].y/sy)*sy/o.h];path[9][0]=-5/96;path[1][0]=-3/96}
  fit['path'+i]=path
 })
 fit.motion=[
  ['Left ear',400,168,122,136,-11,6],['Right ear',792,122,109,137,12,6],
  ['Tail',114,444,124,204,0,0],['Bell',705,663,30,35,3,1],['Left hand',635,622,46,39,-2,-3],['Right hand',777,601,44,44,2,-3],
  ['Left bow',307,426,95,104,-5,3],['Right bow',935,346,85,121,5,3],
  ['Left curl',266,740,122,185,-8,4],['Right curl',1016,715,102,169,9,3],
  ['Left charm',364,482,37,73,-6,2],['Right charm',939,494,37,76,6,2]
 ].map(([name,...v])=>[name,...v.map((n,i)=>n*(i%2?sy:sx))])
 return {name:'Petal',points,fit,tracking:{...petalTuning},sourceWidth:width,sourceHeight:height,room:true,info:'Petal · painted eyelids'}
}

// Compare both eye crops, not just the aspect ratio, before applying registered art.
export async function matchesPetal(canvas){
 const {width:w,height:h}=canvas
 if(w<640||Math.abs(w/h-1230/1278)>.004)return false
 const ref=await createImageBitmap(await (await fetch('../assets/petal.png')).blob())
 try{
  const c=document.createElement('canvas');c.width=40;c.height=32
  const g=c.getContext('2d',{willReadFrequently:true})
  function crop(im,x,y){
   g.clearRect(0,0,40,32)
   g.drawImage(im,x*im.width/1230,y*im.height/1278,146*im.width/1230,114*im.height/1278,0,0,40,32)
   return g.getImageData(0,0,40,32).data
  }
  return [[492,431],[703,376]].every(([x,y])=>{
   const a=crop(ref,x,y),b=crop(canvas,x,y)
   let delta=0
   for(let i=0;i<a.length;i+=4)delta+=Math.abs(a[i+1]-b[i+1])
   return delta/1280<32
  })
 }finally{ref.close()}
}
