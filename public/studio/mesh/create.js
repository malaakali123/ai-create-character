import {defaults,poses} from './lid-studio.js'
import {scanIris,irisFactor,gazePanel,gazeLimits,gazeParameters,gazeResponse,gazeAxis} from './engine.js'
import {sunlit,matchesSunlit} from './sunlit.js'
import {editMask} from './matte.js'
import {locate,transfer,align,printOf,similarDraft} from './auto-fit.js'
import {fitIndex} from './vault.js'
import {tuning} from './performance.js'
let redo=[],marks=null,rows=[],savedFrame,blinkAt=0,blinkStart=-500
import {irisGeometry,outline,warnings,trace,eyelids,lidConflicts,moveLidPoint,repairEyeFit} from './contours.js?v=silk1'
let part=-1,handle=null,held=null,workflow=0,history=[],candidate
import {forge,surface,inspect,png} from './forge.js?v=silk1'
import {createMeshAvatar,openAvatar,loadMeshAvatar} from './engine.js'
import {vault} from './vault.js'
const $=id=>document.getElementById(id),actor=$('actor'),svg=$('pins'),status=s=>$('status').textContent=s
let originalFile,src,obj,id,initial,player,pkg,blob,transform,focus=false,zoom=false,drag=-1,version=0,timer,busy=false,loading=false,mode='Idle',start=0
import {checkedExport} from './creator-checks.js?v=sunlit5'
import {backgroundPicker} from './backdrop.js'
let bgBusy=false,bgSrc='room.webp'
const showBackground=()=>{
 $('stage').style.background=$('roomFile').checked&&obj?'url("'+bgSrc+'") center / cover':''
 $('backdrop').inert=$('roomFile').disabled||!obj||loading
 $('bgNote').hidden=!$('roomFile').disabled
}
const restoreBg=backgroundPicker($('backdrop'),(blob,url)=>{
 if(!obj||loading)return
 obj.background=blob;bgSrc=url;$('roomFile').checked=true;queueDraft()
 showBackground();audit()
},pending=>{
 bgBusy=pending
 $('save').inert=$('finish').inert=pending
 audit()
})
$('backdrop').inert=true
let check=0,packId=0,readyPack
function finishCheck(){
 check=0;$('review').textContent='Test motion'
 if(player){player.setExpression('neutral');mode='Idle'}
}
$('review').onclick=()=>{
 if(check){finishCheck();phase('Ready');return}
 release();check=performance.now();mode='Idle';player.setExpression('neutral');$('review').textContent='Stop test'
}
async function audit(){
 const pass=++packId
 readyPack=null;$('compact').disabled=$('rehearse').disabled=true
 if(bgBusy||!blob||!obj||!valid||$('save').disabled)return
 $('report').textContent='Checking textures and package…'
 try{
  const result=await checkedExport(blob,{...obj,sourceWidth:src.canvas.width,sourceHeight:src.canvas.height},$('roomFile').checked)
  if(pass!==packId)return
  readyPack=result.archive;$('compact').disabled=$('rehearse').disabled=false;$('report').textContent=result.report
 }catch(e){if(pass===packId)$('report').textContent=e.message}
}
$('roomFile').onchange=()=>{showBackground();audit();queueDraft()}
$('compact').onclick=()=>{
 if(!readyPack)return
 if(obj.info.includes('Manual')&&!confirm('The face could not be verified. Use 3-point fit to mark the eyes and lips, or continue if you have checked the pins manually. Download this fit?'))return
 const a=document.createElement('a');a.href=URL.createObjectURL(readyPack)
 a.download=(obj.name||'Portrait').replace(/[^a-zA-Z0-9_-]+/g,'-')+'-Chatbot.zip'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function lock(v){
 if(check)finishCheck()
 $('rescan').disabled=v; $('review').disabled=$('compare').disabled=v
 if(v){packId++;readyPack=null;$('compact').disabled=$('rehearse').disabled=true;$('report').textContent='Waiting for the final fit…'}
 else queueMicrotask(audit)
 $('backup').disabled=$('save').disabled=$('finish').disabled=v}
// Edit the moving iris and the fixed opening independently, in original pixels.
let editingIris=false,editOpening=false,irisDrag=null,irisUpdate=0,lastIrisFrame=""
const clampFit=(v,a,b)=>Math.max(a,Math.min(b,v))
const irisSteps=()=>Array(12).fill(1)
const fitKeys=i=>['irisX'+i,'irisY'+i,'irisR'+i]
function irisForm(i){
 const {points,fit}=obj,o=outline(points,fit,i)
 return {o,w:o.x1-o.x0,edge:fit['irisEdge'+i]||irisSteps(),geometry:irisGeometry(points,fit,i)}
}
function estimatedIris(i){
 const {o,w}=irisForm(i)
 const coords=Array.from({length:24},(_,j)=>o.at(o.x0+j*w/23))
 const estimate=scanIris(src.canvas,{x0:o.x0,x1:o.x1,top:coords.map(row=>row[0]),bot:coords.map(row=>row[1])})
 if(!estimate)return null
 const [x,y,r]=estimate
 return [clampFit((x-o.x0)/w-.5,-.38,.38),clampFit((y-obj.points[i][1])/o.h,-.3,.3),clampFit(r/w,.12,.72)]
}
function refitIrises(indices){
 if(!editingIris||loading||marks)return
 if(!valid)return irisNote($('eyeNotice').hidden?'Fix the highlighted anchor or lid warning first.':'Repair the eyelids in Live preview first.',true)
 const results=indices.map(i=>[i,estimatedIris(i)])
 if(results.every(([,v])=>!v))return irisNote('No clear iris. Check Lid opening or drag the center by hand.',true)
 remember()
 for(const [i,values] of results){
  if(!values)continue
  fitKeys(i).forEach((key,k)=>obj.fit[key]=values[k])
  obj.fit['irisEdge'+i]=irisSteps()
  obj.fit['irisManual'+i]=true
 }
 editOpening=false;updateIrisTools();syncFitSliders();schedule()
 if(results.some(([,v])=>!v))irisNote('One iris was unclear. Its previous fit was kept.',true)
}
function irisNote(text,warn=false){
 const el=$('irisHelp')
 el.textContent=text;el.classList.toggle('warn',warn)
}
function updateIrisTools(){
 $('irisTools').hidden=$('irisTest').hidden=!editingIris
 $('parts').hidden=editingIris
 document.querySelector('main').classList.toggle('irisOpen',editingIris)
 $('irisEdit').setAttribute('aria-pressed',editingIris)
 $('irisEdit').textContent=editingIris?'Done':'Edit irises'
 if(!editingIris)return
 const {o,geometry:[cx,cy]}=irisForm(part)
 for(const [id,on] of Object.entries({pickLeft:part===0,pickRight:part===1,edgeMode:!editOpening,lidMode:editOpening}))$(id).setAttribute('aria-pressed',on)
 $('irisSizing').hidden=$('roundIris').hidden=editOpening
 $('irisSize').value=obj.fit['irisR'+part]
 const [t,b]=o.at(cx)
 if(editOpening)irisNote('Drag the gold points under the iris to include the full eye. Mint points follow the upper lashes.')
 else if(cy<t||cy>b||Math.abs(obj.fit['irisX'+part])>.32||Math.abs(obj.fit['irisY'+part])>.26)irisNote('Center looks off. Try Detect both, then align the mint dot with the pupil.',true)
 else irisNote('Drag the mint center onto the pupil. Pull purple dots to trace the colored edge. Only the shaded area moves.')
}
function syncFitSliders(){
 for(const input of $('tune').querySelectorAll('[data-fit]')){
  const v=obj.fit[input.dataset.fit]
  input.value=v;input.previousSibling.value=Number(v).toFixed(2)
 }
 if(editingIris)$('irisSize').value=obj.fit['irisR'+part]
}
function irisOverlay(shape,i,x,y,s){
 const {o,geometry:[u,v,r],edge,w}=irisForm(i)
 const cx=x+u*s,cy=y+v*s
 const pos=k=>{
  const a=k*Math.PI/6,rad=r*s*irisFactor(edge,a)
  return [cx+Math.cos(a)*rad,cy+Math.sin(a)*rad]
 }
 const ring=Array.from({length:120},(_,k)=>pos(k/10)).join(' ')
 const cut=shape('clipPath',{id:'irisWindow'})
 const lids=[[],[]]
 for(let k=0;k<=72;k++){
  const t=o.x0+w*k/72
  o.at(t).forEach((a,j)=>lids[j].push([x+t*s,y+a*s]))
 }
 cut.append(shape('polygon',{points:lids[0].concat(lids[1].reverse()).join(' ')}))
 const outlineStyle={points:ring,'pointer-events':'none','stroke-linejoin':'round'}
 shape('polygon',{...outlineStyle,fill:'none',stroke:'#261b37','stroke-width':3,opacity:.68})
 shape('polygon',{...outlineStyle,fill:'none',stroke:'#e9cbff','stroke-width':1.5,'stroke-dasharray':'4 4'})
 shape('polygon',{...outlineStyle,fill:'#ad79ff','fill-opacity':.16,stroke:'#d4a4ff','stroke-width':2.5,'clip-path':'url(#irisWindow)'})
 const point=(a,b,k)=>{
  const center=k<0,attrs={cx:a,cy:b,'data-iris':center?'center':'edge','data-k':k}
  shape('circle',{...attrs,r:center?13:10,fill:'transparent'})
  const label=center?'Move pupil center':'Adjust iris edge '+(k+1)
  const c=shape('circle',{...attrs,r:center?7:5.4,fill:center?'#67ffe0':'#e6c7ff',stroke:'#321945','stroke-width':2,'aria-label':label})
  const title=document.createElementNS(svg.namespaceURI,'title');title.textContent=label;c.append(title)
 }
 for(let k=0;k<12;k++)point(...pos(k),k)
 point(cx,cy,-1)
}
// The normal build runs on release. During an iris drag only the GPU atlas
// for this eye changes, at most once per display frame.
function irisPreview(i){
 syncFitSliders();updateIrisTools();draw()
 if(!valid||!player||!pkg||busy||pending||rendering||!fitting.hidden){schedule();return}
 lock(true);version++;requested=false;clearTimeout(timer)
 phase('Live iris')
 if(irisUpdate)return
 irisUpdate=requestAnimationFrame(()=>{
  irisUpdate=0
  if(!editingIris||loading||!player||!valid||part!==i)return
  const scale=pkg.rig.image.width/src.canvas.width
  lastIrisFrame=''
  if(!player.setIrisFit(i,irisGeometry(obj.points,obj.fit,i,scale),obj.fit['irisEdge'+i]))requestPreview()
 })
}
function irisPointerDown(e){
 if(!editingIris||editOpening||!e.target.dataset.iris)return false
 if(irisDrag)return true
 const {geometry,w,o,edge}=irisForm(part)
 if(!(w>1&&o.h>0&&geometry[2]>0))return true
 remember()
 irisDrag={id:e.pointerId,k:Number(e.target.dataset.k),a:e.clientX,b:e.clientY,w,h:o.h,base:fitKeys(part).map(key=>obj.fit[key]),r:geometry[2],edge:edge.slice()}
 svg.setPointerCapture(e.pointerId);e.preventDefault()
 return true
}
function irisPointerMove(e){
 const d=irisDrag
 if(!d||d.id!==e.pointerId)return
 const dx=(e.clientX-d.a)/transform.s,dy=(e.clientY-d.b)/transform.s,f=obj.fit
 if(d.k<0){
  f['irisX'+part]=clampFit(d.base[0]+dx/d.w,-.38,.38)
  f['irisY'+part]=clampFit(d.base[1]+dy/d.h,-.3,.3)
 }else{
  const a=d.k*Math.PI/6,edge=d.edge.slice()
  edge[d.k]=clampFit(edge[d.k]+(dx*Math.cos(a)+dy*Math.sin(a))/d.r,.42,1.65)
  f['irisEdge'+part]=edge
 }
 f['irisEdge'+part]??=irisSteps()
 f['irisManual'+part]=true
 irisPreview(part)
}
function finishIrisDrag(){
 if(!irisDrag)return
 irisDrag=null;draw()
 if($('save').disabled)queueFinal()
}
function testLook(direction){
 const pose={Left:[-1,0],Right:[1,0],Up:[0,1],Down:[0,-1],Center:[0,0]}
 eyePanel.clear()
 eyePanel.test=pose[direction]||null
 for(const b of $('irisTest').querySelectorAll('button'))b.setAttribute('aria-pressed',b.textContent===direction)
 updateIrisTools()
 if(direction==='Mouse'){
  gaze=up=0;gazeTime=-Infinity
  if(!tracking.follow){eyePanel.box.open=true;irisNote('Mouse follow is off. Enable Mouse follow under Eye tracking.',true)}
 }
}
function startIris(i){
 if(!obj||loading||marks||obj.points.length<3)return
 if(obj.info.includes('Manual placement needed'))return status('Use 3-point fit or confirm your anchors before fitting irises.')
 const entering=!editingIris
 part=i;editingIris=true;editOpening=false
 if(entering){
  if(check)finishCheck()
  release();mode='Idle';player?.setExpression('neutral')
  held=1;$('auto').classList.remove('active');testLook('Center')
 }
 selectPart(i,true)
}
function leaveIris(){
 if(!editingIris)return
 lastIrisFrame='';finishIrisDrag();editingIris=false;editOpening=false
 eyePanel.clear();release();updateIrisTools()
}
$('irisEdit').onclick=()=>editingIris?selectPart(-1):startIris(part===1?1:0)
$('pickLeft').onclick=()=>startIris(0)
$('pickRight').onclick=()=>startIris(1)
$('detectOne').onclick=()=>refitIrises([part])
$('detectBoth').onclick=()=>refitIrises([0,1])
$('roundIris').onclick=()=>{remember();obj.fit['irisEdge'+part]=irisSteps();obj.fit['irisManual'+part]=true;irisPreview(part);queueFinal()}
for(const id of ['lidMode','edgeMode'])$(id).onclick=()=>{editOpening=id==='lidMode';updateIrisTools();draw()}
for(const b of $('irisTest').querySelectorAll('button'))b.onclick=()=>testLook(b.textContent)
$('irisSize').onpointerdown=e=>{remember();activeSlider=e.pointerId}
$('irisSize').onkeydown=e=>{if(!e.repeat)remember()}
$('irisSize').oninput=e=>{obj.fit['irisR'+part]=+e.target.value;obj.fit['irisEdge'+part]??=irisSteps();obj.fit['irisManual'+part]=true;irisPreview(part);queueFinal()}

function draw(){
 if(!obj)return
 const {width:w,height:h}=src.canvas,W=svg.clientWidth,H=svg.clientHeight,[l,r,m]=obj.points,d=Math.max(14,r[0]-l[0])
 let s=focus?Math.min(W/(2.5*d),H/(2*d)):Math.min(W/w,H/h),x=W/2-s*(focus?(l[0]+r[0])/2:w/2),y=H/2-s*(focus?(l[1]+m[1])/2:h/2)
 if(part>=0&&focus&&!loading){
  const o=outline(obj.points,obj.fit,part)
  s=Math.min(W/(o.w*1.8),H/Math.max(o.h*2.6,o.w*1.35))
  x=W/2-s*obj.points[part][0];y=H/2-s*obj.points[part][1]
 }
 if((drag>=0||handle||irisDrag)&&transform)({s,x,y}=transform)
 transform={s,x,y}
 const c=$('source');c.width=W*2;c.height=H*2;const g=c.getContext('2d');g.scale(2,2);g.drawImage(src.canvas,x,y,w*s,h*s)
 svg.replaceChildren()
 if(marks){
  for(const [u,v] of marks){
   const point=document.createElementNS(svg.namespaceURI,'circle')
   for(const [key,val] of Object.entries({cx:x+u*s,cy:y+v*s,r:6,fill:'#8bffe5',stroke:'#191025'}))point.setAttribute(key,val)
   svg.append(point)
  }
  return
 }
 for(const [i,[u,v]] of obj.points.entries()){
  const cx=x+u*s,cy=y+v*s,color=i<2?'#6fffe2':i===2?'#ff89b9':'#ffca70',f=obj.fit
  function shape(tag,attrs){const n=document.createElementNS(svg.namespaceURI,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);svg.append(n);return n}
  if(!loading&&i<3&&(part===-1||part===i)){
   const o=outline(obj.points,f,i)
   for(let j=0;j<2;j++){
    const line=Array.from({length:61},(_,k)=>{const X=o.x0+(o.x1-o.x0)*k/60;return [x+s*X,y+s*o.at(X)[j]]})
    shape('polyline',{points:line.join(' '),stroke:j?'#ffbf82':color,fill:'none','stroke-width':1.5})
   }
   if(editingIris&&!editOpening&&part===i){irisOverlay(shape,i,x,y,s);continue}
   if(part===i&&i<2&&$('irisGuide').checked){
    shape('circle',{cx:cx+o.w*s*f['irisX'+i],cy:cy+o.h*s*f['irisY'+i],r:o.w*s*f['irisR'+i],fill:'none',stroke:'#d7b4ff','stroke-dasharray':'4 3'})
   }
   const conflicts=lidConflicts(o)
   if(part===i)for(const p of o.nodes){
    const style={cx:x+s*p.x,cy:y+s*p.y,'data-node':p.id}
    shape('circle',{...style,r:10,fill:'transparent'})
    if(conflicts.has(p.id))shape('circle',{...style,r:7,fill:'#e54051',stroke:'#fff','stroke-width':1.5})
    else shape('circle',{...style,r:4.5,fill:p.id>8?'#ffbf82':color,stroke:'#291329'})
   }
  }
  if(part!==-1)continue
  shape('circle',{cx,cy,r:12,fill:'transparent',stroke:'none','data-i':i})
  shape('circle',{cx,cy,r:5,fill:color,stroke:'#201424','data-i':i})
 }
}
let irisOrigin=[0,0],cameraScale=1,lastCrop=0
function camera(){
 if(!player)return
 lastIrisFrame=''
 if(!fitting.hidden&&valid)requestPreview()
 const W=actor.clientWidth,H=actor.clientHeight,{width:w,height:h}=pkg.rig.image,[x,y]=pkg.rig.view.gazeCenter
 if(editingIris&&zoom){
  const d=Math.max(14,pkg.rig.eyes[1].x1-pkg.rig.eyes[0].x0),scale=Math.min(W/(d*1.32),H/(d*.82))
  cameraScale=scale;irisOrigin=[W/2,H/2]
  player.setViewport({scale,x:x-W/2/scale,y:y-H/2/scale})
  return
 }
 const scale=zoom?Math.min(W/(pkg.rig.head.rx*2.2),H/(pkg.rig.head.ry*2.4)):Math.min(W/w,H/h)*.98
 cameraScale=scale;irisOrigin=[W/2+(zoom?0:(x-w/2)*scale),H/2+(zoom?0:(y-h/2)*scale)]
 player.setViewport({scale,x:(zoom?x:w/2)-W/2/scale,y:(zoom?y:h/2)-H/2/scale})
}
new ResizeObserver(()=>{draw();camera()}).observe($('art'))
$('focus').onclick=()=>{focus=!focus;$('focus').textContent=focus?'Fit':'Face zoom';draw()}
$('closeup').onclick=()=>{zoom=!zoom;$('closeup').textContent=zoom?'Fit':'Face zoom';camera()}
svg.onpointerdown=e=>{if(loading||!obj)return
 if(marks){place(e);return}
 if(irisPointerDown(e))return
 if(e.target.dataset.node!=null){
  if(!$('eyeNotice').hidden)return status('Use the repair button in Live preview first.')
  remember();const o=outline(obj.points,obj.fit,part),key=+e.target.dataset.node
  handle={key,iris:part<2&&(key===0||key===8)?irisGeometry(obj.points,obj.fit,part):null,w:o.w,h:o.h,start:[e.clientX,e.clientY],base:obj.fit['path'+part]?.[key]||[0,0]}
  svg.setPointerCapture(e.pointerId);return
 }
 if(e.target.dataset.i==null)return;remember();drag=+e.target.dataset.i;svg.setPointerCapture(e.pointerId)}
svg.onpointermove=e=>{
 if(irisDrag)return irisPointerMove(e)
 if(handle){
  const {key,w,h,start,base}=handle
  const path=obj.fit['path'+part]??={}
  const goal=[base[0]+(e.clientX-start[0])/(transform.s*w),base[1]+(e.clientY-start[1])/(transform.s*h)]
  if(part<2){
   const {value,limited}=moveLidPoint(obj.points,obj.fit,part,key,goal,src.canvas.width,src.canvas.height)
   if(!value)return
   path[key]=value
   if(handle.iris){
    // Lid corners define the relative iris coordinates. Keep the painted
    // pupil and radius fixed in portrait pixels when editing the opening.
    const [cx,,r]=handle.iris,o=outline(obj.points,obj.fit,part),span=o.x1-o.x0
    obj.fit['irisX'+part]=clampFit((cx-o.x0)/span-.5,-.38,.38)
    obj.fit['irisR'+part]=clampFit(r/span,.12,.72)
    syncFitSliders()
   }
   if(editingIris){
    if(limited)irisNote('Limit reached. Move the neighbouring lid point first.',true)
    else updateIrisTools()
   }
  }else path[key]=goal
  schedule();return
 }
 if(drag<0)return
 const b=svg.getBoundingClientRect(),{x,y,s}=transform
 obj.points[drag]=[Math.max(0,Math.min(src.canvas.width,(e.clientX-b.left-x)/s)),Math.max(0,Math.min(src.canvas.height,(e.clientY-b.top-y)/s))]
 
 schedule()
}
svg.onpointerup=svg.onpointercancel=svg.onlostpointercapture=e=>{
 if(irisDrag){if(e.pointerId===irisDrag.id)finishIrisDrag();return}
 if(handle||drag>=0){if(handle&&editingIris)updateIrisTools();handle=null;drag=-1;draw();if($('save').disabled)queueFinal()}
}
let pending=false,rendering=false,valid=false,activeSlider=false,requested=false,inspectKey='',inspectUntil=0
function phase(label,error=false){
 const badge=$('phase')
 if(badge.textContent!==label)badge.textContent=label
 badge.toggleAttribute('data-error',error)
}
function endSlider(e){
 if(activeSlider===false||e.type!=='blur'&&e.pointerId!==activeSlider)return
 activeSlider=false;inspectUntil=performance.now()+900;if($('save').disabled)queueFinal()
}
for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,endSlider,event!=='blur')
function queueFinal(){
 clearTimeout(timer)
 if(!valid||loading||activeSlider!==false||drag>=0||handle||irisDrag)return
 timer=setTimeout(()=>{requested=true;build()},360)
}
// While checking a fixed blink pose only the two lid sprites need repainting.
// Use source-resolution artwork and the same sampling code as the final rig.
const fitting=$('fitView')
function lidPreview(){
 const open=held??0
 if(editingIris||!player||(obj.fit.petal&&!src.petalClosed)||obj.cut||obj.art?.eyes||Math.round(open*8)===8||!['Idle','Blink'].includes(mode))return false
 if(!(inspectKey==='finish'&&$('finishBox').open||drag===0||drag===1||handle&&part>=0&&part<2||/^(lw|rw|lh|rh|angle|lash|shut|cover)/.test(inspectKey)&&(activeSlider!==false||performance.now()<inspectUntil)))return false
 const {points,fit:f}=obj,[[lx,ly],[rx,ry]]=points,d=rx-lx
 const {width:w,height:h}=src.canvas,W=actor.clientWidth,H=actor.clientHeight
 const scale=zoom?Math.min(W/(d*1.55*2.2),H/(d*1.7*2.4)):Math.min(W/w,H/h)*.98
 const ratio=Math.min(window.devicePixelRatio||1,2)
 if(fitting.width!==Math.round(W*ratio)||fitting.height!==Math.round(H*ratio)){
  fitting.width=Math.round(W*ratio);fitting.height=Math.round(H*ratio)
 }
 const ctx=fitting.getContext('2d')
 ctx.resetTransform();ctx.clearRect(0,0,fitting.width,fitting.height)
 ctx.scale(ratio,ratio);ctx.translate(W/2,H/2);ctx.scale(scale,scale)
 ctx.translate(zoom?-(lx+rx)/2:-w/2,zoom?-(ly+ry)/2:-h/2)
 ctx.drawImage(src.canvas,0,0)
 const crop=(x,y,r)=>{
  const u=Math.max(0,Math.floor(x-r)),v=Math.max(0,Math.floor(y-r))
  return [u,v,Math.min(w,Math.ceil(x+r))-u,Math.min(h,Math.ceil(y+r))-v]
 }
 const sprites={layers:{}}
 const add=(path,c)=>{const [x,y]=sprites.layers[path.slice(8)];ctx.drawImage(c.canvas,x,y)}
 for(let i=0;i<2;i++)eyelids({i,points,f,scale:1,original:src,surface,rig:{eyes:[]},meta:{eyes:[]},sprites,add,crop,d,only:poses[Math.round(open*8)]})
 fitting.hidden=false;actor.style.visibility='hidden'
 actor.dataset.revision=version;phase('Live fit')
 return true
}
function clearFit(){fitting.hidden=true;actor.style.visibility=''}
function requestPreview(){
 if(pending||rendering||!valid||loading)return
 pending=true
 requestAnimationFrame(async()=>{
  pending=false
  if(!valid||loading||!obj)return
  const n=version,owner=obj
  rendering=true
  try{
   if(lidPreview())return
   const d=obj.points[1][0]-obj.points[0][0]
   const scale=Math.min(1,Math.max(48/d,510/Math.max(src.canvas.width,src.canvas.height)))
   const pack=await forge(src,{...obj,points:structuredClone(obj.points),fit:structuredClone(obj.fit)},scale,true)
   if(n!==version||!valid||loading||obj!==owner)return
   const next=await createMeshAvatar(actor,{...pack,manual:true,preserveMouthForm:true})
   if(n!==version||!valid||loading||owner!==obj){next.destroy();return}
   install(next,pack)
   actor.dataset.revision=n
   phase('Live fit')
  }catch(e){if(n===version){status(e.message);phase('Check fit',true)}}
  finally{rendering=false;if(n!==version)requestPreview();else if(requested)build()}
 })
}
function install(next,pack){
 clearFit()
 player?.destroy();pkg?.release()
 player=next;pkg=pack;lastIrisFrame=''
 player.setAutoMotion(false);player.setAutoIdle(false);camera()
 player.setExpression(({Smile:'smile',Shy:'shy'})[mode]||'neutral')
 pose(performance.now());player.advance(0)
 $('empty').hidden=true
}
// An untouched fallback grid is not evidence of a face. Keep the source
// stationary until a fitted preset, three taps or an explicit review.
$('usePins').onclick=()=>{
 if(!obj||loading||marks)return
 remember()
 obj.info='User placed anchors · Check lids and lips'
 obj.scan=null;reportFit();schedule()
}
function eyeWarning(errors){
 const conflicts=errors.filter(s=>/^(Left|Right) eye (handles overlap|contours cross)/.test(s))
 const paused=conflicts.length>0
 $('eyeNotice').hidden=!paused
 for(const id of ['irisTest','test','scrub'])$(id).inert=paused
 if(!paused)return false
 const both=conflicts.length>1
 $('eyeMessage').textContent=both?'Both eyelid outlines overlap':conflicts[0]
 $('repairEyes').textContent=both?'Fix both eyes':'Fix eye overlap'
 return true
}
$('repairEyes').onclick=()=>{
 if(loading||!obj)return
 const {fit,fixed}=repairEyeFit(obj.points,obj.fit,src.canvas.width,src.canvas.height)
 if(!fixed.length)return status('Check that both eye anchors are inside the portrait, or use Undo.')
 remember()
 obj.fit=fit
 syncFitSliders();updateIrisTools();schedule()
 if(valid){
  if(editingIris)testLook('Center')
  status('Eyelids repaired. Check gaze in each direction. Undo restores the previous outlines.')
 }
}
function schedule(){
 if(!obj||loading)return
 redrawEye()
 if(marks)cancelFit()
 draw();lock(true);version++;clearTimeout(timer);requested=false
 const uncertain=obj.info.includes('Manual placement needed')
 $('usePins').hidden=!uncertain;$('irisEdit').disabled=uncertain
 panel.inert=uncertain
 if(uncertain){
  eyeWarning([]);valid=false
  fitting.width=src.canvas.width;fitting.height=src.canvas.height
  const ctx=fitting.getContext('2d')
  ctx.drawImage(src.canvas,0,0)
  fitting.style.objectFit='contain';fitting.hidden=false;actor.style.visibility='hidden'
  $('empty').hidden=true
  $('checks').textContent='Use 3-point fit, or adjust the pins and choose Use my current anchors.'
  $('checks').classList.add('bad')
  $('report').textContent='Waiting for a confirmed face.'
  phase('Original artwork',true);status('Face uncertain. Animation paused to protect your portrait.')
  return
 }
 fitting.style.objectFit=''
 const errors=warnings(obj.points,obj.fit,src.canvas.width,src.canvas.height)
 if(obj.points[1][0]-obj.points[0][0]<22)errors.push('Eyes are too close together. Use 3-point fit.')
 const [,,mouth,left,right]=obj.points
 if(left[0]>=right[0]||Math.min(left[1],right[1])<=mouth[1])errors.push('Move gold shoulder pins below the lips, left to right')
 $('checks').textContent=errors.join(' · ')||(obj.info.includes('Manual')?'Face uncertain. Use 3-point fit and check the gold shoulder pins.':/Check|estimate|review/i.test(obj.info)?obj.info:'✓ Geometry checked · preview a blink before export')
 $('checks').classList.toggle('bad',!!errors.length||!!obj.scan?.flags?.length||/Manual|estimate|uncertain/i.test(obj.info))
 valid=!errors.length
 if(eyeWarning(errors)){
  clearFit();phase('Paused',true);status('Eyelid points have crossed. Repair them in Live preview or use Undo.')
  $('report').textContent='Repair eyelid outlines before export.'
  return
 }
 if(errors.length){clearFit();phase(player?'Last valid fit':'Adjust anchors',true);status(errors[0]+' · Adjust the handles or use Undo.');return}
 status('Live fitting · Full detail updates when you pause.')
 requestPreview();queueFinal()
}
async function build(){
 if(busy||loading||!obj||!valid||rendering||pending||!requested)return
 requested=false
 const n=version;busy=true;status('Building eye layers, speech shapes and motion mesh…')
 try{
  let scale=1,next,compactBase=false
  const snapshot=structuredClone({...obj,mask:null,hair:null});snapshot.mask=obj.mask;snapshot.hair=obj.hair
  do{
   next=await forge(src,snapshot,scale,false,compactBase)
   if(n!==version)return
   if(next.size<=3770000)break
   if(!compactBase&&!src.roselleSource){compactBase=true;continue}
   if(scale<.5)throw Error('Compact export would lose too much detail. Crop unused margins or simplify the background.')
   scale*=Math.max(.56,Math.min(.986,Math.sqrt(3710000/next.size)))
  }while(true)
  const pack=await openAvatar(next)
  if(n!==version){pack.release();return}
  if(pack.manifest.motion)pack.rig.tsZones=pack.manifest.motion.map(([name,cx,cy,rx,ry,dx,dy])=>({name,cx,cy,rx,ry,dx,dy,power:1}))
  const full=await loadMeshAvatar(actor,pack,{manual:true,preserveMouthForm:true})
  if(n!==version){full.destroy();pack.release();return}
  install(full,pack);phase(obj.info.includes('Manual')?'Review face':'Ready',obj.info.includes('Manual'));blob=next
  if(n===version){lock(false);queueDraft();status(obj.info+'  ·  '+pkg.rig.image.width+' × '+pkg.rig.image.height+'  ·  '+(next.size/1e6).toFixed(2)+' MB rig  ·  '+(scale===1?'Full resolution':'Optimized for compact export')+(compactBase?' · Reduced color precision outside face':''))}
 }catch(e){if(n===version){phase("Check fit",true);status(e.message);console.error(e)}}finally{busy=false;if(requested)build()}
}
$('applyMini').onclick=()=>{
 if(!obj||loading||marks)return
 remember();Object.assign(obj,sunlit(src.canvas.width,src.canvas.height))
 obj.cut=false;obj.fit.comfort='still';obj.art=undefined
 syncMask();reportFit();controls();selectPart(-1);release();schedule()
}
$('relax').onchange=()=>{
 if(!obj||loading)return
 remember();obj.fit.keepOpen=!$('relax').checked;schedule()
}
function controls(){
 syncFinish()
 $('applyMini').hidden=!!obj.fit.sunlit||!obj.opaque||Math.abs(src.canvas.width/src.canvas.height-1)>.012
 $('smileChoice').hidden=!obj.fit.smileBox;$('relax').checked=!obj.fit.keepOpen
 $('style').value=obj.fit.style||(obj.fit.basket?'Shy':'Friendly')
 $('comfort').value=obj.fit.motionMode||obj.fit.comfort||'calm'
 $('motionAmount').hidden=$('comfort').value!=='custom'
 $('motionGain').value=(obj.fit.motionGain??.65)*100
 updateHistory()
 for(let i=0;i<2;i++){
  obj.fit['irisX'+i]??=0;obj.fit['irisY'+i]??=0;obj.fit['irisR'+i]??=.48
  obj.fit['angle'+i]??=0;obj.fit['lash'+i]??=.074;obj.fit['shut'+i]??=.72
 }
 obj.fit.cover??=1;obj.fit.travel??=.038;obj.fit.brow??=.29
 $('tune').replaceChildren()
 for(const [title,...items] of [['Eyes',['lw','Left width',.2,.88],['lh','Left height',.06,.58],['rw','Right width',.2,.88],['rh','Right height',.06,.58]],['Lid shape',['cover','Lash coverage',.7,1.6],['angle0','Left angle',-.55,.55],['angle1','Right angle',-.55,.55],['lash0','Left lash depth',.02,.17],['lash1','Right lash depth',.02,.17],['shut0','Left closure',.32,.94],['shut1','Right closure',.32,.94]],['Iris & brows',['travel','Gaze travel',.005,.085],['irisX0','Left iris X',-.38,.38],['irisY0','Left iris Y',-.3,.3],['irisR0','Left iris radius',.12,.72],['irisX1','Right iris X',-.38,.38],['irisY1','Right iris Y',-.3,.3],['irisR1','Right iris radius',.12,.72],['brow','Brow height',.15,.55]],['Lips',['mw','Width',.18,.95],['open','Speech opening',.06,.56],['tilt','Rotation',-.55,.55],['curve','Curve',-.07,.09]],['Hair',['sway','Sway',0,2],['length','Length',.7,2.4]]]){
  const group=document.createElement('details');group.open=title==='Eyes';const label=document.createElement('summary');label.textContent=title;group.append(label);$('tune').append(group)
  for(const [key,name,min,max] of items){
   const row=document.createElement('label'),o=document.createElement('output'),i=document.createElement('input')
   i.dataset.fit=key;Object.assign(i,{type:'range',min,max,step:key.startsWith('iris')?.001:.01,value:obj.fit[key]});o.value=(+i.value).toFixed(2)
   i.onkeydown=e=>{if(!e.repeat&&/^(Arrow|Home|End|Page)/.test(e.key))remember()}
   i.onpointerdown=e=>{remember();activeSlider=e.pointerId}

   i.oninput=()=>{inspectKey=key;inspectUntil=performance.now()+900;obj.fit[key]=+i.value;if(key.startsWith('iris')){obj.fit['irisManual'+key.slice(-1)]=true;updateIrisTools()};o.value=(+i.value).toFixed(2);schedule()}
   row.append(name,o,i);group.append(row)
  }
 }
}
import {priorFit} from './vault.js'
let signature
const calibrated={
 'f21641310ca9d79271479403062a24b756d9c809a09428d328bef4eb9fc6932d':'gift',
 'cf76a36b2fe027a7de64b334ea7fb17f06571f290b347d22ac326b8d25f94ab8':'petal',
 'bf822a883ece100f1064213dce3109aa16295b329f640bba122494d89452c302':'mirei',
 '75f988109fcd470e1ae1e3bdf0e7c5d1033411626bc3429bf196e3775b38099d':'tea',
 'f89b1b7ca9bda2a1b6387f84bf7a4e9efdb19d01d3e122fd05f4c6d371878f16':'roselle',
 'f07ef0ff2521c1ef3b439bc3fbdaf62e0940be44c8cd3cf22d4b4c848c651acc':'yuzu',
 '2f5eab1128f93228a92b5708fbe7ca5958e72ee3fcbd5c3b9f9bc4009a915819':'amber',
 '055e6b1a5abd130dbc564475cca35f888884610ccdbb44619426e55ae96c8d39':'momo',
 '4c436e20eb809dfc890f8f492481adb4e1a83548926e8b65f3f5968afa738f6e':'mini',
 '9520aad1d216ed13d93920ceafb5383c5b801d5ca47ff392592b052a765839c2':'leo'
}
const scanModes={gift:'Two gifts · select the original uncropped 3:4 portrait. The background stays in the image.',sunlit:'For the square fox portrait with a wide smile and sunlit windows. Upload the uncropped image.',smart:'Uses saved fits first. New anime faces are measured locally.',fresh:'Ignores presets and saved fits on the next upload. First use downloads a 23 MB model and runtime.',lite:'Skips anime analysis on the next upload. Uses standard landmarks.'}
const scanQuery=new URLSearchParams(location.search).get('scan')
if(Object.hasOwn(scanModes,scanQuery))$('detection').value=scanQuery
$('detection').onchange=()=>{$('scanNote').classList.remove('warn');$('scanNote').textContent=scanModes[$('detection').value]}
$('detection').onchange()
if(scanQuery==='gift'){
 $('drop').querySelector('h1').textContent='Stella · Two gifts'
 $('drop').querySelector('p').textContent='Select the original 3:4 portrait. Eye and lip guides are ready.'
 $('choose').textContent='Open original image'
 $('drop').querySelector('.thumbs').style.display='none'
 $('drop').querySelector('p:last-of-type').textContent='Original scene  ·  No regeneration'
}
const tracking={}
const eyePanel=gazePanel(document.querySelector('aside'),tracking,()=>{if(obj){obj.tracking={...tracking};audit();queueDraft()}})
eyePanel.box.addEventListener('click',()=>{
 if(!editingIris)return
 const label=eyePanel.test?({'-1,0':'Left','1,0':'Right','0,1':'Up','0,-1':'Down','0,0':'Center'})[eyePanel.test.join(',')]:'Mouse'
 for(const b of $('irisTest').querySelectorAll('button'))b.setAttribute('aria-pressed',b.textContent===label)
})
import {checkRaster} from './raster.js'
async function portraitBitmap(file){
 await checkRaster(file)
 if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Choose a PNG, JPEG or WebP image.')
 if(typeof ImageDecoder==='function'&&await ImageDecoder.isTypeSupported(file.type)){
  const decoder=new ImageDecoder({data:file.stream(),type:file.type})
  try{
   await decoder.tracks.ready
   if(decoder.tracks.selectedTrack?.animated)throw Error('Choose a still portrait.')
  }finally{decoder.close()}
 }
 const bitmap=await createImageBitmap(file)
 if(bitmap.width>8192||bitmap.height>8192||bitmap.width*bitmap.height>24000000){
  bitmap.close();throw Error('Use a portrait under 24 megapixels and 8192 px per side.')
 }
 return bitmap
}
async function begin(file,leo=false,draft=null){
 if(bgBusy||loading||busy)return status('Wait for the current build to finish.')
 if(!/^image\/(png|jpeg|webp)$/.test(file.type))return status('Choose a PNG, JPG or WebP image.')
 leaveIris();eyeWarning([]);$('irisEdit').disabled=true
 if(marks)cancelFit();$('usePins').hidden=true;$('applyMini').hidden=true;$('matteControls').hidden=true;$('align').disabled=true;redo=[];valid=false;requested=false;activeSlider=false;inspectKey='';phase('');clearFit();history=[];handle=null;drag=-1;part=-1;release();mode='Idle';clearCandidate();loading=true;$('tune').inert=true;version++;clearTimeout(timer);lock(true)
 try{
  if(file.size>25000000)throw Error('Choose a PNG, JPG or WebP under 25 MB.')
  const img=await portraitBitmap(file),k=Math.min(1,2048/Math.max(img.width,img.height))
  if(Math.min(img.width,img.height)*k<150){img.close();throw Error('Use a larger portrait.')}
  const giftMode=!draft&&!leo&&$('detection').value==='gift'
  if(giftMode&&Math.abs(img.width/img.height-.75)>.005){img.close();throw Error('Stella needs the uncropped 3:4 original. For other images choose Smart fit.')}
  const probe=surface(48,48);probe.drawImage(img,0,0,48,48)
  const px=probe.getImageData(0,0,48,48).data
  let visible=0,lo=255,hi=0
  for(let i=0;i<px.length;i+=4)if(px[i+3]>64){
   visible++;const v=(px[i]+2*px[i+1]+px[i+2])/4;lo=Math.min(lo,v);hi=Math.max(hi,v)
  }
  if(visible<16||hi-lo<4){img.close();throw Error('No visible portrait. Choose a clear image with one face and both eyes open.')}
  player?.destroy();player=null;pkg?.release();pkg=null
  originalFile=file;src=surface(Math.round(img.width*k),Math.round(img.height*k));src.drawImage(img,0,0,src.canvas.width,src.canvas.height);img.close()
  $('drop').hidden=true;$('empty').hidden=false;$('empty').textContent='Preparing motion layers…'
  const {width:w,height:h}=src.canvas
  obj={points:[],fit:{}};obj.points=[[w*.4,h*.3],[w*.6,h*.3],[w*.5,h*.4]];obj.fit={lw:0,rw:0,lh:0,rh:0,mw:0,tilt:0};draw();svg.replaceChildren()
  id=draft?.id||crypto.randomUUID()
  signature=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('')
  const choice=$('detection').value
  const forced=choice==='sunlit'&&!draft&&Math.abs(w/h-1)<.012&&!leo
  const fresh=(choice==='fresh'||forced)&&!draft
  if(fresh)leo=false
  let known=giftMode?'gift':fresh?null:calibrated[signature]
  if(!fresh&&!known&&!draft&&choice==='smart'&&Math.abs(w/h-1230/1278)<.004){
   try{if(await (await import('./petal.js')).matchesPetal(src.canvas))known='petal'}catch{}
  }
  const reuse=draft||fresh||giftMode?null:await priorFit(signature).catch(()=>null)
  leo=leo||known==='leo'
  if(['roselle','tea','mirei'].includes(known)||((known==='petal'||draft?.settings?.fit?.petal)&&file.type==='image/png'&&file.size<3100000&&k===1))src.roselleSource=new Uint8Array(await file.arrayBuffer())
  let matched=forced?sunlit(w,h):null
  if(!known&&!reuse&&!draft&&!leo&&!fresh){
   status('Comparing facial features on this device…')
   matched=matchesSunlit(src)?sunlit(w,h):similarDraft(rows,src)
   if(!matched)try{matched=await transfer(src,await locate(src))}catch(err){console.warn('Visual fit unavailable',err)}
  }
  obj=known==='gift'?(await import('./gift.js')).gift(w,h):known==='petal'?(await import('./petal.js')).petal(w,h):known==='mirei'?await (await import('./mirei.js')).mirei():known==='tea'?(await import('./tea.js')).tea():known==='roselle'?(await import('./roselle.js')).roselle():known==='yuzu'?(await import('./yuzu.js')).yuzu():known==='amber'?(await import('./amber.js')).amber():(draft?.momo||known==='momo')?(await import('./momo.js')).portrait():await inspect(src,status,matched,!known&&!draft&&!reuse&&choice!=='lite'&&!leo)

  if(leo){
   obj.points=[[416,274],[529,236],[497,344],[253,535],[765,480]]
   Object.assign(obj.fit,{lw:.47,rw:.48,lh:.138,rh:.14,mw:.58,open:.18,curve:-.022,sway:.75})
   obj.info='Leo · calibrated anchors'
  }
  if(known==="mini"){applyPreset(false);delete obj.fit.lidSlope}
  if(leo){delete obj.fit.path0;delete obj.fit.path1}
  if(draft||reuse&&!(known==='petal'&&!reuse.fit?.petal))Object.assign(obj,draft?.settings||reuse)
  if(obj.fit.gift){
    obj.room=false;obj.mask=null;obj.cut=false
    if(file.type==='image/png'&&k===1&&file.size<3100000)src.roselleSource=new Uint8Array(await file.arrayBuffer())
  }
  $('openness').step='12.5'
  $('align').disabled=false
  if(reuse||draft?.id)obj.info='Restored saved fit from this browser'
  if(obj.fit.basket)obj.fit.style??='Shy'
  obj.name=$('title').value=draft?.name||(giftMode?'Stella':leo?'Leo':(file.name||obj.name||'Portrait').replace(/\.[^.]*$/,'').slice(0,55))
  const corners=[[0,0],[w-1,0],[0,h-1],[w-1,h-1]]
  const solid=corners.every(([x,y])=>src.getImageData(x,y,1,1).data[3]>245)
  $('cut').disabled=!obj.mask
  obj.opaque=solid
  for(const [key,[,,v]] of Object.entries(gazeLimits))tracking[key]=obj.tracking?.[key]??v
  tracking.pageFollow=tracking.follow=obj.tracking?.follow??true
  gazeTime=-Infinity;eyePanel.clear();eyePanel.sync();obj.tracking={...tracking};gaze=up=headX=headY=0
  obj.cut=!!obj.mask&&!!(draft?.settings.cut??(solid?false:reuse?.cut))
  bgSrc=restoreBg(obj.background)
  $('roomFile').checked=obj.room??(!solid||obj.cut)
  if(solid&&!obj.cut&&!draft&&!reuse)obj.fit.comfort='still'
  syncMask()
  reportFit()
  if(obj.fit.gift)$('cutState').textContent='Original scene locked. Enable Relax open mouth for a closed resting pose.'
  aiLayer?.im.close();aiLayer=null;pan.x=pan.y=0;side=0;brush='cover'
  initial=structuredClone({points:obj.points,fit:obj.fit,info:obj.info,scan:obj.scan});controls();$('tune').inert=false;loading=false;showBackground();selectPart(-1);schedule()
  if(new URLSearchParams(location.search).get('repair')==='1'){
   panel.open=true;panel.scrollIntoView({block:'nearest'});fixPose()
  }
  if(new URLSearchParams(location.search).has('blend')){
   panel.open=true;panel.scrollIntoView({block:'nearest'})
  }
  if(new URLSearchParams(location.search).has('iris'))startIris(0)
 }catch(e){status(e.message);$('tune').inert=false;loading=false;if(blob&&player){syncMask();$('align').disabled=false;schedule();status(e.message)}}
}
function syncMask(){
 $('matteControls').hidden=!obj.mask
 $('cut').checked=obj.cut
 $('fixMatte').hidden=!obj.cut
 $('cutState').textContent=obj.cut?(obj.fit.sunlit?'Ear protection on. Refine edges with the brush.':'Check ears and hair before export.'):obj.opaque?'Original scene preserved. Select cutout to change the scene.':'Original transparency preserved.'
 $('roomFile').disabled=!!(obj.opaque&&!obj.cut)
 if($('roomFile').disabled)$('roomFile').checked=false
 showBackground()
}
function changeCut(value,strokes){
 if(!obj||loading)return
 remember()
 if(strokes)obj.strokes=strokes
 obj.cut=value
 if(obj.opaque&&strokes===undefined){
  obj.fit.motionMode=null;obj.fit.comfort=value?'calm':'still';$('motionAmount').hidden=true
  $('comfort').value=obj.fit.comfort
  $('roomFile').checked=value
 }
 syncMask();schedule()
}
$('cut').onchange=()=>changeCut($('cut').checked)
$('fixMatte').onclick=()=>{if(obj?.cut&&!loading)editMask(src,obj,strokes=>changeCut(true,strokes))}

