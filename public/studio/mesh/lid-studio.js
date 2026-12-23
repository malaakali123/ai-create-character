export const defaults={feather:8,lower:7,corner:9,outer:8,weight:100,curve:0,shade:75,highlight:100,offsetX:0,offsetY:0,expand:5,blend:90,texture:52,protect:85,iris:6,custom:false,color:'#f9d6cb',strokes:[]}
export const poses=['closed','eighth','quarter','three','half','five','wide','seven']
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const smooth=t=>(t=clamp(t),t*t*(3-2*t))
const mix=(a,b,t)=>a+(b-a)*t
const median=a=>a.sort((a,b)=>a[1]-b[1])[a.length>>1]
// Reconstruct the local skin field independently for each eye. All distances scale with eye width.
export function paintLids({i,f,original,surface,sprites,add,only,d,rect,x0,x1,cy,sample,ai}){
 const cfg={...defaults,...f['finish'+i]},[u,v,W,H]=rect,w=x1-x0,h=Math.max(1,f[i?'rh':'lh']*d)
 const raw=original.getImageData(u,v,W,H),src=raw.data,plate=surface(W,H),im=plate.createImageData(W,H)
 const pixel=(x,y)=>4*(clamp(Math.round(y-v),0,H-1)*W+clamp(Math.round(x-u),0,W-1))
 const rgb=(x,y)=>{const k=pixel(x,y);return [src[k],src[k+1],src[k+2]]}
 const thick=clamp((f['lash'+i]??.074)*d,w*.055,w*.21),cover=f.cover??1
 const ref=[],tips=[],cols=[],scale=w/100
 for(let n=0;n<=30;n++){
  const x=x0+w*n/30,[t,b]=sample(x)
  if(n>4&&n<26)for(const y of [b+w*.09,b+w*.14,b+w*.19,b+w*.26,t-thick-w*.065]){
   const a=rgb(x,y)
   if(src[pixel(x,y)+3]>220&&a[0]>=a[2]-10&&a[1]>35)ref.push(a)
  }
  for(let dy=-thick;dy<=1;dy+=1)tips.push(rgb(x,t+dy))
 }
 const base=ref.length?ref.sort((a,b)=>a[1]-b[1])[Math.floor(ref.length*.68)]:rgb((x0+x1)/2,cy+h*.86)
 const picked=cfg.color.slice(1).match(/../g).map(a=>parseInt(a,16))
 const ink=tips.sort((a,b)=>a[1]-b[1])[Math.floor(tips.length*.12)]
 const extra=scale*cfg.expand,soft=Math.max(.65,scale*cfg.feather)
 for(let j=0;j<W;j++){
  const x=u+j,z=clamp((x-x0)/w),[t,b]=sample(x0+z*w)
  const skin=(top)=>{
   const list=[]
   for(let n=-3;n<=3;n++)for(const off of [.065,.11,.16]){
    const xx=clamp(x+n*w*.025,x0+.045*w,x1-.045*w),[a,c]=sample(xx)
    const col=rgb(xx,top?a-thick-off*w:c+off*w)
    if(src[pixel(xx,top?a-thick-off*w:c+off*w)+3]>220&&Math.hypot(...col.map((m,q)=>m-base[q]))<54)list.push(col)
   }
   return list.length?median(list):base
  }
  cols.push({t,b,z,upper:skin(true),lower:skin(false)})
 }
 const reach=Math.max(3,Math.round(.22*w))
 for(let j=0;j<W;j++){
  const x=u+j,{t,b,z}=cols[j]
  const avg=key=>{
   const sum=[0,0,0];let weights=0
   for(let n=Math.max(0,j-reach);n<=Math.min(W-1,j+reach);n++){
    const weight=(1-((n-j)/reach)**2)**2
    for(let q=0;q<3;q++)sum[q]+=cols[n][key][q]*weight
    weights+=weight
   }
   return sum.map(a=>a/weights)
  }
  const upper=avg('upper'),lower=avg('lower')
  const pad=Math.min(x-x0,x1-x),corner=1-smooth(pad/(.21*w))
  const outer=i?z>.5:z<.5
  const softness=corner*(outer?cfg.outer:cfg.corner)*scale
  const radius=extra+corner*thick*(.55*cover)+.75
  const reachX=Math.ceil(w*.085),near=cols.slice(Math.max(0,j-reachX),j+reachX+1)
  const topEdge=mix(t,Math.min(...near.map(n=>n.t)),.78)-thick*cover
  const lowEdge=mix(b,Math.max(...near.map(n=>n.b)),.65)+.042*w

  // An outer lash may continue past the face into a side lock. Sample
  // above and below the whole extension, away from the lash itself.
  const wing=outer&&pad<0&&pad>-.37*w&&cfg.protect>0
  const anchor=level=>median([-2,-1,0,1,2].map(n=>rgb(x+n*Math.max(1,w*.012),level)))
  const up=wing?anchor(t-.34*w):base,down=wing?anchor(b+.28*w):base
  const continuity=wing?smooth((pad/w+.37)/.12)*smooth(-pad/(.07*w))*
    smooth((base[1]-Math.min(up[1],down[1])-10)/55)*cfg.protect*.01:0
  for(let k=0;k<H;k++){
   const y=v+k,idx=4*(k*W+j)
   const vertical=Math.max(topEdge-y,y-lowEdge)
   const fade=mix(soft,Math.max(.65,cfg.lower*scale),smooth((y-t)/Math.max(1,b-t)))+softness
   // Rounded corners, with extra coverage only for dark outer lash extensions.
   const dist=Math.min(0,Math.max(-pad,vertical))+Math.hypot(Math.max(0,-pad),Math.max(0,vertical))
   const lash=outer?corner*smooth((base[1]-src[idx+1]-22)/55)*smooth((y-topEdge+w*.18)/(.15*w))*smooth((lowEdge+w*.16-y)/(.14*w)):0
   const mask=smooth((radius+fade+lash*w*.061-dist)/fade)
   if((!mask&&!continuity)||!src[idx+3])continue
   const p=clamp((y-t+thick)/Math.max(1,b-t+thick+w*.06))
   // Sample a two-dimensional patch. A single repeated row creates vertical bands.
   const row=cy+.49*h+.13*w+(y-cy)*.65
   const value=src[pixel(x,row)+1]
   const grain=Math.abs(value-base[1])<32?clamp(value-(src[pixel(x-1,row-1)+1]+src[pixel(x+1,row+1)+1])*.5,-4,4):0
   const dark=clamp((base[1]-src[idx+1])/58)
   const strand=smooth((-pad+.025*w)/(.06*w))
   // Protect continuing strands, never a dark iris that terminates inside the lid.
   const below=smooth((base[1]-src[pixel(x,y+w*.22)+1])/46)
   const hair=cfg.protect*.01*dark*Math.max(
    smooth((topEdge-y+thick*.18)/(.10*w))*smooth((base[1]-src[pixel(x,y-w*.12)+1])/46),
    strand*smooth((y-b)/(.08*w))*below,
    smooth((-pad-.01*w)/(.06*w))*smooth((base[1]-src[pixel(x+(z>.5?1:-1)*w*.14,y)+1])/60)*
    (1-.88*lash*(1-smooth((base[1]-src[pixel(x,y-.21*w)+1])/55)))
   )
   const inside=pad>=0&&y>=topEdge&&y<=lowEdge
   const alpha=mask*(inside?1:1-hair)
   // A horizontal lash tip can sit on a lock of hair. Use its own vertical
   // neighbours when both agree, instead of extending skin across the lock.
   const fraction=smooth((y-t+.34*w)/(.62*w))
   const level=mix(up[1],down[1],fraction)
   const repair=continuity*smooth((level-src[idx+1]-6)/30)*
    smooth((y-t+.33*w)/(.1*w))*smooth((b-y+.27*w)/(.11*w))
   for(let q=0;q<3;q++){
    const natural=mix(upper[q],lower[q],smooth(clamp((y-cy)/Math.max(h*1.6,w*.35)+.54)))
    const shade=mix(base[q],natural,cfg.blend*.01)+grain*cfg.texture*.009
    im.data[idx+q]=(cfg.custom?picked[q]+(shade-base[q])*.48:shade)-(q===0?2:7)*Math.sin(p*Math.PI)*cfg.shade*.01
   }
   if(repair>0){
    for(let q=0;q<3;q++)im.data[idx+q]=mix(im.data[idx+q],mix(up[q],down[q],fraction),repair/Math.max(.001,repair+alpha*(1-repair)))
   }
   im.data[idx+3]=(alpha+(1-alpha)*repair)*src[idx+3]
  }
 }
 plate.putImageData(im,0,0)
 const restore=surface(W,H)
 for(const stroke of cfg.strokes){
  const x=x0+stroke.x*w-u,y=cy+stroke.y*w-v,r=stroke.r*w
  for(const ctx of [plate,restore]){
   if(ctx===plate&&stroke.restore)continue
   ctx.save();ctx.globalAlpha=clamp(stroke.opacity??1)
   const erase=stroke.restore===(ctx===plate)
   ctx.globalCompositeOperation=erase?'destination-out':'source-over'
   const gr=ctx.createRadialGradient(x,y,0,x,y,r)
   const tone=cfg.custom?picked:base
   gr.addColorStop(0,'rgb('+tone+')');gr.addColorStop(clamp(stroke.hardness??.45,0,.99),'rgb('+tone+')');gr.addColorStop(1,'rgba('+tone+',0)')
   ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore()
  }
 }
 let aperture
 if(cfg.highlight<100){
  aperture=surface(W,H)
  const pixels=original.getImageData(u,v,W,H),a=pixels.data
  for(let k=0;k<a.length;k+=4){
   const amount=smooth((Math.min(a[k],a[k+1],a[k+2])-204)/45)*(1-cfg.highlight*.01)
   for(let q=0;q<3;q++)a[k+q]*=1-.35*amount
  }
  aperture.putImageData(pixels,0,0)
 }
 const rest=f['shut'+i]??.73
 // Track the strongest dark ridge of the imported lid inside a narrow band.
 // Reject weak columns so hair and flat skin cannot displace the local curve.
 let imported,tracks
 if(ai){
  imported=surface(W,H);ai(imported,u-cfg.offsetX*scale,v-cfg.offsetY*scale)
  const a=imported.getImageData(0,0,W,H).data
  const left=sample(x0)[0],right=sample(x1)[0]
  tracks=cols.map(({z,t,b},j)=>{
   if(z<=0||z>=1)return
   const expected=mix(left,right,z)+h*4*z*(1-z)*(rest-.50+cfg.curve*.01)-v
   let sum=0,center=0
   for(let k=Math.max(0,Math.floor(expected-.32*h));k<=Math.min(H-1,expected+.32*h);k++){
    const id=4*(k*W+j)
    const ink=smooth((base[1]-a[id+1]-26)/78)*a[id+3]/255
    const score=ink*(1-((k-expected)/(.34*h))**2)
    sum+=score;center+=score*k
   }
   if(sum<.6)return
   return {row:center/sum,confidence:smooth(sum/Math.max(1,.045*w))}
  })
 }

 for(const [name,open] of [...poses.map((p,j)=>[p,j/8]),['smile',0],['angry',.68],['sad',.63]]){
  if(only&&only!==name)continue
  const c=surface(W,H),key='eyes_'+name+'_'+i
  c.drawImage(plate.canvas,0,0)
  const point=(z,low=false)=>{
   const x=x0+w*z,[a,b]=sample(x),arc=4*z*(1-z)
   const end=mix(sample(x0)[0],sample(x1)[0],z)
   const goal=end+h*arc*(name==='smile'?-.24:rest-.50+cfg.curve*.01)
   const mood=(name==='angry'?1:name==='sad'?-1:0)*(i?1:-1)*(z-.5)*arc*h*.75
   return [x-u,mix(goal,low?b:a+mood,open)-v]
  }
  if(imported&&name==='closed'){
   c.save();c.globalCompositeOperation='source-atop';c.drawImage(imported.canvas,0,0);c.restore()
  }else{
   if(open){
    c.save();c.beginPath()
    for(let j=0;j<=64;j++)c.lineTo(...point(j/64))
    for(let j=64;j>=0;j--)c.lineTo(...point(j/64,true))
    c.clip()
    if(aperture)c.drawImage(aperture.canvas,0,0)
    else c.drawImage(original.canvas,-u,-v)
    c.restore()
   }
   function ribbon(offset,size,color){
    c.fillStyle=color;c.beginPath()
    for(let j=0;j<=64;j++){
     const z=j/64,[x,y]=point(z),taper=Math.sin(Math.PI*z)**.62
     c.lineTo(x,y+(offset-size*(.72+.65*(i?z:1-z)))*taper)
    }
    for(let j=64;j>=0;j--){const [x,y]=point(j/64);c.lineTo(x,y+offset*Math.sin(Math.PI*j/64)**.62)}
    c.closePath();c.fill()
   }
   const weight=thick*(.38+.42*open)*cfg.weight*.01
   ribbon(-weight*.6,thick*.6,'rgba(147,60,63,.095)')
   ribbon(-weight-thick*.52,Math.max(.55,w*.009),'rgba(136,57,52,.27)')
   ribbon(.7,weight+.6,'rgb('+ink+')')
   c.fillStyle='rgb('+ink+')'
   for(let j=0;j<3;j++){
    const z=.067+j*.064,[x,y]=point(i?1-z:z),sign=i?1:-1,dx=sign*w*(.126-j*.024)
    c.beginPath();c.moveTo(x-sign*w*.035,y)
    c.quadraticCurveTo(x+dx*.55,y-weight*.17,x+dx,y-weight*(1.95-j*.23))
    c.quadraticCurveTo(x+dx*.32,y-weight*.47,x-sign*w*.04,y-weight*.78);c.fill()
   }
  }
  if(imported&&open>0&&open<=.5&&poses.includes(name)){
   const layer=surface(W,H)
   for(let j=0;j<W;j++){
    const line=tracks[j]
    if(!line)continue
    const z=cols[j].z,edge=smooth(Math.min(z,1-z)*10)
    const target=point(z)[1]-.15*thick
    const local=tracks.slice(Math.max(0,j-2),j+3).filter(Boolean)
    const center=local.reduce((s,r)=>s+r.row,0)/local.length
    layer.globalAlpha=edge*line.confidence*(1-smooth(open/.625))
    layer.drawImage(imported.canvas,j,center-.145*w,1,.16*w,j,target-.145*w,1,.16*w)
   }
   c.save();c.globalCompositeOperation='source-atop';c.drawImage(layer.canvas,0,0);c.restore()
  }
  if(cfg.strokes.length){c.globalCompositeOperation='destination-out';c.drawImage(restore.canvas,0,0);c.globalCompositeOperation='source-over'}
  sprites.layers[key]=rect;add('sprites/'+key,c)
 }
}
