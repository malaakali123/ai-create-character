import {paintLids} from './lid-studio.js'
import {giftLid} from './stella-art.js?v=5'
import {paintPetalLids} from './petal-lids.js'
const cap=(x,a,b)=>Math.min(b,Math.max(a,x))
export function outline(points,f,i){
 const d=points[1][0]-points[0][0],p=points[i],lip=i===2
 const w=d*[f.lw,f.rw,f.mw][i],h=d*[f.lh,f.rh,.024][i]
 const slope=Math.tan(Math.atan2(points[1][1]-points[0][1],d)+(lip?f.tilt:f['angle'+i]||0))
 const edits=f['path'+i]||{}
 const rows=[[],[]]
 for(let k=0;k<=8;k++){
  const z=k/4-1,arc=Math.pow(Math.max(0,1-z*z),.7)
  for(let side=0;side<2;side++){
   const id=side&&k&&k<8?k+8:k,[dx,dy]=edits[id]||[0,0]
   rows[side].push({id,x:p[0]+(z/2+dx)*w,y:p[1]+w*z/2*slope+(lip?d*f.curve*.5*arc:0)+((side-.5)*arc+dy)*h})
  }
 }
 const [top,bot]=rows
 function read(row,x){
  let j=0
  while(j<7&&row[j+1].x<x)j++
  const A=row[j],B=row[j+1],t=B.x>A.x?cap((x-A.x)/(B.x-A.x),0,1):0
  const u=row[Math.max(0,j-1)].y,v=row[Math.min(8,j+2)].y
  return A.y+(B.y-A.y)*t*t*(3-2*t)+.5*t*(1-t)*((1-t)*(B.y-u)-t*(v-A.y))
 }
 const x0=top[0].x,x1=top[8].x
 const at=x=>[read(top,x),read(bot,x)]
 return {rows,at,x0,x1,w,h,nodes:top.concat(bot.slice(1,-1)),slope}
}
// The two end points belong to BOTH rows. An end point must stay outside
// the neighbouring upper AND lower handles, even on a tilted portrait.
export function lidConflicts(o){
 const ids=new Set()
 for(const row of o.rows)for(let j=1;j<row.length;j++){
  if(row[j].x<=row[j-1].x){ids.add(row[j].id);ids.add(row[j-1].id)}
 }
 return ids
}
function crosses(o){
 // Test the actual baked samples as well as the editable control points.
 const inverted=x=>{const [t,b]=o.at(x);return !Number.isFinite(t+b)||b<t-.1}
 for(let k=1;k<40;k++)if(inverted(o.x0+(o.x1-o.x0)*k/40))return true
 for(let k=1;k<23;k++)if(inverted(o.x0+(o.x1-o.x0)*k/23))return true
 return o.nodes.some(p=>inverted(p.x))
}
const invalidLid=o=>lidConflicts(o).size>0||crosses(o)
const outside=(o,W,H)=>o.nodes.some(p=>!Number.isFinite(p.x+p.y)||p.x<0||p.x>=W||p.y<0||p.y>=H)
export function repairEyeFit(points,f,W,H){
 const next={...f},fixed=[]
 for(let i=0;i<2;i++){
  const old=outline(points,f,i),name='path'+i
  if(!invalidLid(old)||!(old.w>0&&old.h>0))continue
  const offsets={...f[name]},span=old.x1-old.x0
  // Keep both corners and all the user's heights where possible.
  if(span>old.w*.35){
   const gap=span*.032
   for(const row of old.rows){
    let prev=old.x0
    for(let k=1;k<8;k++){
     const p=row[k],after=row[k+1].x
     // For one misplaced point prefer the midpoint of its intact neighbours
     // over a near-vertical sliver of iris at the corner.
     const target=(p.x<=prev||p.x>=after)&&after>prev+2*gap?(prev+after)/2:p.x
     const x=cap(target,prev+gap,old.x1-(8-k)*gap)
     if(x!==p.x){
      const [a,b]=offsets[p.id]||[0,0]
      offsets[p.id]=[a+(x-p.x)/old.w,b]
     }
     prev=x
    }
   }
  }
  // On a folded curve, relax edits toward this eye's own original arc.
  // Never reset unrelated landmarks or substitute another portrait.
  for(let step=0;step<=20;step++){
   const t=1-step/20
   const path=Object.fromEntries(Object.entries(offsets).map(([k,[a,b]])=>[k,[a*t,b*t]]))
   const o=outline(points,{...next,[name]:path},i)
   if(o.x1-o.x0<old.w*.35||outside(o,W,H)||invalidLid(o))continue
   next[name]=path;fixed.push(i);break
  }
 }
 return {fit:next,fixed}
}
export function moveLidPoint(points,f,i,id,goal,W,H){
 const o=outline(points,f,i),name='path'+i,path=f[name]||{},base=path[id]||[0,0]
 const p=o.nodes.find(pt=>pt.id===id)
 if(!p||!(o.w>0&&o.h>0))return {limited:true}
 let lo=0,hi=W-1
 const gap=o.w*.032
 for(const row of o.rows){
  const k=row.findIndex(n=>n.id===id)
  if(k<0)continue
  if(k>0)lo=Math.max(lo,Math.min(p.x,row[k-1].x+gap))
  if(k<8)hi=Math.min(hi,Math.max(p.x,row[k+1].x-gap))
 }
 const other=outline(points,f,1-i)
 if(i===0&&id===8)hi=Math.min(hi,other.x0-.25)
 if(i===1&&id===0)lo=Math.max(lo,other.x1+.25)
 if(lo>hi||invalidLid(o))return {limited:true}
 const desiredX=p.x+(goal[0]-base[0])*o.w,desiredY=p.y+(goal[1]-base[1])*o.h
 const dx=(cap(desiredX,lo,hi)-p.x)/o.w,dy=(cap(desiredY,0,H-1)-p.y)/o.h
 const candidate=t=>[base[0]+t*dx,base[1]+t*dy]
 const allowed=t=>!invalidLid(outline(points,{...f,[name]:{...path,[id]:candidate(t)}},i))
 let t=1
 if(!allowed(1)){
  let a=0,b=1
  for(let j=0;j<13;j++){
   const m=(a+b)/2
   if(allowed(m))a=m;else b=m
  }
  t=a
 }
 const value=candidate(t)
 return {value,limited:Math.abs(value[0]-goal[0])+Math.abs(value[1]-goal[1])>1e-6}
}

