import {giftMouth} from './stella-art.js?v=5'
import {preparePetal} from './petal-lids.js'
import {tideMouth} from './tide-paint.js'
import {prepareSmile,smileSprite} from './sunlit.js'
import {cutArtwork} from './matte.js'
import {outline,eyelids,warnings} from './contours.js?v=silk1'
import {makeZip} from '../export.js'
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
export function surface(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})}
export const png=c=>new Promise((ok,no)=>c.canvas.toBlob(b=>b?ok(b):no(Error('Could not encode image'))))
let vision
async function model(type,file,options={}){
 const lib=await import('../vision/vision_bundle.mjs')
 vision??=lib.FilesetResolver.forVisionTasks('../vision/wasm')
 return lib[type].createFromOptions(await vision,{baseOptions:{modelAssetPath:'../'+file},runningMode:'IMAGE',...options})
}
export async function inspect(src,status,matched=null,enableAnime=true){
 const {width:w,height:h}=src.canvas
 let face,body,mask,hair
 async function detect(type,file,opts,fn){
  status('Finding '+type.replace('Landmarker','').replace('ImageSegmenter','hair & silhouette')+'…')
  let m
  try{m=await model(type,file,opts);fn(m)}catch(e){console.warn(type,e)}finally{m?.close()}
 }
 if(!matched)await detect('PoseLandmarker','assets/pose.task',{minPoseDetectionConfidence:.3,minPosePresenceConfidence:.3},m=>{body=m.detect(src.canvas).landmarks[0]})
 if(!matched)await detect('FaceLandmarker','vision/face_landmarker.task',{minFaceDetectionConfidence:.32,minFacePresenceConfidence:.32},m=>{
  const crops=[[0,0,w,h],[0,0,w,Math.min(w,h)]]
  if(body){const d=Math.max(.16*w,Math.abs(body[7].x-body[8].x)*w*2);crops.unshift([body[0].x*w-d/2,body[0].y*h-d/2,d,d])}
  for(const scale of [.65,.48]){
   const a=scale*Math.min(w,h)
   for(const cy of [.38,.54,.24])crops.push([(w-a)/2,cy*h-a/2,a,a])
  }
  for(const [x,y,a,b] of crops){
   const c=surface(640,Math.round(640*b/a));c.drawImage(src.canvas,x,y,a,b,0,0,640,c.canvas.height)
   const p=m.detect(c.canvas).faceLandmarks[0]
   if(!p)continue
   const q=p.map(t=>[t.x*a+x,t.y*b+y])
   const dist=(q[263][0]+q[362][0]-q[33][0]-q[133][0])/2
   const drop=q[13][1]-(q[33][1]+q[263][1])/2
   if(dist<w*.035||drop<.23*dist||drop>1.55*dist||q[13][0]<q[33][0]||q[13][0]>q[263][0])continue
   if([33,263,13].some(i=>q[i][0]<0||q[i][0]>w||q[i][1]<0||q[i][1]>h))continue
   face=q;break
  }
 })
 await detect('ImageSegmenter','vision/segment1.tflite',{outputCategoryMask:false,outputConfidenceMasks:true},m=>{
  const k=Math.min(1,640/Math.max(w,h)),small=surface(Math.round(w*k),Math.round(h*k));small.drawImage(src.canvas,0,0,small.canvas.width,small.canvas.height)
  const out=m.segment(small.canvas)
  mask=out.confidenceMasks[0].getAsFloat32Array().slice()
  hair=out.confidenceMasks[1]?.getAsFloat32Array().slice()
  const resize=arr=>{
   const result=new Uint8ClampedArray(w*h),W=small.canvas.width,H=small.canvas.height
   const map=small.createImageData(W,H)
   for(let i=0;i<arr.length;i++){map.data[i*4]=arr[i]*255;map.data[i*4+3]=255}
   small.putImageData(map,0,0);const enlarged=surface(w,h);enlarged.drawImage(small.canvas,0,0,w,h)
   const values=enlarged.getImageData(0,0,w,h).data
   for(let i=0;i<result.length;i++)result[i]=values[i*4]
   return result
  }
  mask=resize(mask);if(hair)hair=resize(hair)
  out.close()
 })
 if(matched)return {...matched,mask,hair}
 if(body&&(body[11].x-body[12].x<.14||body[11].visibility<.35||body[12].visibility<.35))body=null
 const xy=i=>[body[i].x*w,body[i].y*h],mid=(a,b)=>a.map((v,i)=>(v+b[i])/2)
 let points=face?[mid(face[33],face[133]),mid(face[362],face[263]),mid(face[13],face[14])]:body?[xy(5),xy(2),mid(xy(9),xy(10))]:[]
 if(!points.length||points[1][0]-points[0][0]<w*.035)points=[[.41*w,.25*h],[.59*w,.25*h],[.5*w,.34*h]]
 const d=points[1][0]-points[0][0],y=points[2][1]
 if(body&&(Math.min(body[11].y,body[12].y)*h<y||Math.max(body[11].y,body[12].y)*h>y+3*d))body=null
 points.push(...(body?[xy(12),xy(11)]:[[points[0][0]-d,y+d],[points[1][0]+d,y+d]]))
 points.forEach(p=>{p[0]=clamp(p[0],0,w);p[1]=clamp(p[1],0,h)})
 const eye=(a,b,c,e)=>face?[clamp(Math.abs(face[a][0]-face[b][0])/d,.32,.78),clamp(Math.abs(face[c][1]-face[e][1])/d,.10,.48)]:[.5,.2]
 const left=eye(33,133,159,145),right=eye(362,263,386,374)
 const result={points,mask,hair,info:(face?'Face detected':body?'Pose estimate':'Manual placement needed')+' · '+(body?'Shoulders detected':'Check shoulders'),fit:{lw:left[0],lh:left[1],rw:right[0],rh:right[1],mw:face?clamp(Math.abs(face[61][0]-face[291][0])/d,.28,.85):.49,open:.23,tilt:0,curve:.03,sway:1,length:1}}
 if(face){
  const lids=[
   [[33,246,161,160,159,158,157,173,133],[33,7,163,144,145,153,154,155,133]],
   [[362,398,384,385,386,387,388,466,263],[362,382,381,380,374,373,390,249,263]]
  ]
  const f=result.fit
  for(const [i,rows] of lids.entries()){
   const o=outline(points,f,i),offsets={}
   for(const [side,row] of rows.entries())for(let j=0;j<=8;j++){
    const p=o.rows[side][j],q=face[row[j]]
    offsets[p.id]=[clamp((q[0]-p.x)/o.w,-.048,.048),clamp((q[1]-p.y)/o.h,-.34,.34)]
   }
   f['path'+i]=offsets
   if(warnings(points,f,w,h).length)delete f['path'+i]
  }
  const angle=Math.atan2(face[291][1]-face[61][1],face[291][0]-face[61][0])
  f.tilt=clamp(angle-Math.atan2(points[1][1]-points[0][1],d),-.45,.45)
 }
 const f=result.fit
 f.softLids=true
 f.travel=clamp(Math.min(f.lh,f.rh)*.145,.019,.039)
 f.lidSlope=[0,1].map(i=>outline(points,f,i).slope)
 f.open=clamp(f.mw*.45,.13,.22)
 f.sway=.62
 if(face){
  for(const [i,iris] of [468,473].entries()){
   const o=outline(points,f,i),[x,y]=points[i]
   if(!face[iris])continue
   f['irisX'+i]=clamp((face[iris][0]-x)/o.w,-.23,.23)
   f['irisY'+i]=clamp((face[iris][1]-y)/o.h,-.18,.18)
   f['irisR'+i]=clamp(Math.hypot(face[iris+1][0]-face[iris+3][0],face[iris+1][1]-face[iris+3][1])/(2*o.w),.21,.43)
   f['lash'+i]=clamp(o.h/d*.28,.034,.09)
  }
 }
 if(face||body){
  const match=lipSeam(src,points)
  if(match){
   const before=points[2],tilt=result.fit.tilt
   points[2]=match.point
   result.fit.tilt=clamp(Math.atan(match.slope)-Math.atan2(points[1][1]-points[0][1],d),-.45,.45)
   if(warnings(points,result.fit,w,h).length){points[2]=before;result.fit.tilt=tilt}
   else result.info+=' · Lip seam fitted'
  }else result.info+=' · Check lips'
 }
 if(enableAnime){
  status('Fitting 28 anime landmarks on this device…')
  let note='Face uncertain · check eyes and lips'
  try{
   const {detectAnime,fitAnime}=await import('./detect.js?v=sunlit5')
   const seed=(face||body)?{x:(points[0][0]+points[1][0])/2,y:(points[0][1]+points[1][1])/2+.13*d,d:3.24*d}:undefined
   const hit=await detectAnime(src,seed)
   const tuned=fitAnime(src,result,hit,lipSeam)
   if(tuned)Object.assign(result,tuned)
  }catch(err){note='Anime model unavailable · check anchors';console.warn(note,err)}
  if(!result.scan){
   result.info+=' · '+note
   result.scan={method:face?'Face landmarks':body?'Pose estimate':'Manual placement',flags:[note]}
  }
 }
 if(face||body||result.fit.anime){
  const {followHair}=await import('./creator-checks.js')
  const profile=followHair(hair,w,h,result.points)
  if(profile){Object.assign(result.fit,profile);if(result.fit.anime)result.fit.sway=Math.min(.65,profile.sway??.61);result.info+=' · Hair length fitted'}
 }
 return result
}
let plume
function petalPlume(){
 return plume??=fetch(new URL('../assets/petal-tail.png',import.meta.url)).then(r=>r.blob()).then(b=>createImageBitmap(b)).catch(e=>{plume=null;throw e})
}
export async function forge(src,{points,fit:f,name,mask,hair,cut,art,strokes},scale=1,preview=false,compactBase=false){
 const w=Math.round(src.canvas.width*scale),h=Math.round(src.canvas.height*scale)
 const [L,R,M,S,T]=points.map(p=>p.map(x=>x*scale)),[mx,my]=M,x=(L[0]+R[0])/2,y=(L[1]+R[1])/2,d=R[0]-L[0],a=Math.atan2(R[1]-L[1],d)
 if(d<12||my<=y||Math.abs(a)>.82)throw Error('Place the teal eye points left to right, with the lip point below.')
 const base=surface(w,h),hairMap=surface(w,h)
 base.drawImage(src.canvas,0,0,w,h)
 if(cut&&mask)cutArtwork(base,src,mask,strokes,f.sunlit||points)
 const im=base.getImageData(0,0,w,h),hm=hairMap.createImageData(w,h)
 for(let i=0;i<w*h;i++){
  const u=i%w,v=Math.floor(i/w),k=Math.floor(v/scale)*src.canvas.width+Math.floor(u/scale)

  const side=clamp((Math.abs(u-x)/d-.72)*4,0,1),top=clamp((y-v)/d*3-.7,0,1)
  hm.data[4*i]=Math.round(255*Math.max(hair?.[k]/255||0,Math.max(side,top)*(hair?.length ? .12:.47)*clamp((my+1.2*d-v)/d,0,1))*im.data[4*i+3]/255/8)*8
  hm.data[4*i+3]=255
 }
 base.putImageData(im,0,0);hairMap.putImageData(hm,0,0)
 const files=[],meta={build:'ts2',size:[w,h],eyes:[],layers:{}},sprites={build:'ts2',version:1,layers:{}}
 const assets={}
 function add(path,c){if(preview){assets[path+".png"]=c.canvas;return}files.push(png(c).then(b=>b.arrayBuffer()).then(buf=>['built/'+path+'.png',new Uint8Array(buf)]))}
 const E=(cx,cy,rx,ry)=>({cx,cy,rx,ry})
 const at=(u,v)=>E(x+u*d,y+v*d,.27*d,.24*d)
 const rig={version:1,image:{width:w,height:h},head:{...E(x,y-.37*d,1.55*d,1.7*d),shiftX:d*.095,shiftY:d*.073,pivotX:mx,pivotY:my+.54*d,maxRoll:.084,weightBand:[my+.14*d,my+1.05*d],turnBand:[my,my+.85*d]},
 body:{pivotX:w/2,pivotY:h*.94,maxRoll:.026,breathBand:[my+.26*d,Math.max(my+d,h*.9)],rollBand:[my,h+1],chest:E((S[0]+T[0])/2,(S[1]+T[1])/2+.45*d,1.4*d,d),shoulders:[S,T].map(p=>E(...p,d*.71,d*.5))},
 face:{nose:at(0,.3),mouth:E(mx,my,d*.39,d*.23),eyeA:E(...L,.4*d,.32*d),eyeB:E(...R,.4*d,.32*d),earL:at(-1,0),earR:at(1,0),brow:{...E(x,y-(f.brow??.29)*d,d,d*.28),band:[y-((f.brow??.29)+.31)*d,y-((f.brow??.29)-.21)*d]},jaw:{...E(mx,my+.27*d,.8*d,.4*d),band:[my,my+.58*d]}},
 mouth:{cx:mx,cy:my,angle:a+f.tilt,halfLen:f.mw*d/2,bow:f.curve*d,area:{...E(mx,my,f.mw*d*.68,d*.28),angle:a+f.tilt}},
 cheeks:[L,R].map(([u,v])=>[u,v+d*.27]),eyes:[],strands:[],buns:{},
 mesh:{baseCell:Math.max(11,Math.round(h/94)),fine:{x0:Math.max(0,Math.floor(x-d)),x1:Math.min(w,Math.ceil(x+d)),y0:Math.max(0,Math.floor(y-.68*d)),y1:Math.min(h,Math.ceil(my+.6*d)),cell:Math.max(3,Math.round(d/40))},handCell:9,tasselCell:6,eyeBallCell:3,eyeCell:3,spriteCell:3},view:{padTop:.035,padSide:.04,gazeCenter:[x,y],irisTravel:d*(f.travel??.038)}}
 for(const side of [-1,1])for(const j of [0,1,2]){
  const u=side*(j===0?.29:j===1?1.02:1.36)
  const nodes=[0,.33,.66,1].map(t=>{
   const px=clamp(x+d*u*(.78+.24*t),0,w),py=clamp(y+d*(-1.14+t*(j===0?1:1.82*f.length)),0,h)
   if(!f.anime||!hair||!j||!t)return [px,py]
   // Pull each guide toward nearby strand pixels without dragging across the face.
   let mass=0,offset=0
   for(let step=-12;step<=12;step++){
    const delta=step*d*.032,col=Math.round((px+delta)/scale),row=Math.round(py/scale)
    if(col<0||col>=src.canvas.width||row>=src.canvas.height||side*(px+delta-x)<.72*d)continue
    const weight=Math.max(0,hair[row*src.canvas.width+col]-136)*(1-Math.abs(step)/13)
    mass+=weight;offset+=weight*delta
   }
   return [mass>140?clamp(px+clamp(offset/mass,-.19*d,.19*d),0,w):px,py]
  })
  rig.strands.push({name:'hair'+rig.strands.length,nodes,sigma:d*.27,max:Math.max(.01,d*f.sway*(j?.052:.018)),k:f.anime?[1.09,1,.91][j]:1})
 }
 function crop(cx,cy,r){
  const x0=Math.max(0,Math.floor(cx-r)),y0=Math.max(0,Math.floor(cy-r)),cw=Math.min(w,Math.ceil(cx+r))-x0,ch=Math.min(h,Math.ceil(cy+r))-y0
  return [x0,y0,cw,ch]
 }
 const original=surface(w,h);original.drawImage(base.canvas,0,0)
 function skin(cx,cy){
  const colors=[]
  for(let i=-4;i<=4;i++)for(let j=-1;j<=1;j++){
   const k=(clamp(Math.round(cy+j*d*.035),0,h-1)*w+clamp(Math.round(cx+i*d*.03),0,w-1))*4
   colors.push(Array.from(im.data.slice(k,k+3)))
  }
  colors.sort((a,b)=>a[1]-b[1]);return 'rgb('+colors[18].join(',')+')'
 }
 function patch(c,cx,cy,angle,rx,ry,color){
  c.save();c.translate(cx,cy);c.rotate(angle);c.scale(rx,ry)
  const g=c.createRadialGradient(0,0,.68,0,0,1);g.addColorStop(0,color);g.addColorStop(1,color.replace('rgb(','rgba(').replace(')',',0)'));c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 add('hairmask',hairMap)
 if(f.petal){
  // A separate, transparent texture sits behind the curls. Keep the master intact.
  const tail=await petalPlume()
  const tex=surface(310,465)
  tex.imageSmoothingQuality='high';tex.drawImage(tail,0,0,310,465)
  meta.layers.petalTail=[0,0,310,465];add('petalTail',tex)
 }
 const issues=warnings(points,f,src.canvas.width,src.canvas.height)
 if(issues.length)throw Error(issues.join(' · '))
 const paint=async part=>{
  if(!art?.[part])return null
  const {image,x,y,size,height=size}=art[part],pic=await createImageBitmap(image)
  return Object.assign((c,u,v)=>c.drawImage(pic,x*scale-u,y*scale-v,size*scale,height*scale),{close:()=>pic.close()})
 }
 if(f.petal){await preparePetal(src);original.petalClosed=src.petalClosed}
 const ai=await paint('eyes'),speech=await paint('mouth')
 for(let i=0;i<2;i++)eyelids({i,points,f,scale,original,surface,rig,meta,sprites,add,crop,d,ai})
 const smile=prepareSmile(base,f,points,scale)
 const lips=outline(points,f,2)
 // Reuse the exact source bytes on this calibrated, uncut portrait.
 if(!smile&&!preview&&scale===1&&!cut&&src.roselleSource)files.push(['built/base.png',src.roselleSource])
 else {
  if(compactBase&&!preview){
   // Preserve alpha and facial detail. At most two levels per opaque channel
   // outside the face before trying smaller dimensions.
   const pixels=base.getImageData(0,0,w,h),buf=pixels.data
   for(let row=0;row<h;row++)for(let col=0;col<w;col++){
    const index=(row*w+col)*4
    if(buf[index+3]!==255||((col-x)/(1.38*d))**2+((row-y)/(1.65*d))**2<1)continue
    for(let q=index;q<index+3;q++)buf[q]=Math.round(buf[q]/4)*4
   }
   base.putImageData(pixels,0,0)
  }
  add('base',base)
 }
 const rect=crop(mx,my,d*.73),[u,v,W,H]=rect,color=skin(mx,my+d*.125)
 for(const [key,width,height,bend] of [['a',1,1,0],['a_half',1,.49,0],['i',1.08,.31,.11],['e',1,.62,.08],['u',.48,.55,0],['o',.68,.97,0],['smile',1,0,.18],['shy',.8,0,.1],['sad',.88,0,-.101],['angry',1,0,-.068]]){
  const c=surface(W,H),id='mouth_'+key,r=d*f.mw*.5*width,B=d*f.open*height
  patch(c,mx-u,my-v,a+f.tilt,d*f.mw*.82,d*.142,color)
  c.translate(mx-u,my-v);c.rotate(a+f.tilt);c.lineWidth=Math.max(1,d*.012);c.strokeStyle='#491421';c.fillStyle='#64162c'
  function lip(j,lower){
   const z=j/32,x=lips.x0+(lips.x1-lips.x0)*z,Y=lips.at(x),arc=4*z*(1-z)
   const X=(x*scale-mx)*width
   return [X,(Y[lower?1:0]*scale-my)-(x*scale-mx)*lips.slope+arc*((lower?.69:-.31)*B+bend*d*.5+(lower?-1:1)*d*.012)]
  }
  if(f.petal){
   // Compact chibi lip line. No cosmetic gloss or dark outer lipstick.
   const smile=key==='smile',soft=key==='shy',down=key==='sad'||key==='angry'
   const W=r*(smile?1.38:B?1.16:1),D=d/192
   const lift=(down?-4:smile?7:soft?4:2)*D
   c.lineCap='round';c.lineJoin='round';c.lineWidth=1.65*D;c.strokeStyle='#9e4334'
   c.beginPath();c.moveTo(-W,-lift)
   if(B){
    c.bezierCurveTo(-W*.66,-B*.28,W*.66,-B*.28,W,-lift)
    c.bezierCurveTo(W*.86,B*1.16,-W*.86,B*1.16,-W,-lift)
    const g=c.createLinearGradient(0,-B*.24,0,B*.88)
    g.addColorStop(0,'#963534');g.addColorStop(1,'#f48879');c.fillStyle=g;c.fill()
    c.save();c.clip();c.fillStyle='#ffab98';c.beginPath();c.ellipse(0,.85*B,W*.9,.51*B,0,0,Math.PI*2);c.fill()
    if(B>11*D){c.fillStyle='#fff1db';c.beginPath();c.moveTo(-W*.82,-B*.26);c.lineTo(-W*.49,-B*.26);c.quadraticCurveTo(-W*.64,B*.22,-W*.82,-B*.26);c.fill()}
    c.restore()
   }else{
    c.quadraticCurveTo(-.55*W,1.45*lift,0,.3*lift)
    c.quadraticCurveTo(.58*W,1.4*lift,W,-lift);c.stroke()
   }
  }else if(f.tidePaint)tideMouth(c,lip,r,B,d,key)
  else {
  c.beginPath();for(let j=0;j<=32;j++)c.lineTo(...lip(j,false))
  if(B){for(let j=32;j>=0;j--)c.lineTo(...lip(j,true));c.fill();c.save();c.clip()
   c.fillStyle='#eb8192';c.beginPath();c.ellipse(0,B*.78+(bend+f.curve)*d*.5,r*.85,B*.56,0,0,Math.PI*2);c.fill()
   c.fillStyle='#fff4ed';c.beginPath();c.ellipse(0,-B*.35+(bend+f.curve)*d*.5,r,B*.24,0,0,Math.PI*2);c.fill();c.restore()
  }else c.stroke()
  }
  if(f.gift)giftMouth(c,original,u,v,mx,my,key,width,height,d)
  if(!f.gift&&smile&&key==='smile'){
   c.resetTransform();c.clearRect(0,0,W,H);smileSprite(original,c,smile,u,v)
  }
  if(speech&&key==='a'){
   c.resetTransform();c.globalCompositeOperation='source-atop';speech(c,u,v)
  }
  sprites.layers[id]=rect;add('sprites/'+id,c)
 }
 if(preview){
  if(f.motion)rig.tsZones=f.motion.map(([name,...v])=>[name,...v.map(x=>x*scale)]).map(([name,cx,cy,rx,ry,dx,dy])=>({name,cx,cy,rx,ry,dx,dy,power:1}))
  ai?.close();speech?.close()
  assets['layers.json']={previewData:meta}
  assets['sprites/sprites.json']={previewData:sprites}
  return {rig,assets,release(){}}
 }
 for(const [path,obj] of [['avatar',{eyeFinish:[f.finish0??null,f.finish1??null],motion:f.motion?.map(([name,...nums])=>[name,...nums.map(n=>n*scale)]),format:'mesh-avatar',version:1,name:name||'Portrait'}],['rig',rig],['built/layers',meta],['built/sprites/sprites',sprites]])files.push([path+'.json',JSON.stringify(obj)])
 ai?.close();speech?.close()
 return makeZip(await Promise.all(files))
}
// Seek a thin lip seam with lighter skin on BOTH sides. Reject jawlines,
// isolated nose marks and wide open mouths rather than forcing a correction.
export function lipSeam(src,points,small=false){
 const [[l,ly],[r,ry],[x,y]]=points,d=r-l,base=(ly+ry)/2
 if(d<40)return
 const size=200,c=surface(size,size)
 c.drawImage(src.canvas,x-.5*d,base+.2*d,d,d,0,0,size,size)
 const pixels=c.getImageData(0,0,size,size).data
 function light(i,j){
  const n=4*(Math.round(j)*size+i)
  return pixels[n+3]<200?0:pixels[n+1]*.75+pixels[n]*.25
 }
 let best=small?11:17,match
 for(let j=small?19:42;j<179;j++){
  const Y=base+(.2+j/size)*d
  if(Math.abs(Y-y)>(small?.21:.39)*d)continue
  for(const slope of [(ry-ly)/d,0,(ry-ly)/d-.14,(ry-ly)/d+.14]){
   if(Math.abs(slope)>.62)continue
   let sum=0,hits=0,lo=200,hi=0
   for(let i=61;i<=139;i+=2){
    const h=j+(i-100)*slope
    const skin=Math.min(light(i,h-10),light(i,h+10))
    if(skin<110||Math.abs(light(i,h-12)-light(i,h+12))>34||Math.abs(light(i,h-18)-light(i,h+18))>46)continue
    let ink=255
    for(let k=-3;k<=3;k++)ink=Math.min(ink,light(i,h+k))
    const contrast=skin-ink
    if(contrast<27)continue
    hits++;lo=Math.min(i,lo);hi=i;sum+=Math.min(115,contrast)
   }
   const score=sum/40-12*Math.abs(Y-y)/d-10*Math.abs(slope-(ry-ly)/d)
   if(hits>=(small?9:14)&&hi-lo>=(small?21:30)&&lo<93&&hi>107&&score>best){
    best=score;match={point:[x+((lo+hi)/2-100)*d/size,Y],slope,width:(hi-lo+3)*d/size}
   }
  }
 }
 return match
}
