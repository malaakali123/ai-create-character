// Pigment, pearl highlights and a soft inner shadow that follow the drawn lip curves.
export function tideMouth(c,lip,r,B,d,key){
 const pos=(j,lower)=>lip(j,lower)
 const dot=(x,y,w,h,color)=>{
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,-.09,0,Math.PI*2);c.fill()
 }
 const glow=(x,y,w,h,a)=>{
  c.save();c.translate(x,y);c.scale(w,h)
  const g=c.createRadialGradient(0,0,.05,0,0,1)
  g.addColorStop(0,'rgba(218,85,98,'+a+')');g.addColorStop(1,'rgba(237,115,119,0)')
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 const contour=lower=>{
  c.beginPath()
  for(let j=0;j<=32;j++)c.lineTo(...pos(j,lower))
 }
 const bottom=pos(16,true)[1],top=pos(16,false)[1]
 const w=d*.005
 c.lineCap='round';c.lineJoin='round'
 glow(0,bottom+4*w,r*.87,8*w,.57)
 glow(0,top-1*w,r*.78,5*w,.35)
 if(B){
  contour(false)
  for(let j=32;j>=0;j--)c.lineTo(...pos(j,true))
  c.closePath()
  const interior=c.createLinearGradient(0,top,0,bottom)
  interior.addColorStop(0,'#50162c');interior.addColorStop(.54,'#942940');interior.addColorStop(1,'#da6271')
  c.fillStyle=interior;c.fill()
  c.save();c.clip()
  const tongue=c.createLinearGradient(0,bottom-B*.47,0,bottom)
  tongue.addColorStop(0,'#ed8893');tongue.addColorStop(1,'#f59a99')
  dot(0,bottom+B*.12,r*.73,B*.54,tongue)
  if(key!=='u'&&key!=='o'){
   const tooth=c.createLinearGradient(0,top,0,top+B*.2)
   tooth.addColorStop(0,'#d58d96');tooth.addColorStop(1,'#ffeae4')
   c.fillStyle=tooth;c.beginPath()
   for(let j=3;j<=29;j++){
    const [x,y]=pos(j,false)
    c.lineTo(x,y+Math.min(B*.19,4*w)*Math.sin(Math.PI*(j-3)/26)**.6)
   }
   c.lineTo(.86*r,top-B-12*w);c.lineTo(-.86*r,top-B-12*w);c.closePath();c.fill()
  }
  c.restore()
  contour(true);c.strokeStyle='#bb5863';c.lineWidth=w*.72;c.stroke()
 }
 contour(false)
 c.strokeStyle=B?'#86313b':'#9d383d';c.lineWidth=w*1.36;c.stroke()
 for(const j of [0,32])dot(...pos(j,false),1.6*w,1.07*w,'#822631')
 dot(-.074*r,bottom+3.9*w,r*.084,.64*w,'#fff3e9ce')
 dot(.09*r,bottom+3.6*w,r*.046,.53*w,'#fff6ee')
}
