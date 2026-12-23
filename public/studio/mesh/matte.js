// A non-destructive matte. Strokes use source pixel coordinates, never display pixels.
const canvas=(w,h)=>{
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c.getContext('2d',{willReadFrequently:true})
}
function paint(g,stroke,start=0){
 const {keep,size,path}=stroke
 if(!path?.length)return
 g.save()
 g.globalCompositeOperation=keep?'source-over':'destination-out'
 g.fillStyle=g.strokeStyle='#fff'
 g.lineWidth=size;g.lineCap=g.lineJoin='round'
 g.beginPath()
 if(path.length===1){g.arc(...path[0],size/2,0,Math.PI*2);g.fill()}
 else{
  g.moveTo(...path[start])
  for(let i=start+1;i<path.length;i++)g.lineTo(...path[i])
  g.stroke()
 }
 g.restore()
}
function makeMask(w,h,mask,strokes,protect){
 const g=canvas(w,h),image=g.createImageData(w,h)
 for(let k=0;k<w*h;k++)image.data[k*4+3]=(204-mask[k])*2
 g.putImageData(image,0,0)
 // Hair segmentation treats the sky-lit inner fur as background. Keep the
 // hand-traced ear interiors for this composition. Brush edits always win.
 if(protect===true){
  g.save();g.scale(w/1080,h/1080);g.fillStyle='#fff'
  g.beginPath();g.moveTo(355,3)
  g.bezierCurveTo(321,49,289,134,284,213)
  g.lineTo(290,265);g.lineTo(368,288);g.lineTo(520,128)
  g.bezierCurveTo(478,85,416,37,355,3);g.closePath();g.fill()
  g.beginPath();g.moveTo(887,7)
  g.bezierCurveTo(910,66,931,180,901,270)
  g.lineTo(836,301);g.lineTo(687,136)
  g.bezierCurveTo(750,83,819,36,887,7);g.closePath();g.fill()
  // Ambiguous highlights in the face, headband, cuffs and skirt should
  // never create holes inside the foreground. Keep these paths inset.
  g.beginPath()
  g.moveTo(306,350)
  g.bezierCurveTo(370,190,435,94,592,99)
  g.bezierCurveTo(731,92,843,212,887,357)
  g.bezierCurveTo(922,466,846,589,885,670)
  g.lineTo(939,816);g.lineTo(926,931);g.lineTo(819,1012)
  g.lineTo(675,1014);g.lineTo(564,1004);g.lineTo(454,1024)
  g.lineTo(332,1008);g.lineTo(245,942);g.lineTo(272,732)
  g.bezierCurveTo(312,633,268,465,306,350)
  g.closePath();g.fill()
  g.beginPath();g.moveTo(242,348)
  g.bezierCurveTo(99,350,7,425,8,555)
  g.bezierCurveTo(9,650,52,703,112,727)
  g.lineTo(284,547);g.closePath();g.fill()
  g.restore()
 }else if(protect?.length){
  const [[lx,ly],[rx,ry],[mx,my]]=protect
  const d=Math.hypot(rx-lx,ry-ly),cy=(ly+ry)/2
  g.save();g.fillStyle='#fff';g.beginPath()
  g.ellipse((lx+rx+mx)/3,cy+(my-cy)*.21,d*.93,Math.max(d*.62,(my-cy)*.93),Math.atan2(ry-ly,rx-lx),0,Math.PI*2)
  g.fill();g.restore()
 }
 for(const stroke of strokes)paint(g,stroke)
 return g
}
export function cutArtwork(g,src,mask,strokes=[],protect=false){
 const m=makeMask(src.canvas.width,src.canvas.height,mask,strokes,protect)
 g.save()
 g.globalCompositeOperation='destination-in'
 g.drawImage(m.canvas,0,0,g.canvas.width,g.canvas.height)
 g.restore()
}
export function editMask(src,obj,apply){
 const $=id=>document.getElementById(id)
 const {width:w,height:h}=src.canvas
 const history=structuredClone(obj.strokes||[])
 const dialog=$('matte'),c=$('matteView')
 c.width=w;c.height=h
 const g=c.getContext('2d')
 let brush,keep=true,m,frame
 const render=()=>{
  frame=null
  g.globalCompositeOperation='copy';g.drawImage(src.canvas,0,0)
  g.globalCompositeOperation='destination-in';g.drawImage(m.canvas,0,0)
  g.globalCompositeOperation='source-over'
  if($('ghost').checked){g.globalAlpha=.23;g.drawImage(src.canvas,0,0);g.globalAlpha=1}
  $('strokeUndo').disabled=!history.length
 }
 function reset(){m=makeMask(w,h,obj.mask,history,obj.fit.sunlit||obj.points);render()}
 function mode(value){
  keep=value
  $('keep').setAttribute('aria-pressed',value);$('erase').setAttribute('aria-pressed',!value)
 }
 $('keep').onclick=()=>mode(true);$('erase').onclick=()=>mode(false)
 $('ghost').checked=true;$('ghost').onchange=render
 $('strokeUndo').onclick=()=>{history.pop();reset()}
 $('strokeReset').onclick=()=>{history.length=0;reset()}
 function add(e){
  if(!brush||brush.id!==e.pointerId)return
  const rect=c.getBoundingClientRect()
  const p=[(e.clientX-rect.left)*w/rect.width,(e.clientY-rect.top)*h/rect.height]
  const prev=brush.path.at(-1)
  if(prev&&Math.hypot(p[0]-prev[0],p[1]-prev[1])<.8)return
  brush.path.push(p)
  paint(m,brush,Math.max(0,brush.path.length-2))
  if(!frame)frame=requestAnimationFrame(render)
 }
 c.onpointerdown=e=>{
  if(brush||e.button!==0)return
  c.setPointerCapture(e.pointerId)
  brush={id:e.pointerId,path:[],keep,size:+$('brush').value*Math.min(w,h)/100}
  history.push(brush);add(e)
 }
 c.onpointermove=add
 c.onlostpointercapture=c.onpointercancel=()=>brush=null
 $('matteCancel').onclick=()=>dialog.close()
 $('matteApply').onclick=()=>{dialog.close();apply(history)}
 dialog.onclose=()=>{cancelAnimationFrame(frame);c.width=c.height=1;c.onpointerdown=c.onpointermove=null}
 mode(true);reset();dialog.showModal()
}
