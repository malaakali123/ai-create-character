// Coarse to fine template localization. Score is image correlation, not a probability.
import bank from './patterns.js'
function match({pixels,w,h,omit}){
 const data=new Float32Array(w*h)
 for(let i=0;i<data.length;i++)data[i]=(pixels[i*4]+pixels[i*4+1]*2+pixels[i*4+2])*pixels[i*4+3]/1020
 const patterns=Object.entries(bank).filter(([k])=>k!==omit).map(([key,[x,y,d,W,H,str]])=>{
  const values=Float32Array.from(atob(str),c=>c.charCodeAt(0))
  return {values,key,x,y,d,W,H}
 })
 const offsets=[],fine=[]
 for(let j=0;j<36;j++)for(let i=0;i<48;i++){
  fine.push(j*48+i)
  if(i%4===2&&j%4===1&&j>=5&&j<=29&&i>=6&&i<44)offsets.push(j*48+i)
 }
 const norm=(v,a)=>{
  let sum=0,ss=0
  for(const i of a){sum+=v[i];ss+=v[i]*v[i]}
  const den=Math.sqrt(Math.max(1,ss-sum*sum/a.length))
  return Float32Array.from(a,i=>(v[i]-sum/a.length)/den)
 }
 for(const p of patterns){p.coarse=norm(p.values,offsets);p.full=norm(p.values,fine)}
 function positions(a,d){
  return Int32Array.from(a,i=>Math.round((i%48-23.5)*d/24)+w*Math.round((Math.floor(i/48)-14.5)*d/24))
 }
 const buf=new Float32Array(fine.length)
 function sample(start,idx){
  let sum=0,ss=0
  for(let k=0;k<idx.length;k++){
   const b=data[start+idx[k]]
   buf[k]=b;sum+=b;ss+=b*b
  }
  const variance=ss-sum*sum/idx.length
  return variance>144*idx.length?1/Math.sqrt(variance):0
 }
 function score(v,s){
  let n=0
  for(let j=0;j<v.length;j++)n+=buf[j]*v[j]
  return n*s
 }
 const hits=[]
 for(let d=Math.max(14,w*.08);d<w*.49;d*=1.105){
  const step=Math.max(1,Math.round(d*.063)),idx=positions(offsets,d)
  let best=[]
  for(let y=Math.ceil(.625*d);y<Math.min(h*.77,h-.875*d);y+=step)
   for(let x=Math.ceil(d);x<w-d;x+=step){
    const s=sample(y*w+x,idx)
    if(!s)continue
    for(const p of patterns){
     const r=score(p.coarse,s)
     if(r<.49||best.length>=6&&r<=best[5].r)continue
     best.push({x,y,d,r,p});best.sort((a,b)=>b.r-a.r);best.length=Math.min(best.length,6)
    }
   }
  hits.push(...best)
 }
 let top={r:0}
 for(const guess of hits.sort((a,b)=>b.r-a.r).slice(0,26)){
  const {x,y,d,p}=guess
  let hit={r:0}
  for(let i=-2;i<=2;i++){
   const D=d*(1+i*.027),idx=positions(fine,D),q=Math.max(1,Math.round(.025*D))
   for(let X=x-2*q;X<=x+2*q;X+=q)for(let Y=y-2*q;Y<=y+2*q;Y+=q){
    if(X<D||X+D>=w||Y<D*.625||Y+.875*D>=h)continue
    const r=score(p.full,sample(Y*w+X,idx))
    if(r>hit.r)hit={key:p.key,x:X,y:Y,d:D,r}
   }
  }
  if(hit.r>top.r)top=hit
 }
 return top
}
self.onmessage=e=>postMessage(match(e.data))