$('reset').onclick=()=>{if(obj&&initial&&!loading){remember();Object.assign(obj,structuredClone(initial));reportFit();controls();schedule()}}
$('upload').onclick=$('choose').onclick=()=>$('file').click()
$('file').onchange=()=>{let f=$('file').files[0];if(f)begin(f);$('file').value=''}
$('leo').onclick=async()=>begin(new File([await (await fetch('../assets/leo.png')).blob()],'Leo.png',{type:'image/png'}),true)
$('title').oninput=()=>{if(obj&&!loading){obj.name=$('title').value.trim()||'Portrait';schedule()}}
document.ondragover=e=>e.preventDefault()
document.ondrop=e=>{e.preventDefault();if(e.dataTransfer.files[0])begin(e.dataTransfer.files[0])}
async function library(){
 rows=await fitIndex();renderList()
}
$('filter').oninput=renderList
let autoTimer
function queueDraft(){
 clearTimeout(autoTimer)
 const revision=version
 autoTimer=setTimeout(async()=>{
  if(loading||!obj||revision!==version||!blob||$('save').disabled||!$('autoSave').checked)return
  try{await saveRow();await library()}catch{status('Autosave unavailable. Check browser storage.')}
 },1300)
}
async function saveRow(){
 const {name,points,fit,cut}=obj
 return vault('put',{name,id,signature,print:printOf(src),w:src.canvas.width,h:src.canvas.height,updated:Date.now(),settings:{background:obj.background,tracking:obj.tracking,points,fit,cut,art:obj.art,strokes:obj.strokes,room:$('roomFile').checked},image:originalFile,blob},id)
}
function renderList(){
 $('library').replaceChildren()
 for(const row of rows){
  if(!row.name.toLowerCase().includes($('filter').value.trim().toLowerCase()))continue
  const key=row.id,b=document.createElement('button')
  b.textContent=row.name;b.onclick=async()=>{const saved=await vault('get',key);if(saved)begin(saved.image,false,saved)}
  const remove=document.createElement('button');remove.textContent='×';remove.setAttribute('aria-label','Delete '+row.name)
  remove.onclick=async()=>{if(confirm('Delete this local draft?')){if(key===id){clearTimeout(autoTimer);id=crypto.randomUUID()}await vault('delete',key);await library()}}
  const copy=document.createElement('button');copy.textContent='Duplicate'
  copy.onclick=async()=>{
   const item=await vault('get',key)
   if(!item)return
   item.id=crypto.randomUUID();item.name+=' copy';item.updated=Date.now()
   await vault('put',item,item.id);await library()
  }
  $('library').append(b,remove,copy)
 }
}
$('backup').onclick=async()=>{
 try{
  const {backup}=await import('./project.js')
  const archive=await backup({image:originalFile,name:obj.name,settings:{...snapshot(),tracking:obj.tracking,background:obj.background}})
  const a=document.createElement('a');a.href=URL.createObjectURL(archive);a.download='Character.tsproj';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(e){status(e.message)}
}
$('restore').onclick=()=>$('backupFile').click()
$('backupFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  const {restore}=await import('./project.js')
  const draft=await restore(file,portraitBitmap)
  await begin(draft.image,false,draft)
 }catch(e){status(e.message)}
}
async function store(open){
 const savedVersion=version
 try{
  clearTimeout(autoTimer);lock(true);status('Saving draft…');await saveRow()
  if(open)location.href='./?project='+id
  else{await library();status('Draft saved on this device.')}
 }catch(e){status('Could not save in this browser. '+e.message)}finally{if(version===savedVersion)lock(false)}
}
$('save').onclick=()=>store(false);$('finish').onclick=()=>store(true)
library().catch(()=>status('Allow local site storage to save characters.'))
for(const b of $('test').children)b.onclick=()=>{if(check)finishCheck();release();mode=b.textContent;start=performance.now();player?.setExpression(({Smile:'smile',Shy:'shy'})[mode]||'neutral');for(const el of $('test').children)el.classList.toggle('active',el===b)}
let frameTime,gaze=0,up=0,headX=0,headY=0
let gazeTime=-Infinity
actor.onpointermove=e=>{gazeTime=performance.now();gaze=gazeAxis(e.offsetX,irisOrigin[0],actor.clientWidth);up=gazeAxis(e.offsetY,irisOrigin[1],actor.clientHeight)}
actor.onpointerleave=()=>{if(tracking.returnAfter)gazeTime=performance.now()}
function frame(t){
 requestAnimationFrame(frame)
 if(!valid||!player||document.hidden||!fitting.hidden||$('booth').open||$('beforeFit').open||$('matte').open)return
 const dt=t-(savedFrame??t-17)
 if(dt<15)return
 // A pinned pose stays completely still. Redraw on input, render-surface
 // changes or a different fit instead of shading the same frame repeatedly.
 if(held!==null&&mode==='Idle'&&(editingIris&&eyePanel.test||inspectKey==='finish')&&!check){
  const next=[version,held,...(eyePanel.test??[]),...Object.values(gazeParameters(tracking)),part,zoom,actor.clientWidth,actor.clientHeight].join('|')
  if(next===lastIrisFrame)return
  lastIrisFrame=next
 }else lastIrisFrame=''
 savedFrame=t;pose(t)
 const hz=1000/Math.min(dt,50)
 player.advance(1/hz,hz)
 if(panel.open&&(mode==='Blink'&&held===null||editingIris||check)&&t-lastCrop>32){
  lastCrop=t;drawLiveCrop()
 }
}
function pose(t){
 if(check){
  const a=(t-check)/1000
  if(a<7.5){
   const stage=a<1.65?'Blink':a<3.7?'Gaze':a<5.85?'Speech':'Smile'
   phase('Check · '+stage)
   const blink=Math.max(0,Math.min(1,(a-.32)/.29,(1.38-a)/.42))
   const eye=1-blink*blink*(3-2*blink)
   player.setExpression(stage==='Smile'?'smile':'neutral')
   player.setParameters({...gazeParameters(tracking),eyeLOpen:eye,eyeROpen:eye,gazeX:stage==='Gaze'?.9*Math.sin((a-1.65)*3.07):0,gazeY:stage==='Gaze'?.6*Math.sin((a-1.65)*6.13):0,mouthOpen:stage==='Speech'?.48-.46*Math.cos((a-3.7)*11.69):0,mouthForm:Math.sin(4*a),eyeLift:.8,shoulderGuard:1,angleX:0,angleY:0,angleZ:0})
   return
  }
  finishCheck();phase('Ready')
 }

 const key=activeSlider!==false||t<inspectUntil?inspectKey:''
 const fitMouth=['mw','open','tilt','curve'].includes(key)
 const fitEye=/^(lw|rw|lh|rh|angle|lash|shut|cover)/.test(key)
 const iris=/^(iris|travel)/.test(key)
 if(t>blinkAt){blinkStart=t;blinkAt=t+(Math.random()<.095?460:2450+Math.random()*3450)}
 const age=Math.max(0,(t-start)*.001),blink=mode==='Blink'?age%1.5:(t-blinkStart)*.001
 const k=Math.max(0,Math.min(1,blink/.092,(.28-blink)/.15)),eyes=held??(fitEye?0:iris?1:1-k*k*(3-2*k))
 const tune=tuning(obj.fit),quiet=tune.comfort==='still'
 const strength=quiet||editingIris&&held!==null?0:(tune.comfort==='reduced'||matchMedia('(prefers-reduced-motion: reduce)').matches) ? .17 : tune.headGain
 const gain=1-Math.exp(-Math.max(0,t-(frameTime??t))*.011*tracking.response);frameTime=t
 if(!tracking.follow)gazeTime=-Infinity
 const follow=tracking.follow&&Number.isFinite(gazeTime)&&(!tracking.returnAfter||t-gazeTime<tracking.returnAfter*1000)
 const drift=tracking.gazeDrift*.001*strength
 const aim=(v,y=false)=>follow?gazeResponse(v,tracking):drift*(y?.62*Math.sin(Math.floor(t/2530)*18):Math.sin(Math.floor(t/2530)*7))

 if(editingIris&&held!==null&&eyePanel.test){[headX,headY]=eyePanel.test}
 else{headX+=((eyePanel.test?.[0]??aim(gaze))-headX)*gain;headY+=((eyePanel.test?.[1]??aim(-up,true))-headY)*gain}
 player.setSwayGain(.46*strength)
 player.setParameters({...(obj.fit.petal?{plumeRig:1,tailPhase:t*.00155,tailWave:.11*strength,tailRest:-.03*strength,zone0:.06*strength*Math.sin(t*.002),zone1:.05*strength*Math.sin(t*.002-.6)}:{}),motionScale:obj.fit.gift?0:.30*strength,shoulderGuard:1,eyeLOpen:eyes,eyeROpen:mode==="Wink"&&held===null?0:eyes,mouthOpen:fitMouth?.86:mode==='Talk'?.46+.44*Math.sin(age*11):0,mouthForm:fitMouth?0:Math.sin(age*4),angleX:0,angleY:0,angleZ:mode==='Shy'&&!obj.fit.gift?-2.1*strength*Math.min(1,age*3):0,gazeX:iris&&!eyePanel.test?.88:headX,gazeY:iris&&!eyePanel.test?.18:headY,...gazeParameters(tracking),browY:key==="brow"?.65:0,eyeLift:.8,breath:strength*(.105+.068*Math.sin(t*.0014))})
}
requestAnimationFrame(frame)
let side=0,brush='cover',stroke=null,eyeFrame=0,viewBox,aiLayer
const panel=$('finishBox'),view=$('repairView')
const cfg=()=>({...defaults,...obj.fit['finish'+side]})
const specs=[['feather','Upper lid feather',24],['lower','Lower lid feather',24],['corner','Inner corner softness',24],['outer','Outer corner softness',24],['expand','Mask expansion',17,-7],['weight','Lash thickness',160,40],['curve','Lash curvature',30,-30],['shade','Eyelid shading',150],['highlight','Highlight retention',100],['offsetX','Closed art · horizontal',30,-30],['offsetY','Closed art · vertical',30,-30],['blend','Skin blend',100],['texture','Skin texture',100],['protect','Hair protection',100],['iris','Iris feather',30]]
function fixPose(value=0){
 if(!obj||loading)return
 if(check)finishCheck()
 if(editingIris)leaveIris()
 mode='Idle';player?.setExpression('neutral');held=value;inspectKey='finish'
 $('openness').value=value*100;$('percent').value=value*100+'%';$('auto').classList.remove('active')
 if(!zoom){zoom=true;$('closeup').textContent='Fit';camera()}
 redrawEye();clearFit();requestPreview()
}
function updateFinish(data){
 if(!obj||loading)return
 const irisOnly='iris' in data
 const prev=obj.fit['finish'+side]||{}
 obj.fit['finish'+side]={...prev,...data,edited:prev.edited||!irisOnly}
 if(irisOnly){
  if(!editingIris||part!==side)startIris(side)
  held=1;$('openness').value=100;$('percent').value='100%'
  testLook(side?'Left':'Right')
  if(valid&&player&&pkg&&!busy&&!pending&&!rendering){
   version++;lock(true);requested=false;clearTimeout(timer);lastIrisFrame=''
   const scale=pkg.rig.image.width/src.canvas.width
   if(player.setIrisFit(side,irisGeometry(obj.points,obj.fit,side,scale),obj.fit['irisEdge'+side],data.iris)){queueFinal();return}
  }
 }else{
  fixPose('highlight' in data ? .75 : held!=null&&held<1?held:0)
 }
 schedule()
}
for(const [key,name,max,min=0] of specs){
 const label=document.createElement('label'),out=document.createElement('output'),input=document.createElement('input')
 Object.assign(input,{type:'range',min,max,step:1,id:'finish-'+key})
 input.onpointerdown=e=>{remember();activeSlider=e.pointerId}
 input.onkeydown=e=>{if(!e.repeat&&/^(Arrow|Home|End|Page)/.test(e.key))remember()}
 input.oninput=()=>{out.value=input.value+'%';updateFinish({[key]:+input.value})}
 label.title=name+' · Double-click to restore '+defaults[key]+'%'
 input.setAttribute('aria-label',name)
 input.ondblclick=()=>{remember();input.value=defaults[key];input.oninput()}
 label.append(name,out,input);$('finishSliders').append(label)
}
$('fLoad').onclick=()=>$('fFile').click()
$('fFile').onchange=async()=>{
 const file=$('fFile').files[0],current=obj
 $('fFile').value=''
 if(!file||!current||loading)return
 try{
  if(file.size>25000000)throw Error('Choose a matching portrait under 25 MB.')
  const im=await portraitBitmap(file)
  const {width:w,height:h}=src.canvas
  const match=Math.abs(im.width/im.height-w/h)<.004
  im.close()
  if(obj!==current||loading)return
  if(!match)throw Error('Choose the same portrait with the same crop.')
  remember();obj.art??={};obj.art.eyes={image:file,x:0,y:0,size:w,height:h}
  syncFinish();fixPose();schedule()
  $('fNote').textContent='Closed-eye layer applied. Check both eyes and use Local lids to revert.'
 }catch(e){$('fNote').textContent=e.message}
}
$('fLocal').onclick=()=>{if(!obj?.art?.eyes)return;remember();delete obj.art.eyes;syncFinish();fixPose();schedule()}
function syncFinish(){
 $('fLocal').hidden=!obj.art?.eyes
 panel.hidden=false;panel.inert=false
 const c=cfg()
 for(const [key] of specs){
  const input=$('finish-'+key);input.closest('label').hidden=key.startsWith('offset')&&!obj.art?.eyes;input.value=c[key];input.previousElementSibling.value=input.value+'%'
 }
 $('useTint').checked=c.custom;$('lidTint').value=c.color
 $('fl').classList.toggle('active',!side);$('fr').classList.toggle('active',!!side)
 $('fCover').classList.toggle('active',brush==='cover');$('fProtect').classList.toggle('active',brush==='restore')
 $('fSample').classList.toggle('active',brush==='sample')
 redrawEye()
}
const pan={x:0,y:0}
let panning=null,strokeStart=false
$('panEye').onclick=()=>{const on=$('panEye').classList.toggle('active');$('panEye').setAttribute('aria-pressed',on);view.style.cursor=on?'grab':'crosshair'}
$('homeEye').onclick=()=>{pan.x=pan.y=0;$('eyeZoom').value=1;redrawEye()}
for(const key of ['eyeZoom','eyeOverlay','showMask'])$(key).oninput=redrawEye
// Sample the composed WebGL frame for moving poses. Fixed poses retain
// source resolution for accurate brush placement.
function drawLiveCrop(){
 if(!viewBox||!cameraScale||!actor.width||!actor.clientWidth||!actor.clientHeight||
    $('fGuide').checked||brush==='sample'||$('showMask').checked||stroke!==null)return
 const {x,y,z}=viewBox,[gx,gy]=pkg.rig.view.gazeCenter
 const ratio=pkg.rig.image.width/src.canvas.width
 const dx=irisOrigin[0]+(x*ratio-gx)*cameraScale,dy=irisOrigin[1]+(y*ratio-gy)*cameraScale
 const scale=z/(cameraScale*ratio),ctx=view.getContext('2d')
 ctx.resetTransform();ctx.clearRect(0,0,view.width,view.height)
 ctx.translate(280+pan.x,160+pan.y);ctx.scale(scale,scale)
 ctx.drawImage(actor,-dx,-dy,actor.clientWidth,actor.clientHeight)
 ctx.save();ctx.globalAlpha=+$('eyeOverlay').value/100
 ctx.scale(cameraScale*ratio,cameraScale*ratio);ctx.drawImage(src.canvas,-x,-y);ctx.restore()
}
function redrawEye(){
 if(eyeFrame||!panel.open)return
 eyeFrame=requestAnimationFrame(async()=>{
  eyeFrame=0
  if(!obj||loading||!obj.fit.lw||!panel.open)return
  if(!obj.art?.eyes&&aiLayer){aiLayer.im.close();aiLayer=null}
  const i=side,{points,fit:f}=obj,d=points[1][0]-points[0][0],o=outline(points,f,i)
  if(d<12||o.w<1)return
  const ctx=view.getContext('2d'),z=+$('eyeZoom').value*Math.min(view.width/(o.w*1.8),view.height/(o.h*1.9)),[x,y]=points[i]
  viewBox={x,y,z,w:o.w,x0:o.x0,px:pan.x,py:pan.y}
  ctx.resetTransform();ctx.clearRect(0,0,view.width,view.height);ctx.translate(280+pan.x,160+pan.y);ctx.scale(z,z);ctx.translate(-x,-y)
  ctx.drawImage(src.canvas,0,0)
  const open=held??0
  if(Math.round(open*8)===8||$('fGuide').checked||brush==='sample'||!valid)return
  const sprites={layers:{}},crop=(a,b,r)=>{
   const X=Math.max(0,Math.floor(a-r)),Y=Math.max(0,Math.floor(b-r))
   return [X,Y,Math.min(src.canvas.width,Math.ceil(a+r))-X,Math.min(src.canvas.height,Math.ceil(b+r))-Y]
  }
  const art=obj.art?.eyes
  if(art&&aiLayer?.art!==art){
   const im=await createImageBitmap(art.image)
   if(art!==obj?.art?.eyes){im.close();return}
   aiLayer?.im.close();aiLayer={art,im};redrawEye();return
  }
  const ai=art?(c,u,v)=>c.drawImage(aiLayer.im,art.x-u,art.y-v,art.size,art.height??art.size):null
  eyelids({i,points,f,scale:1,original:src,surface,rig:{eyes:[]},meta:{eyes:[]},sprites,crop,d,only:poses[Math.round(open*8)],ai,add:(path,c)=>{const [a,b]=sprites.layers[path.slice(8)];if($('showMask').checked){
   c.globalCompositeOperation='source-in';c.fillStyle='rgba(30,226,194,.68)';c.fillRect(0,0,c.canvas.width,c.canvas.height)
  }
  ctx.drawImage(c.canvas,a,b)}})
  ctx.save();ctx.globalAlpha=+$('eyeOverlay').value/100;ctx.drawImage(src.canvas,0,0);ctx.restore()
 })
}
panel.ontoggle=()=>{if(panel.open&&obj&&!loading){syncFinish();fixPose()}else if(!panel.open&&inspectKey==='finish')release()}
for(const [id,i] of [['fl',0],['fr',1]])$(id).onclick=()=>{side=i;syncFinish();fixPose()}
$('fCopy').onclick=()=>{
 remember();const {strokes,offsetX,offsetY,...other}=cfg()
 obj.fit['finish'+(1-side)]={...obj.fit['finish'+(1-side)],...other,edited:true,strokes:obj.fit['finish'+(1-side)]?.strokes||[]}
 $('fNote').textContent='Settings copied. Brush marks stay on their own eye.';schedule()
}
$('fClosed').onclick=()=>{fixPose(0)}
$('fHalf').onclick=()=>fixPose(.5)
$('fBlink').onclick=()=>{leaveIris();release();$('test').children[0].click()}
$('fGaze').onclick=()=>{startIris(side);testLook(side?'Left':'Right')}
$('fAI').onclick=()=>{selectWorkflow(2);$('region').value='eyes';clearCandidate();$('premium').querySelector('details').open=false;$('premium').scrollIntoView({block:'nearest'})}
$('useTint').onchange=()=>{remember();updateFinish({custom:$('useTint').checked})}
$('lidTint').onfocus=remember
$('lidTint').oninput=e=>{$('useTint').checked=true;updateFinish({color:e.target.value,custom:true})}
$('fGuide').onchange=redrawEye
$('fReset').onclick=()=>{remember();delete obj.fit['finish'+side];brush='cover';$('fGuide').checked=false;syncFinish();fixPose();schedule()}
$('fClear').onclick=()=>{remember();updateFinish({strokes:[]})}
for(const [id,key] of [['fCover','cover'],['fProtect','restore'],['fSample','sample']])$(id).onclick=()=>{
 brush=key;$('fGuide').checked=false;fixPose();syncFinish()
 $('fNote').textContent=key==='sample'?'Tap clean skin beside the eye.':key==='restore'?'Paint to bring original hair back.':'Paint over leftover lash tips.'
}
function dab(e){
 if(!viewBox||!valid||loading)return
 const rect=view.getBoundingClientRect(),{x,y,z,w,x0}=viewBox
 const a=x+((e.clientX-rect.left)/rect.width*560-280-viewBox.px)/z,b=y+((e.clientY-rect.top)/rect.height*320-160-viewBox.py)/z
 if(brush==='sample'){
  const px=src.getImageData(a,b,1,1).data
  if(px[3]<128)return
  const color='#'+[...px.slice(0,3)].map(n=>n.toString(16).padStart(2,'0')).join('')
  brush='cover';updateFinish({color,custom:true});syncFinish();return
 }
 const marks=cfg().strokes,r=+$('brushSize').value/100
 const dot={x:(a-x0)/w,y:(b-y)/w,r,opacity:+$('opacity').value/100,hardness:+$('hardness').value/100,restore:brush==='restore'}
 const last=strokeStart?null:marks.at(-1);strokeStart=false
 if(last&&last.restore===dot.restore&&Math.hypot(last.x-dot.x,last.y-dot.y)<r*.22)return
 const steps=last?Math.min(60,Math.ceil(Math.hypot(last.x-dot.x,last.y-dot.y)/(r*.36))):1
 const dots=Array.from({length:Math.max(1,steps)},(_,j)=>{
  const t=(j+1)/Math.max(1,steps)
  return last?{...dot,x:last.x+(dot.x-last.x)*t,y:last.y+(dot.y-last.y)*t}:dot
 })
 if(marks.length+dots.length>1000){$('fNote').textContent='Repair limit reached. Undo or clear marks to continue.';return}
 updateFinish({strokes:[...marks,...dots]})
}
view.onpointerdown=e=>{
 if(!obj||!valid||loading||!viewBox||panning||stroke!==null)return
 if($('panEye').classList.contains('active')){
  panning={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...pan}};view.setPointerCapture(e.pointerId);return
 }
 remember();const picking=brush==='sample'
 if(!picking){strokeStart=true;stroke=activeSlider=e.pointerId;view.setPointerCapture(stroke)}
 dab(e)
}
view.onpointermove=e=>{
 if(panning?.id===e.pointerId){
  pan.x=Math.max(-900,Math.min(900,panning.start.x+(e.clientX-panning.x)*560/view.clientWidth))
  pan.y=Math.max(-520,Math.min(520,panning.start.y+(e.clientY-panning.y)*320/view.clientHeight))
  redrawEye()
 }else if(stroke===e.pointerId)dab(e)
}
view.onlostpointercapture=e=>{endSlider(e);stroke=panning=null}