export function warnings(points,f,W,H){
 const out=[]
 for(let i=0;i<3;i++){
  const o=outline(points,f,i),name=['Left eye','Right eye','Lips'][i]
  if(outside(o,W,H))out.push(name+' outside the image')
  if(lidConflicts(o).size)out.push(name+' handles overlap')
  else if(crosses(o))out.push(name+' contours cross')
 }
 if(outline(points,f,0).x1>=outline(points,f,1).x0)out.push('Eye contours overlap')
 if(points[2][1]<=(points[0][1]+points[1][1])/2)out.push('Move lips below the eyes')
 return out
}
// Search for the high-contrast upper lash just outside the iris.
export function trace(src,points,f,i){
 const o=outline(points,f,i),line={},W=src.canvas.width,H=src.canvas.height
 const data=src.getImageData(0,0,W,H).data
 const lum=(x,y)=>data[(cap(Math.round(y),0,H-1)*W+cap(Math.round(x),0,W-1))*4+1]
 for(const p of o.rows[0].slice(1,-1)){
  let best=14,shift=0
  for(let j=-.28*o.h;j<.24*o.h;j++){
   const y=p.y+j,dy=Math.max(1,.11*o.h)
   const score=lum(p.x,y+dy)-lum(p.x,y-dy)-Math.abs(j)*110/o.h
   if(score>best){best=score;shift=j}
  }
  const prev=f['path'+i]?.[p.id]||[0,0]
  line[p.id]=[prev[0],prev[1]+shift/o.h]
 }
 f['path'+i]={...f['path'+i],...line}
}
// The overlay, interactive renderer and archive use the same eye coordinates,
// including after the two lid corners have been moved independently.
export function irisGeometry(points,f,i,scale=1){
 const o=outline(points,f,i),w=o.x1-o.x0
 return [((o.x0+o.x1)/2+(f['irisX'+i]||0)*w)*scale,(points[i][1]+(f['irisY'+i]||0)*o.h)*scale,(f['irisR'+i]??.36)*w*scale]
}
export function eyelids({i,points,f,scale,original,surface,rig,meta,sprites,add,crop,d,ai,only}){
 const o=outline(points,f,i),x0=o.x0*scale,x1=o.x1*scale,w=x1-x0,h=o.h*scale
 const cx=(x0+x1)/2,cy=points[i][1]*scale
 const rect=crop(cx,cy,Math.max(w*.78,h*.98,...o.nodes.map(p=>Math.abs(p.y*scale-cy)+d*.11)))
 const [u,v,W,H]=rect,curve={x0,x1,top:[],bot:[]},upper=[],lower=[]
 const sample=x=>{const [t,b]=o.at(x/scale);return [t*scale,Math.max(t,b)*scale]}
 for(let j=0;j<24;j++){
  const x=x0+w*j/23,[t,b]=sample(x)
  curve.top.push(t);curve.bot.push(b);upper.push([x,t]);lower.push([x,b])
 }
 rig.eyes.push({...curve,opening:upper.concat(lower.reverse()),roi:[[u,v],[u+W,v],[u+W,v+H],[u,v+H]]});meta.eyes.push(f['irisR'+i]&& (f['irisR'+i]!==.48||f['irisManual'+i]) ? {...curve,iris:irisGeometry(points,f,i,scale),irisEdge:f['irisEdge'+i]}:curve)
 meta.eyes.at(-1).irisSoft=f['finish'+i]?.iris??6
 if(only&&((!f.petal&&!f.gift)||f['finish'+i]?.edited||ai)){
  const area=crop(cx,cy,Math.max(w*.93,h*1.25,...o.nodes.map(p=>Math.abs(p.y*scale-cy)+d*.25)))
  return paintLids({i,f,original,surface,sprites,add,only,d,rect:area,x0,x1,cy,sample,ai})
 }
 const src=original.getImageData(u,v,W,H),data=src.data
 const ix=(x,y)=>4*(cap(Math.round(y-v),0,H-1)*W+cap(Math.round(x-u),0,W-1))
 const rgba=(x,y)=>Array.from(data.slice(ix(x,y),ix(x,y)+4))
 const depth=f['lash'+i]??.074,thick=Math.max(1.4,depth*d)
 const cover=f.cover??1
 const columns=Array.from({length:W},(_,j)=>{
  const x=u+j,[t,b]=sample(x),z=cap((x-x0)/w,0,1),arc=4*z*(1-z),pad=Math.min(x-x0,x1-x)
  let ink=rgba(x,t)
  for(let dy=-thick;dy<=1;dy++){const c=rgba(x,t+dy);if(c[1]<ink[1])ink=c}
  const colors=[]
  for(let dx=-3;dx<=3;dx++)for(const dy of (f.narrowLids?[.09,.13,.155]:[.044,.075,.10]))colors.push(rgba(x+dx,b+d*dy))
  colors.sort((a,b)=>a[1]-b[1])
  const over=[]
  for(let dx=-3;dx<=3;dx++)for(const dy of [1.45,1.7,1.98])over.push(rgba(x+dx,t-thick*dy))
  over.sort((a,b)=>a[1]-b[1])
  return {t,b,ink,skin:colors[12],upper:over[13],pad,arc,z}
 })
 // Keep the source base intact. The aperture moves independently for gaze.
 if(!only)for(const part of ['ball','lash','low','crease']){
  const c=surface(W,H),key='eye'+i+'_'+part,p=original.getImageData(u,v,W,H)
  for(let j=0;j<W*H;j++){
   const {t,b,pad}=columns[j%W],y=v+Math.floor(j/W)
   const visible=part==='ball'?y>=t&&y<=b:part==='lash'?y>=t-thick&&y<t:part==='low'?y>b&&y<=b+2:y>=t-thick-2&&y<t-thick
   if(!visible||pad<0)p.data[4*j+3]=0
   // Retain the complete eye opening. Cutting a second circle here clips
   // the pigment before the editable mask reaches the renderer.
  }
  c.putImageData(p,0,0)
  meta.layers[key]=rect;add(key,c)
 }
 if((!f.petal&&!f.gift)||f['finish'+i]?.edited||ai){
  const area=crop(cx,cy,Math.max(w*.93,h*1.25,...o.nodes.map(p=>Math.abs(p.y*scale-cy)+d*.25)))
  return paintLids({i,f,original,surface,sprites,add,only,d,rect:area,x0,x1,cy,sample,ai})
 }
 if(f.petal&&original.petalClosed&&!ai)return paintPetalLids({i,original,surface,sprites,add,only,f,o,scale})
 // Smooth the sampled skin along the eyelid to avoid vertical streaks.
 const radius=Math.max(3,Math.round(d*.05))
 const blur=key=>columns.map((_,j)=>{
  const colors=columns.slice(Math.max(0,j-radius),j+radius+1).map(c=>c[key]).sort((a,b)=>a[1]-b[1])
  const mid=colors.slice(Math.floor(colors.length*.24),Math.ceil(colors.length*.83))
  return [0,1,2].map(q=>mid.reduce((n,c)=>n+c[q],0)/mid.length)
 })
 const smooth=blur('skin'),above=blur('upper')
 // Cover the iris through the corners on oblique eyes. Avoid sampling bangs for lid colour.
 if(f.anime){
  const central=smooth.filter((_,j)=>columns[j].pad>.17*w).sort((a,b)=>a[1]-b[1])
  const tint=central[Math.floor((f.narrowLids?.81:.68)*central.length)]
  if(tint)for(const row of [smooth,above])for(const c of row){
   // Reject iris, fringe and highlight colours in all three channels.
   const distance=Math.hypot(...c.map((v,i)=>v-tint[i]))
   const mix=cap(.53+distance/100,.53,.99)
   for(let q=0;q<3;q++)c[q]+=mix*(tint[q]-c[q])
  }
 }
 for(const [type,open] of [['closed',0],['smile',0],['quarter',.25],['half',.5],['wide',.75],['angry',.68],['sad',.63],...(f.gift?[['eighth',.125],['three',.375],['five',.625],['seven',.875]]:[])]){
  if(only&&only!==type)continue
  const curved=f.softLids&&open===0
  const c=surface(W,H),key='eyes_'+type+'_'+i,p=c.createImageData(W,H)
  if(f.gift){giftLid(c,original,i,u,v,x0,w,sample,open,type);sprites.layers[key]=rect;add("sprites/"+key,c);continue}
  for(let j=0;j<W;j++){
   const {t,b,ink,pad,arc,z}=columns[j],x=u+j,skin=smooth[j]
   const side=(i?1-z:z)-.5
   const smile=type==='smile',shut=f['shut'+i]??.72
   const rest=t+(b-t)*(smile?.28:shut)
   const guide=cy+h*(shut-.5)*.9+(z-.5)*(f.lidSlope?.[i]!=null?f.lidSlope[i]+Math.tan(f['angle'+i]||0):o.slope)*w+(smile?-1:1)*h*(arc-.55)*(smile?.26:.18)
   const middle=f.softLids&&!smile?cap(guide*.85+rest*.15,t,b):rest
   const top=above[j],mix=cap(1-Math.abs(top[1]-skin[1])/65,0,.84)
   const lid=middle+(t-middle)*open+(type==='angry'?.52:type==='sad'?-.48:0)*side*h*arc
   const low=middle+(b-middle)*open
   const weight=(.08+.92*Math.sqrt(arc))*thick
   for(let k=0;k<H;k++){
    const y=v+k
    const lift=f.anime?cap((h*.48-(b-t)*.34),0,h*.4)*cap(1+pad/thick,0,1)*cover:0
    const alpha=cap(Math.min((pad+thick*1.18)/(thick*.82),(y-t+lift*.58+thick*1.81*cover)/(thick*.74),(b+lift+thick*1.03*cover-y)/(thick*.60)),0,1)
    if(!alpha)continue
    const fade=cap((b-y)/Math.max(1,b-t),0,1)
    let col=skin.map((value,q)=>value+((top[q]-value)*mix-(q?9:4))*fade)
    if(open&&y>=lid&&y<low)col=rgba(x,y)
    const edge=(lid-y)/weight
    if(f.tidePaint&&open){
     // One-pixel coverage at both margins of a closing eye.
     const pix=rgba(x,y),visible=cap(Math.min(y-lid,low-y)+.5,0,1)
     const lash=cap(Math.min(y-lid+weight*.48,lid-y+.4)+.5,0,1)
     const fold=.14*Math.exp(-(((y-lid+weight*.92)/Math.max(1,thick*.15))**2))*arc
     col=col.map((v,q)=>{
      const base=y>=lid&&y<low?skin[q]:v
      const under=(base+(pix[q]-base)*visible)*(1-fold)
      return under+(([58,28,38][q]*.74+ink[q]*.26)-under)*lash
     })
    }else if(!curved&&edge>=-.08&&edge<.58&&pad>=-1){
     const pigment=rgba(x,t-edge*weight)
     const baseInk=pigment[1]<ink[1]+52?pigment:ink
     col=baseInk.map((value,q)=>value*.55+ink[q]*.45)
    }else if(!curved&&y<lid&&y>=lid-weight&&pad>0)col=skin.map((v,k)=>k<3?v*.93:v)
    const n=4*(k*W+j)
    for(let q=0;q<3;q++)p.data[n+q]=col[q]
    const taper=cap((pad+thick*1.18)/(thick*.98),0,1)
    p.data[n+3]=Math.round(alpha*taper*data[n+3])
   }
  }
  c.putImageData(p,0,0)
  // Preserve an outer lash taper that follows each closing lid.
  if(curved){
   // Fit a tapered ink stroke to the resting arc, with separate outer lashes.
   const closed=f['shut'+i]??.72,smile=type==='smile'
   const pt=z=>{
    const x=x0+w*z,[t,b]=sample(x),arc=4*z*(1-z)
    const slope=f.lidSlope?.[i]!=null?f.lidSlope[i]+Math.tan(f['angle'+i]||0):o.slope
    const center=cy+h*(closed-.5)*.9
    const guide=center+(z-.5)*slope*w+(smile?-1:1)*h*(arc-.55)*(smile?.26:.18)
    return [x-u,guide*.85+(t+(b-t)*closed)*.15-v]
   }
   const palette=columns.filter(t=>t.pad>=0).map(t=>t.ink).sort((a,b)=>a[1]-b[1])
   const tone=palette[Math.floor(palette.length*.28)]||[66,28,32]
   c.fillStyle='rgb('+tone.slice(0,3).map((v,k)=>Math.round(Math.min(v,[105,60,76][k])*.8+[66,28,32][k]*.2)).join(',')+')'
   c.beginPath()
   for(let j=0;j<=50;j++){
    const z=j/50,[x,y]=pt(z),q=i?z:1-z
    c.lineTo(x,y-thick*(.18+.28*q)*Math.sin(z*Math.PI)**.56)
   }
   for(let j=50;j>=0;j--){
    const [x,y]=pt(j/50)
    c.lineTo(x,y+thick*.083*Math.sin(j*Math.PI/50))
   }
   c.fill()
   for(let j=0;j<3;j++){
    const z=.045+j*.061,[x,y]=pt(i?1-z:z),dir=i?1:-1
    c.beginPath();c.moveTo(x,y)
    c.quadraticCurveTo(x+dir*w*.083,y-thick*.16,x+dir*w*(.16-j*.032),y-thick*(.67-j*.1))
    c.quadraticCurveTo(x+dir*w*.058,y-thick*.24,x-dir*w*.046,y-thick*.25)
    c.fill()
   }
  }else if(open<.9){
   const direction=i?1:-1
   for(let n=0;n<3;n++){
    const x=(i?x1:x0)-direction*w*(.065+n*.055),[t,b]=sample(x)
    const middle=t+(b-t)*(type==='smile'?.28:f['shut'+i]??.72)
    const z=(x-x0)/w;const y=middle+(t-middle)*open+(type==='angry'?.52:type==='sad'?-.48:0)*((i?1-z:z)-.5)*h*4*z*(1-z)
    const ink=columns[cap(Math.round(x-u),0,W-1)].ink
    c.fillStyle='rgb('+ink.slice(0,3).join(',')+')'
    c.beginPath();c.moveTo(x-u,y-v)
    c.quadraticCurveTo(x-u+direction*w*.07,y-v-thick*.24,x-u+direction*w*(.125-n*.02),y-v-thick*(.94-n*.12))
    c.lineTo(x-u,y-v-thick*.26);c.fill()
   }
  }
  if(ai&&type==='closed'){c.globalCompositeOperation='source-atop';ai(c,u,v)}
  sprites.layers[key]=rect;add('sprites/'+key,c)
 }
}
