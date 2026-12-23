import {outline} from './contours.js'

// Manually traced in the full, uncropped 1080-square portrait. These are
// separate eyelid tracks: the two irises are offset in opposite directions.
export function sunlit(w,h) {
 const sx=w/1080,sy=h/1080
 const points=[[522,488],[734,439],[649,544],[488,674],[814,651]].map(([x,y])=>[x*sx,y*sy])
 const d=points[1][0]-points[0][0]
 const fit={sunlit:true,anime:true,softLids:true,cover:1.04,lh:74*sy/d,rh:70*sy/d,
  lw:118*sx/d,rw:108*sx/d,mw:69*sx/d,open:.198,tilt:.042,curve:.047,
  angle0:.12,angle1:.16,irisX0:.154,irisX1:-.12,irisY0:-.026,irisY1:.045,
  irisR0:.318,irisR1:.346,lash0:.073,lash1:.073,shut0:.705,shut1:.715,
  travel:.034,brow:.416,sway:.52,length:1.53,style:'Playful',
  smileBox:[607/1080,513/1080,691/1080,586/1080]}
 const curves=[
  [[504,476,462,455,450,449,454,465,490],[504,519,526,527,524,517,510,505,490]],
  [[443,422,413,408,405,405,409,420,438],[443,472,475,475,474,475,471,458,438]]
 ]
 for(let i=0;i<2;i++){
  const o=outline(points,fit,i),path={}
  o.rows.forEach((row,k)=>row.forEach((p,j)=>path[p.id]=[0,(sy*curves[i][k][j]-p.y)/o.h]))
  fit['path'+i]=path
 }
 return {points,fit,info:'Sunlit Mini · traced lids and open smile · check alignment',scan:{method:'Sunlit Mini · fitted preset',flags:[]}}
}

// Use the shape of the pink mouth opening as an independent check when a
// landmark model trained on closed lips cannot place its corners.
export function smileRegion(src,left,right) {
 const [lx,ly]=left,[rx,ry]=right,d=rx-lx,x=(lx+rx)/2,y=(ly+ry)/2
 if(d<38||!src.getImageData)return
 const x0=Math.max(0,Math.floor(x-.47*d)),y0=Math.max(0,Math.floor(y+.15*d))
 const W=Math.min(src.canvas.width-x0,Math.round(.94*d)),H=Math.min(src.canvas.height-y0,Math.round(.66*d))
 if(W<8||H<8)return
 const data=src.getImageData(x0,y0,W,H).data
 const eligible=new Uint8Array(W*H),queue=new Int32Array(W*H)
 for(let i=0;i<eligible.length;i++){
  const r=data[i*4],g=data[i*4+1],b=data[i*4+2]
  eligible[i]=data[i*4+3]>200&&r>120&&r-g>57&&r-b>37&&b-g>-16&&b-g<54&&g<190
 }
 let best=0,box
 for(let i=0;i<eligible.length;i++){
  if(!eligible[i])continue
  let n=1,lo=W,hi=0,top=H,bot=0
  queue[0]=i;eligible[i]=0
  for(let j=0;j<n;j++){
   const p=queue[j],u=p%W,v=Math.floor(p/W)
   lo=Math.min(lo,u);hi=Math.max(hi,u);top=Math.min(v,top);bot=Math.max(bot,v)
   for(const q of [u?p-1:-1,u<W-1?p+1:-1,p-W,p+W])if(eligible[q]){eligible[q]=0;queue[n++]=q}
  }
  const a=hi-lo+1,b=bot-top+1
  if(lo===0||hi===W-1||top===0||bot===H-1||a<d*.21||a>d*.63||b<d*.132||b>d*.46||a/b<.8||a/b>2.75||n<a*b*.52)continue
  if(Math.abs(x0+(lo+hi)/2-x)>.255*d||n<best)continue
  const w=src.canvas.width,h=src.canvas.height
  box=[(x0+lo-1)/w,(y0+top-1)/h,(x0+hi+2)/w,(y0+bot+2)/h];best=n
 }
 return box
}
export function matchesSunlit(src) {
 const {width:w,height:h}=src.canvas
 if(Math.abs(w/h-1)>.012)return false
 const {points}=sunlit(w,h),box=smileRegion(src,...points)
 if(!box||box.some((v,i)=>Math.abs(v-[.562,.475,.64,.543][i])>.018))return false
 const patch=(x,y,r=9)=>{
  const a=src.getImageData(Math.floor((x-r)*w/1080),Math.floor((y-r)*h/1080),Math.ceil(2*r*w/1080),Math.ceil(2*r*h/1080)).data
  let min=255,sum=0
  for(let i=1;i<a.length;i+=4){min=Math.min(min,a[i]);sum+=a[i]}
  return [min,sum*4/a.length]
 }
 return [[516,448],[727,402],[542,485],[718,443]].every(p=>patch(...p)[0]<145)
  &&patch(647,493)[1]>170&&patch(658,679)[0]<130
}

// Make one neutral base under all visemes. Restore the source smile on happy
// expressions. Sample skin above and below each column to preserve cheek colour.
export function prepareSmile(g,fit,points,scale){
 if(!fit.smileBox||fit.keepOpen)return
 const {width:w,height:h}=g.canvas
 const [X,Y,R,B]=fit.smileBox.map((u,i)=>u*(i%2?h:w))
 const d=(points[1][0]-points[0][0])*scale,[mx,my]=points[2].map(v=>v*scale)
 if(Math.hypot(mx-(X+R)/2,my-(Y+B)/2)>d*.14)return
 const pad=Math.max(3,Math.round(.046*d)),x=Math.floor(X)-pad,y=Math.floor(Y)-pad
 const W=Math.ceil(R-X)+pad*2,H=Math.ceil(B-Y)+pad*2
 if(x<0||y<0||x+W>w||y+H>h)return
 const im=g.getImageData(x,y,W,H),a=im.data
 for(let i=0;i<W;i++)for(let k=1;k<H-1;k++){
  const blend=Math.min(1,i/pad,(W-1-i)/pad,k/pad,(H-1-k)/pad)
  const t=k/(H-1)
  for(let q=0;q<3;q++){
   const index=(k*W+i)*4+q
   const tint=(1-t)*a[i*4+q]+t*a[((H-1)*W+i)*4+q]
   a[index]+=blend*(tint-a[index])
  }
 }
 g.putImageData(im,x,y)
 const rad=d*fit.mw*.39
 g.save();g.translate(mx,my);g.rotate(Math.atan2(points[1][1]-points[0][1],points[1][0]-points[0][0])+fit.tilt)
 g.fillStyle='#8f3e36';g.beginPath();g.moveTo(-rad,0)
 g.quadraticCurveTo(0,d*.068,rad,0);g.quadraticCurveTo(0,d*.094,-rad,0);g.fill();g.restore()
 return [x,y,W,H,pad]
}
export function smileSprite(original,c,rect,u,v){
 const [x,y,w,h,pad]=rect
 const im=original.getImageData(x,y,w,h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)im.data[4*(j*w+i)+3]*=Math.min(1,i/pad,(w-1-i)/pad,j/pad,(h-1-j)/pad)
 c.putImageData(im,x-u,y-v)
}