const query=new URLSearchParams(location.search).get('project')
if(query)vault('get',query).then(row=>row?begin(row.image,false,row):status('Draft unavailable in this browser. Choose a portrait.')).catch(()=>status('Allow storage to open drafts.'))
else if($('detection').value==='fresh'&&['leo','momo','roselle','yuzu','mirei','petal','stella'].includes(new URLSearchParams(location.search).get('example'))){
 const key=new URLSearchParams(location.search).get('example')
 const response=await fetch('../assets/'+key+'.png')
 if(response.ok)begin(new File([await response.blob()],key[0].toUpperCase()+key.slice(1)+'.png',{type:'image/png'}))
 else status('Could not open portrait. Choose another image.')
}
else if(new URLSearchParams(location.search).get('example')==='leo')$('leo').click()
else if(new URLSearchParams(location.search).get('example')==='stella'){
 $('detection').value='gift';$('detection').onchange()
 await begin(new File([await (await fetch('../assets/stella.png')).blob()],'Stella.png',{type:'image/png'}))
 $('detection').value='smart';$('detection').onchange()
}
else if(new URLSearchParams(location.search).get('example')==='momo')begin(await (await fetch('../assets/momo.png')).blob(),false,{momo:true,name:'Momo',settings:{cut:false}})
else if(new URLSearchParams(location.search).get('example')==='petal')begin(new File([await (await fetch('../assets/petal.png')).blob()],'Petal.png',{type:'image/png'}))
else if(new URLSearchParams(location.search).get('example')==='mirei')begin(new File([await (await fetch('../assets/mirei.png')).blob()],'Mirei.png',{type:'image/png'}))
else if(new URLSearchParams(location.search).get('example')==='tea')begin(new File([await (await fetch('../assets/tea.png')).blob()],'Roselle Starlight.png',{type:'image/png'}))
else if(new URLSearchParams(location.search).get('example')==='roselle')begin(new File([await (await fetch('../assets/roselle.png')).blob()],'Roselle.png',{type:'image/png'}))
else if(new URLSearchParams(location.search).get('example')==='yuzu')begin(new File([await (await fetch('../assets/yuzu.png')).blob()],'Yuzu.png',{type:'image/png'}))
else if(new URLSearchParams(location.search).get('example')==='amber')begin(new File([await (await fetch('../assets/amber.png')).blob()],'Amber.png',{type:'image/png'}))
else if(new URLSearchParams(location.search).get('example')==='mini')loadMini()
async function loadMini(){
 if(loading||busy)return
 const file=new File([await (await fetch('../assets/chibi.png')).blob()],'Mini Koharu.png',{type:'image/png'})
 await begin(file)

}

