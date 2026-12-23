import {proposals} from './scan.js'
import {InferenceSession,Tensor,env} from './ort.wasm.min.mjs'
env.wasm.numThreads=1
env.wasm.wasmPaths=new URL('./',import.meta.url).href
let session

const c=new OffscreenCanvas(256,256),g=c.getContext('2d',{willReadFrequently:true})
const pairs=[4,3,2,1,0,10,9,8,7,6,5,19,18,17,22,21,20,13,12,11,16,15,14,23,26,25,24,27]
async function infer(image,{x,y,d,angle},flip=false){
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#888';g.fillRect(0,0,256,256)
 if(flip)g.setTransform(-1,0,0,1,256,0)
 g.imageSmoothingQuality='high'
 g.translate(128,128);g.rotate(-(angle||0));g.scale(256/d,256/d);g.drawImage(image,-x,-y)
 const pixels=g.getImageData(0,0,256,256).data,arr=new Float32Array(196608)
 for(let i=0;i<65536;i++){
  arr[i]=(pixels[i*4]/255-.485)/.229
  arr[i+65536]=(pixels[i*4+1]/255-.456)/.224
  arr[i+131072]=(pixels[i*4+2]/255-.406)/.225
 }
 const out=await (await session).run({image:new Tensor('float32',arr,[1,3,256,256])})
 return out.points.data
}
function decode(box,raw,mirror){
 const {x,y,d}=box
 const pts=pairs.map((other,i)=>{
  const m=raw.subarray(i*4096,(i+1)*4096)
  let a=0
  for(let j=0;j<4096;j++){
   if(mirror)m[j]=(m[j]+mirror[other*4096+(j&~63)+Math.min(63,64-(j&63))])/2
   if(m[j]>m[a])a=j
  }
  const u=a%64,v=a>>6
  let weight=0,dx=0,dy=0
  for(let l=Math.max(-v,-3);l<=Math.min(63-v,3);l++)for(let k=Math.max(-u,-3);k<=Math.min(63-u,3);k++){
   const q=Math.max(0,m[a+64*l+k]-.04)**1.35
   weight+=q;dx+=k*q;dy+=l*q
  }
  const U=d*((u+dx/(weight||1))/64-.5),V=d*((v+dy/(weight||1))/64-.5)
  const cos=Math.cos(box.angle||0),sin=Math.sin(box.angle||0)
  return [x+U*cos-V*sin,y+U*sin+V*cos,m[a]]
 })
 const avg=indices=>indices.reduce((s,i)=>s+Math.min(1,pts[i][2]),0)/indices.length
 const eye=avg([11,12,13,14,15,16,17,18,19,20,21,22]),mouth=avg([24,25,26,27])
 const gap=pts[18][0]-pts[12][0]
 const valid=gap>.16*d&&gap<.54*d&&pts[25][1]>(pts[12][1]+pts[18][1])/2+.2*gap&&pts[13][0]>pts[11][0]&&pts[19][0]>pts[17][0]
 return {pts,score:valid?.66*eye+.34*mouth:0,eye,mouth,box}
}
self.onmessage=async({data:{image,seed}})=>{
 try{
  const [runtime,bank]=await Promise.all([
   InferenceSession.create(new URL('landmarks.onnx',import.meta.url).href,{executionProviders:['wasm']}),
   seed?.only?null:fetch(new URL('lbp.json',import.meta.url)).then(r=>r.json())
  ])
  session=runtime
  const groups=seed?.only?[]:proposals(image,bank)
  const boxes=groups.filter(o=>o.n>=2).slice(0,2).map(o=>({...o,d:o.d*1.38}))
  if(seed)boxes.push(seed)
  if(!seed?.only&&(!boxes.length||groups[0]?.n<3))boxes.push(...[.31,.45,.19].map((h,i)=>({x:image.width*.5,y:image.height*h,d:image.width*[.62,.87,.36][i]})))
  let top
  for(const box of boxes){
   const raw=await infer(image,box),hit=decode(box,raw)
   if(!top||top.score<hit.score)top={...hit,raw}
   if(top.score>.84)break
  }
  if(top.score>.29){
   const pts=top.pts,a=pts[12],b=pts[18],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,d=Math.hypot(a[0]-b[0],a[1]-b[1])*3.24
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
   const box={x:x-Math.sin(angle)*d*.057,y:y+.057*d,d,angle}
   const raw=await infer(image,box),next=decode(box,raw)
   if(next.score>=top.score-.035)top={...next,raw}
   top=decode(top.box,top.raw,await infer(image,top.box,true))
  }
  delete top.raw
  postMessage({...top,groups})
 }catch(error){postMessage({error:String(error)})}
 finally{image.close()}
}
