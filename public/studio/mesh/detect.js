import {smileRegion} from './sunlit.js'
export async function detectAnime(src,seed){
 const image=await createImageBitmap(src.canvas)
 let job
 try{job=new Worker(new URL('./vision/worker.js',import.meta.url),{type:'module'})}
 catch(e){image.close();throw e}
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>finish(null,'Landmark scan timeout'),30000)
  function finish(data,error){
   clearTimeout(timer);job.terminate()
   if(error)reject(new Error(error))
   else resolve(data)
  }
  job.onerror=e=>finish(null,e.message||'Detector unavailable')
  job.onmessage=e=>finish(e.data,e.data.error)
  try{job.postMessage({image,seed},[image])}catch(e){image.close();finish(null,e.message)}
 })
}

import {outline,warnings} from './contours.js'
const cap=(x,a,b)=>Math.max(a,Math.min(b,x))
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
function curve(pts,x){
 let j=1
 while(j<pts.length-1&&x>pts[j][0])j++
 const [a,l]=pts[j-1],[b,r]=pts[j]
 const t=cap((x-a)/Math.max(.01,b-a),0,1)
 const slope=k=>{
  const [u,v]=pts[Math.max(0,k-1)],[s,y]=pts[Math.min(pts.length-1,k+1)]
  return (y-v)/Math.max(1,s-u)
 }
 return l+(r-l)*t*t*(3-2*t)+(b-a)*t*(1-t)*((1-t)*slope(j-1)-t*slope(j))
}
// Measure each eye independently. Work in image coordinates so rolled and foreshortened
// portraits keep the angle of the illustrated lids rather than inheriting face roll twice.
function aperture(p,index){
 const [a,t,b,u,m,v]=p.slice(index,index+6)
 const w=b[0]-a[0]
 if(w<8)return
 const slope=(b[1]-a[1])/w
 const level=q=>q[1]-(q[0]-a[0]-w/2)*slope
 const h=(level(m)*2+level(u)+level(v))/4-level(t)
 if(h<w*.09||h>w*1.25)return
 const cx=(a[0]+b[0])/2,cy=(level(m)+level(t))/2
 const upper=[a,t,b],lower=[a,...[u,m,v].filter(q=>q[0]>a[0]+w*.04&&q[0]<b[0]-w*.04).sort((q,r)=>q[0]-r[0]),b]
 return {cx,cy,w,h,slope,upper,lower}
}

function fitEye(src,points,f,eye,i,d){
 const o=outline(points,f,i),path={},[cx,cy]=points[i],w=o.w,h=o.h
 const {width:W,height:H}=src.canvas
 const r=Math.round(Math.max(w,h)),x0=Math.round(cx)-r,y0=Math.round(cy)-r
 const pixels=src.getImageData(x0,y0,2*r,2*r).data
 const light=(x,y)=>{
  const n=4*(cap(Math.round(x-x0),0,2*r-1)+2*r*cap(Math.round(y-y0),0,2*r-1))
  return pixels[n+3]<140?225:(pixels[n]+pixels[n+1]*2+pixels[n+2])/4
 }
 let mass=0,moment=0
 for(let j=0;j<=8;j++){
  const a=o.rows[0][j],b=o.rows[1][j],x=a.x
  const z=j/4-1,round=Math.max(0,1-z*z)**.64
  const line=eye.cy+(x-cx)*eye.slope
  let top=curve(eye.upper,x)-h*.105*round,low=curve(eye.lower,x)
  top=top*.78+(line-h*.50*round)*.22
  low=low*.78+(line+h*.50*round)*.22
  if(j>0&&j<8){
   let best=0,delta=0
   const hop=Math.max(1,h*.09)
   for(let k=-4;k<=4;k++){
    const offset=k*h*.043,y=top+offset
    let contrast=0
    for(const dx of [-1,0,1])contrast+=light(x+dx,y+hop)-light(x+dx,y-hop)
    contrast=contrast/3-11*Math.abs(k)
    if(contrast>best){best=contrast;delta=offset}
   }
   top+=delta*.76
   low=Math.max(low,top+h*.21)
   for(let y=top+h*.19;y<low-h*.08;y++){
    const a=cap((175-light(x,y))/115,0,1)
    mass+=a;moment+=a*(x-cx)/w
   }
  }else top=low=(top+low)/2
  path[a.id]=[0,(top-a.y)/h];path[b.id]=[0,(low-b.y)/h]
 }
 f['path'+i]=path
 f['irisX'+i]=cap(moment/(mass||1)*1.1,-.18,.18)
 f['irisY'+i]=.01;f['irisR'+i]=cap(.17+.28*h/w,.235,.392)
 if(eye.narrow)f.narrowLids=true
 f['lash'+i]=eye.narrow?.056:cap(.029+.184*h/d,.041,.099)
 f['shut'+i]=.704
 if(warnings(points,f,W,H).length)delete f['path'+i]
}