function updateHistory(){
 $('undo').disabled=!history.length;$('redo').disabled=!redo.length
}
function reportFit(){
  $('scanNote').textContent=obj.scan?[obj.scan.method,...(obj.fit.anime&&!obj.fit.sunlit?['28 landmarks',...(Number.isFinite(obj.scan.eyes)?['Eye score '+obj.scan.eyes.toFixed(2)]:[]),...(Number.isFinite(obj.scan.lip)?['Lip score '+obj.scan.lip.toFixed(2)]:[]),obj.scan.shoulders?'Shoulders detected':'Estimated shoulders']:[]),...obj.scan.flags.filter(v=>v!=='Check shoulders')].join(' · '):obj.info
  $('scanNote').classList.toggle('warn',!!obj.scan?.flags?.length||/Manual|estimate/.test(obj.info))
}
$('rescan').onclick=async()=>{
 if(!obj||loading||busy||marks)return status('Finish placing the anchors first.')
 const n=version,[[x,y],[r,v]]=obj.points,d=Math.hypot(r-x,v-y)
 const seed={x:(x+r)/2,y:(y+v)/2+.15*d,d:3.24*d,angle:Math.atan2(v-y,r-x),only:true}
 const btn=$('rescan')
 btn.disabled=true;btn.textContent='Scanning…'
 try{
  const {detectAnime,fitAnime}=await import('./detect.js?v=sunlit5')
  const {lipSeam}=await import('./forge.js?v=silk1')
  const hit=await detectAnime(src,seed)
  if(version!==n||marks)return
  const tuned=fitAnime(src,obj,hit,lipSeam)
  if(!tuned||tuned.points.slice(0,2).some(([a,b],i)=>Math.hypot(a-obj.points[i][0],b-obj.points[i][1])>.32*d)){
   return status('Could not confirm both eyes. Existing fit kept. Try 3-point fit with open eyes.')
  }
  for(const key of ['motion','comfort','style','length','sway'])if(obj.fit[key]!=null)tuned.fit[key]=obj.fit[key]
  tuned.points.splice(3,2,...obj.points.slice(3))
  if(Math.min(tuned.points[3][1],tuned.points[4][1])<=tuned.points[2][1])return status('Check shoulder pins before scanning again.')
  remember()
  tuned.info='Guided scan · 28 landmarks · Check shoulder pins'
  Object.assign(obj,tuned)
  // Let an accepted custom paint layer take precedence over generated shapes.
  // The AI Art panel can explicitly restore the local renderer.
  reportFit();controls();selectPart(-1);schedule()
 }catch(e){if(n===version)status('Scan unavailable. Existing fit kept. '+e.message)}
 finally{btn.textContent='↻ Scan around anchors';btn.disabled=$('compare').disabled}
}
function snapshot(){return structuredClone({scan:obj.scan,points:obj.points,fit:obj.fit,art:obj.art,strokes:obj.strokes,room:$('roomFile').checked,cut:obj.cut,info:obj.info})}
function rewind(from,to){
 if(!from.length||loading)return
 to.push(snapshot());Object.assign(obj,from.pop());$('roomFile').checked=obj.room;reportFit();syncMask();controls();updateIrisTools();schedule()
}
function remember(){
 if(!obj||loading)return
 redo=[];history.push(snapshot());updateHistory()
 if(history.length>35)history.shift()
}
function selectPart(index,inside=false){
 if(!inside)leaveIris()
 if(inside){part=index;updateIrisTools()}
 part=index;focus=part>=0;zoom=focus
 $('focus').textContent=$('closeup').textContent=focus?'Fit':'Face zoom'
 for(const [i,b] of [...$('parts').children].entries())b.classList.toggle('active',i===index+1)
 $('trace').disabled=part===2
 if(part>=0&&!workflow&&!inside)selectWorkflow(1)
 draw();camera()
}
function selectWorkflow(index){
 workflow=index
 for(const [i,b] of [...$('workflow').children].entries())b.classList.toggle('active',i===index)
 $('advanced').hidden=index!==1;$('premium').hidden=index!==2
 if(!index&&part>=0)selectPart(-1)
}
for(const [i,b] of [...$('parts').children].entries())b.onclick=()=>{if(obj&&!loading)selectPart(i-1)}
for(const [i,b] of [...$('workflow').children].entries())b.onclick=()=>selectWorkflow(i)
$('trace').onclick=()=>{
 if(!obj||loading)return
 remember();for(const i of part<0?[0,1]:[part])trace(src,obj.points,obj.fit,i)
 schedule()
}
$('undo').onclick=()=>rewind(history,redo)
$('redo').onclick=()=>rewind(redo,history)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&marks)cancelFit()
 else if(e.key==='Escape'&&editingIris)selectPart(-1)
 if(e.target.matches('input,textarea,select')||document.querySelector('dialog[open]'))return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
})
$('restore').onclick=()=>{if(obj&&!loading){remember();for(const i of part<0?[0,1,2]:[part])delete obj.fit['path'+i];schedule()}}
$('openness').oninput=e=>{held=+e.target.value/100;$('auto').classList.remove('active');$('percent').value=e.target.value+'%';redrawEye();if(!fitting.hidden){clearFit();requestPreview()}}
function release(){clearFit();inspectKey='';held=null;$('percent').value='100%';$('openness').value=100;$('auto').classList.add('active')}
$('auto').onclick=()=>{release();$('test').lastElementChild.click()}
function preset(fox){
 if(!obj||loading)return status('Upload the matching illustration first.')
 remember()
 applyPreset(fox)
 controls();selectPart(0);schedule()
}
function applyPreset(fox){
 const w=src.canvas.width,h=src.canvas.height
 const ref=fox?[[522,453],[699,492],[594,554],[399,677],[775,705]]:[[628,541],[854,483],[766,590],[560,770],[933,740]]
 obj.points=ref.map(([x,y])=>[x*w/(fox?1024:1254),y*h/(fox?1536:1254)])
 const f=obj.fit
 Object.assign(f,fox?{lw:.51,rw:.50,lh:.305,rh:.29,mw:.22,tilt:.02,curve:.019,open:.132,angle0:-.08,angle1:.07}:{lw:.51,rw:.46,lh:.36,rh:.33,mw:.24,curve:.032,angle0:.09,angle1:-.04})
 for(let i=0;i<3;i++)delete f['path'+i]
 obj.info='Reference preset · check corners'
}
$('amberOriginal').onclick=async()=>{
 if(!obj||loading)return status('Upload the original square fox portrait first.')
 const {width,height}=src.canvas
 if(Math.abs(width/height-1)>.02)return status('Choose the square fox portrait for this preset.')
 const {amber}=await import('./amber.js')
 remember();Object.assign(obj,amber(true,width,height));$('title').value=obj.name
 controls();selectPart(0);schedule()
}
$('fox').onclick=()=>preset(true);$('mini').onclick=()=>preset(false)
function clearCandidate(){candidate=null;$('pair').hidden=$('accept').hidden=true;$('aiStatus').textContent=''}
$('region').onchange=clearCandidate
$('removeArt').onclick=()=>{
 if(!obj||loading)return
 const part=$('region').value
 remember();if(obj.art)delete obj.art[part]
 syncFinish();clearCandidate();schedule()
}
$('generate').onclick=async()=>{
 if(!obj||loading)return status('Choose a portrait first.')
 clearCandidate()
 const log=s=>$('aiStatus').textContent=s
 if(!$('token').value)return log('Enter the access token for your own Vercel deployment. Local tools work without a token.')
 const target=obj,region=$('region').value,[l,r,m]=obj.points,d=r[0]-l[0]
 if(d<12||warnings(obj.points,obj.fit,src.canvas.width,src.canvas.height).length)return log('Correct the contours first.')
 const size=d*2.4,x=(l[0]+r[0])/2-size/2,y=(l[1]+r[1])/2-size*.42
 const c=surface(768,768),mask=surface(768,768),s=768/size
 c.drawImage(src.canvas,-x*s,-y*s,src.canvas.width*s,src.canvas.height*s)
 mask.fillStyle='white';mask.fillRect(0,0,768,768);mask.globalCompositeOperation='destination-out'
 mask.scale(s,s);mask.translate(-x,-y)
 for(const i of region==='eyes'?[0,1]:[2]){
  const o=outline(obj.points,obj.fit,i)
  mask.beginPath();mask.ellipse(...obj.points[i],o.w*.69,Math.max(o.h*.82,d*(i===2?.29:.13)),Math.atan(o.slope),0,Math.PI*2);mask.fill()
 }
 if(!confirm('Send the masked face crop for a paid AI edit?'))return
 const image=c.canvas.toDataURL()
 $('before').src=image;$('generate').disabled=true;log('Requesting artwork…')
 try{
  const res=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+$('token').value},body:JSON.stringify({region,image,mask:mask.canvas.toDataURL()})})
  const data=await res.json().catch(()=>({}))
  if(!res.ok||!data.image)throw Error(data.error||'The AI route needs a configured Vercel deployment.')
  if(target!==obj||region!==$('region').value)return
  $('after').src=data.image;await $('after').decode()
  candidate={image:await (await fetch(data.image)).blob(),x,y,size}
  $('pair').hidden=$('accept').hidden=false;log('Check alignment and shading. Generate again if the face moved.')
 }catch(e){log(e.message)}finally{$('generate').disabled=false}
}
$('accept').onclick=()=>{
 if(!candidate||!obj||loading)return
 const key=$('region').value
 remember();obj.art??={};obj.art[key]=candidate;clearCandidate()
 if(key==='eyes'){syncFinish();fixPose();held=0;$('openness').value=0;$('openness').oninput({target:$('openness')})}
 else $('test').children[1].click()
 $('aiStatus').textContent='Applied to '+key+'. Use local restores the procedural layer.'
 schedule()
}

