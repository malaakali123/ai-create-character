import bank from './patterns.js'
import {warnings,trace} from './contours.js'
export async function locate(src,omit){
 const k=Math.min(1,540/Math.max(src.canvas.width,src.canvas.height))
 const c=document.createElement('canvas');c.width=Math.round(src.canvas.width*k);c.height=Math.round(src.canvas.height*k)
 const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src.canvas,0,0,c.width,c.height)
 const pixels=g.getImageData(0,0,c.width,c.height).data
 const job=new Worker(new URL('./fit-worker.js',import.meta.url),{type:'module'})
 try{
  const hit=await new Promise((resolve,reject)=>{
   job.onmessage=e=>resolve(e.data);job.onerror=reject
   job.postMessage({pixels,w:c.width,h:c.height,omit},[pixels.buffer])
  })
  if(!hit.key)return null
  const [x,y,d,w,h]=bank[hit.key]
  const sameFrame=Math.abs(w/h-c.width/c.height)<.008&&Math.abs(hit.x-c.width*x/w)+Math.abs(hit.y-c.height*y/h)<.045*hit.d&&Math.abs(hit.d-d*c.width/w)<.05*hit.d
  const scale=sameFrame?src.canvas.width/w:hit.d/k/d
  return {key:hit.key,r:hit.r,scale,x:sameFrame?0:hit.x/k-x*scale,y:sameFrame?0:hit.y/k-y*scale}
 }finally{job.terminate()}
}
export async function transfer(src,hit){
 if(!hit||hit.r<.875)return
 const {key,r,scale,x,y}=hit
 const ref=key==='leo'?{name:'Leo',points:[[416,274],[529,236],[497,344],[253,535],[765,480]],fit:{lw:.47,rw:.48,lh:.138,rh:.14,mw:.58,open:.18,curve:-.022,sway:.75,tilt:0,length:1.5}}:
 key==='chibi'?{name:'Mini',points:[[628,541],[854,483],[766,590],[560,770],[933,740]],fit:{lw:.51,rw:.46,lh:.36,rh:.33,mw:.24,curve:.032,angle0:.09,angle1:-.04,open:.165,tilt:0,sway:.7,length:1.4}}:
 (await import('./'+key+'.js'))[key==='momo'?'portrait':key]()
 const {width:w,height:h}=src.canvas
 const points=ref.points.map(([a,b])=>[x+a*scale,y+b*scale])
 if(warnings(points,ref.fit,w,h).length)return
 if(r>.875&&points.every(([a,b])=>a>=0&&a<w&&b>=0&&b<h)){
  ref.fit.motion=ref.fit.motion?.map(([name,a,b,...rest])=>[name,x+a*scale,y+b*scale,...rest.map(n=>n*scale)]).filter(([,a,b])=>a>=0&&b>=0&&a<w&&b<h)
  return {points,fit:ref.fit,info:ref.name+' · Visual match · Check alignment'}
 }

}
// Refit the aperture around three user-selected centres. Preserve the performance style.
export function align(src,obj,marks,prior={}){
 const [[l,ly],[r,ry],[mx,my]]=marks,d=r-l
 const {width:w,height:h}=src.canvas
 if(d<Math.max(22,w*.033)||Math.abs(ry-ly)>.72*d||mx<l||mx>r||my<(ly+ry)/2+.15*d||my>(ly+ry)/2+1.65*d)throw Error('Choose both eye centres from left to right, then the centre of the lips.')
 const points=structuredClone(marks)
 const [s,t]=obj.points.slice(3)
 const reuse=s&&t&&s[0]<l&&t[0]>r&&Math.min(s[1],t[1])>my&&Math.max(s[1],t[1])<my+2.6*d
 points.push(...(reuse?[s,t]:[[Math.max(1,l-.86*d),Math.min(h-1,my+1.04*d)],[Math.min(w-1,r+.86*d),Math.min(h-1,my+1.04*d)]]))
 const fit={...obj.fit,softLids:true,lidSlope:[(ry-ly)/d,(ry-ly)/d],curve:.028,tilt:0,open:.17,mw:prior.mw??.34,travel:.032}
 delete fit.path2
 for(const i of [0,1]){
  const side=i?'r':'l'
  fit[side+'w']=prior[side+'w']??.48
  fit[side+'h']=prior[side+'h']??.245
  fit['angle'+i]=0;fit['irisX'+i]=fit['irisY'+i]=0;fit['irisR'+i]=.36
  delete fit['path'+i]
  trace(src,points,fit,i)
  if(warnings(points,fit,w,h).length)delete fit['path'+i]
 }
 const errors=warnings(points,fit,w,h)
 if(errors.length)throw Error(errors.join(' · '))
 return {points,fit}
}

// Low resolution comparison for a saved, re-encoded version of the same composition.
export function printOf(src){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=36
 const ctx=canvas.getContext('2d')
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(src.canvas,0,0,36,36)
 return ctx.getImageData(0,0,36,36).data
}
export function similarDraft(rows,src){
 const fingerprint=printOf(src),{width,height}=src.canvas
 let best,limit=4
 for(const row of rows){
  if(!row.print||row.print.length!==fingerprint.length||Math.abs(row.w/row.h-width/height)>.002)continue
  let sum=0
  for(let i=0;i<fingerprint.length;i++)sum+=Math.abs(row.print[i]-fingerprint[i])
  const err=sum/fingerprint.length
  if(err>=limit)continue
  const {fit,points}=structuredClone(row.settings),ratio=width/row.w
  const scaled=points.map(pt=>pt.map(v=>v*ratio))
  if(warnings(scaled,fit,width,height).length)continue
  if(fit.motion)fit.motion=fit.motion?.map(([name,...values])=>[name,...values.map(v=>v*ratio)])
  best={points:scaled,fit,info:'Local match · '+row.name+' · Check your saved alignment'}
  limit=err
 }
 return best
}