// A dark upper lash crossing both eyes can sit well below the predicted arc
// when the model confuses an eyebrow with the lid on a narrow, shaded eye.
function darkLash(src,e){
 const {cx,cy,w,h,slope}=e
 if(w<28)return
 const r=Math.ceil(w*1.2),g=src.getImageData(Math.round(cx)-r,Math.round(cy)-r,2*r,2*r).data
 const sample=(u,v)=>{
  const k=4*((r+Math.round(u))+(r+Math.round(v+u*slope))*2*r)
  return g[k+3]<190?255:(g[k]+2*g[k+1]+g[k+2])/4
 }
 let best
 for(let j=-Math.floor(h*.35);j<=.12*h;j++){
  let hits=0,above=0
  for(let k=-7;k<=7;k++){
   const u=w*k/26,v=j+w*.08*(k/7)**2
   if(sample(u,v)<42)hits++
   if(sample(u,v-w*.146)>84)above++
  }
  if(hits>=11&&above>=6&&(!best||best.score<hits+above*.35))best={score:hits+above*.35,j}
 }
 return best?.j
}
function narrowLid(e,offset){
 const {cx,cy,w,slope}=e
 const y=cy+offset+.127*w,h=.265*w
 const a=[cx-w/2,y-slope*w/2],b=[cx+w/2,y+slope*w/2]
 return {...e,h,cy:y,upper:[a,[cx,y-h*.48],b],lower:[a,[cx,y+h*.52],b],narrow:true}
}
export function fitAnime(src,base,scan,lipSeam){
 const {width:w,height:h}=src.canvas,{pts:p,score,eye,mouth}=scan
 if(!Array.isArray(p)||p.length!==28||!p.every(q=>q?.length>=2&&Number.isFinite(q[0])&&Number.isFinite(q[1]))||![score,eye,mouth].every(Number.isFinite)||score<.45||eye<.62)return
 const eyes=[aperture(p,11),aperture(p,17)]
 if(eyes.some(e=>!e))return
 const bands=eyes.map(e=>darkLash(src,e))
 if(bands.every(Number.isFinite)&&eyes.every(e=>e.h>.43*e.w)){
  for(const i of [0,1])eyes[i]=narrowLid(eyes[i],bands[i])
 }
 const points=eyes.map(e=>[e.cx,e.cy])
 const [[x,y],[X,Y]]=points,d=X-x,angle=Math.atan2(Y-y,d)
 if(d<26||Math.abs(angle)>.70||eyes.some(e=>e.w/d<.2||e.w/d>.8))return
 let lips=mid(p[24],p[26]),width=p[26][0]-p[24][0]
 // The horizontal projection of a small round open mouth can be narrower
 // than the lip-seam threshold on rolled faces. Require all four lip points.
 const lipPoints=p.slice(24,28)
 const opening=Math.hypot(p[27][0]-p[25][0],p[27][1]-p[25][1])
 const narrow=width<.125*d&&width>.045*d&&opening>.085*d&&opening<.29*d&&
  eye>.8&&mouth>.8&&lipPoints.every(q=>q[2]>.6&&Math.hypot(q[0]-lips[0],q[1]-lips[1])<d*.22)
 let smileBox=(mouth<.61||width<.17*d||Math.abs(p[27][1]-p[25][1])>.11*d)?smileRegion(src,...points):null
 if(narrow&&!smileBox){
  const xs=lipPoints.map(q=>q[0]),ys=lipPoints.map(q=>q[1]),pad=d*.035
  smileBox=[(Math.min(...xs)-pad)/w,(Math.min(...ys)-pad)/h,(Math.max(...xs)+pad)/w,(Math.max(...ys)+pad)/h]
  if(smileBox.some(n=>n<0||n>1))return
 }
 if(!smileBox&&(score<.62||mouth<.22||(mouth<.42&&eye<.82)))return
 let seam
 if(smileBox){
  const [l,t,r,b]=smileBox
  lips=[(l+r)*w/2,(t+b)*h/2]
  width=Math.max(narrow?d*.13:0,(r-l)*w*.82)
  seam={slope:(Y-y)/d}
 }else if(width<d*.18||mouth<.61){
  seam=lipSeam?.(src,[...points,lips],true)
  if(seam&&Math.hypot(seam.point[0]-lips[0],seam.point[1]-lips[1])<d*.25){
   lips=seam.point;width=seam.width
  }else seam=null
 }
 if(mouth<.42&&!seam)return
 if(width<d*.125||width>d*.94||lips[0]<x||lips[0]>X||lips[1]<(y+Y)/2+d*.16||lips[1]>(y+Y)/2+d*1.65)return
 const [mx,my]=lips
 const turn=seam?Math.atan(seam.slope):Math.atan2(p[26][1]-p[24][1],width)
 const bow=seam?.028:cap(2*((p[25][1]+p[27][1])/2-my-(p[25][0]-mx)*Math.tan(turn))/d,-.066,.087)
 const [left,right]=base.points.slice(3)
 const pose=base.info.includes('Shoulders detected')&&left[0]<x&&right[0]>X&&Math.min(left[1],right[1])>my+.24*d&&Math.max(left[1],right[1])<my+3.4*d
 if(my+8>=h)return
 const chest=(x+X)*.5
 const bottom=cap(Math.max(my+.92*d,p[2][1]+.54*d),my+6,Math.min(h-1,my+1.55*d))
 points.push(lips,...(pose?[left,right]:[[Math.max(1,chest-1.33*d),bottom],[Math.min(w-1,chest+1.33*d),bottom]]))
 const f={anime:true,softLids:true,cover:1.08,tilt:cap(turn-angle,-.49,.49),curve:bow,mw:cap(width/d*1.05,.18,.92),
  open:cap(width/d*.435,.132,.215),sway:.61,length:1.28,brow:cap(((y+Y)/2-(p[6][1]+p[9][1])/2)/d,.18,.48),
  travel:cap(Math.min(...eyes.map(e=>e.h))/d*.15,.022,.045)}
 for(const [i,e] of eyes.entries()){
  f[i?'rw':'lw']=cap(e.w/d*1.066,.2,.84)
  f[i?'rh':'lh']=cap(e.h/d,.074,.56)
  f['angle'+i]=cap(Math.atan(e.slope)-angle,-.54,.54)
 }
 if(warnings(points,f,w,h).length)return
 eyes.forEach((e,i)=>fitEye(src,points,f,e,i,d))
 if(warnings(points,f,w,h).length)return
 const flags=narrow?['Check small open mouth']:[]
 if(smileBox)f.smileBox=smileBox
 if(!smileBox&&mouth<.62)flags.push('Check lips')
 if(eye<.78)flags.push('Check eyes')
 if(!pose)flags.push('Check shoulders')
 if(!smileBox&&Math.abs(p[27][1]-p[25][1])>.11*d)flags.push('Use relaxed lips')
 if(Math.min(...eyes.map(e=>e.w))<35)flags.push('Small face')
 return {points,fit:f,info:['Anime · 28 landmarks',pose?'Shoulders detected':'Shoulders estimated',...flags.filter(v=>v!=='Check shoulders')].join(' · '),
  scan:{method:'Anime HRNet',eyes:eye,lip:mouth,shoulders:pose,flags}}
}