$('irisGuide').onchange=draw

$('motionGain').onpointerdown=remember
$('motionGain').oninput=()=>{if(obj&&!loading){obj.fit.motionGain=+$('motionGain').value/100;audit();queueDraft()}}
for(const key of ['comfort','style'])$(key).onchange=()=>{
 if(!obj||loading)return
 remember();obj.fit[key]=$(key).value
 if(key==='comfort'){
  const value=$('comfort').value
  obj.fit.motionMode=['custom','expressive'].includes(value)?value:null
  if(obj.fit.motionMode)obj.fit.comfort='calm'
  $('motionAmount').hidden=value!=='custom'
 }
 if(blob&&!$('save').disabled){audit();queueDraft()}
 else schedule()
}
function showHint(){
 $('hint').hidden=false
 $('hint').textContent=['1 / 3　Tap the eye centre on the left','2 / 3　Tap the eye centre on the right','3 / 3　Tap the centre of the lips'][marks.length]
}
function cancelFit(){
 marks=null;$('hint').hidden=true;$('align').textContent='◎　3-point fit'
 $('parts').inert=false;draw()
}
$('align').onclick=()=>{
 if(!obj||loading)return
 if(marks)return cancelFit()
 selectPart(-1);marks=[];$('parts').inert=true
 $('align').textContent='Cancel fitting';showHint();draw();$('art').scrollIntoView({block:'nearest'})
}
function place(e){
 const {left,top}=svg.getBoundingClientRect(),{x,y,s}=transform
 const a=(e.clientX-left-x)/s,b=(e.clientY-top-y)/s
 if(a<0||a>=src.canvas.width||b<0||b>=src.canvas.height)return
 marks.push([a,b])
 if(marks.length<3){showHint();draw();return}
 try{
  const next=align(src,obj,marks)
  remember();Object.assign(obj,next);obj.info='3-point fit · Check lids and shoulders';obj.scan=null;reportFit()
  cancelFit();controls();selectPart(-1);$('focus').click();$('closeup').click();schedule()
 }catch(err){marks=[];draw();$('hint').textContent=err.message+' Try again.'}
}
$('compare').onclick=async()=>{
 const source=pkg
 try{
 const [base,layers,left,right]=await Promise.all(['base.png','sprites/sprites.json','sprites/eyes_closed_0.png','sprites/eyes_closed_1.png'].map(async path=>{
  const res=await fetch(source.assets[path])
  return path.endsWith('json')?res.json():createImageBitmap(await res.blob())
 }))
 if(source!==pkg)return
 const ratio=src.canvas.width/pkg.rig.image.width
 const [[x,y],[r,ry]]=obj.points,d=r-x,m=(x+r)/2,n=(y+ry)/2
 const c=$('comparison');c.width=1024;c.height=812
 const g=c.getContext('2d'),scale=1024/(2.1*d)
 for(let i=0;i<2;i++){
  g.save();g.beginPath();g.rect(0,406*i,1024,406);g.clip()
  g.translate(512,203+406*i);g.scale(scale,scale);g.translate(-m,-n)
  g.drawImage(src.canvas,0,0)
  if(i){
   g.scale(ratio,ratio);g.drawImage(base,0,0)
   g.drawImage(left,...layers.layers.eyes_closed_0);g.drawImage(right,...layers.layers.eyes_closed_1)
  }
  g.restore()
 }
 for(const bmp of [base,left,right])bmp.close()
 $('beforeFit').showModal()
 }catch(e){status('Rebuild this fit before comparing. '+e.message)}
}
$('dismiss').onclick=()=>$('beforeFit').close()
$('rehearse').onclick=async()=>{
 if(!readyPack)return
 const pack=readyPack
 try{const {rehearse}=await import('./rehearse.js');await rehearse(pack)}
 catch(err){status(err.message)}
}

$('profile').onchange=()=>{
 const spec={narrow:[.46,.145,.032,.27],soft:[.47,.213,.056,.30],round:[.5,.288,.069,.34],wide:[.54,.36,.085,.37]}[$('profile').value]
 $('profile').value=''
 if(!obj||loading||!spec)return
 remember()
 const [w,h,l,r]=spec
 Object.assign(obj.fit,{lw:w,rw:w,lh:h,rh:h,lash0:l,lash1:l,irisR0:r,irisR1:r,softLids:true})
 delete obj.fit.path0;delete obj.fit.path1
 controls();schedule()
}
$('outfit').onchange=()=>$('paint').textContent=$('outfit').files.length?'Generate outfit':'Generate portrait'
$('paint').onclick=async()=>{
 const show=text=>$('paintStatus').textContent=text
 const prompt=$('brief').value.trim(),token=$('token').value.trim(),outfit=$('outfit').files[0]
 if(!token)return show('Enter the private Studio token for your deployment. Do not enter an API key.')
 if(prompt.length<8)return show('Describe the artwork in at least 8 characters.')
 if(outfit&&(!src||loading))return show('Open a portrait before trying an outfit.')
 if(outfit&&outfit.size>25000000)return show('Use an outfit image under 25 MB.')
 $('paint').disabled=true;$('resultArt').hidden=true;show('Preparing request…')
 const encode=image=>{
  const k=Math.min(1,1180/Math.max(image.width,image.height))
  const c=surface(Math.round(image.width*k),Math.round(image.height*k))
  c.drawImage(image,0,0,c.canvas.width,c.canvas.height)
  return c.canvas.toDataURL('image/webp',.94)
 }
 try{
  const body={prompt}
  if(outfit){
   const img=await createImageBitmap(outfit)
   try{Object.assign(body,{edit:true,portrait:encode(src.canvas),garment:encode(img),pose:$('newPose').checked})}finally{img.close()}
  }
  const payload=JSON.stringify(body)
  if(payload.length>3900000)throw Error('Use a smaller outfit reference.')
  show('Generating artwork…')
  if(!confirm('Send this request for paid portrait generation?'))return
  const res=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:payload})
  const out=await res.json().catch(()=>({}))
  if(!res.ok||!out.image?.startsWith('data:image/webp;base64,'))throw Error(out.error||'This preview requires a configured generation server.')
  $('painting').src=$('getArt').href=out.image
  await $('painting').decode()
  $('resultArt').hidden=false;show('Check the face and crop. Save your current draft before switching.')
 }catch(e){show(e.message)}finally{$('paint').disabled=false}
}
$('useArt').onclick=async()=>{
 const art=await(await fetch($('painting').src)).blob()
 await begin(new File([art],'New portrait.webp',{type:'image/webp'}))
 selectWorkflow(0)
}
