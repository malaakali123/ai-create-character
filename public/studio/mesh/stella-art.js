// Only the two local lid sprites and speech poses are drawn. Reference dimensions 1086 × 1448.
export function giftLid(c,original,i,u,v,x0,w,sample,open,type){
 const s=original.canvas.width/1086,dir=i?1:-1
 c.save();c.translate(-u,-v)
 const line=(z,lower=false)=>{
  const x=x0+w*z,[a,b]=sample(x),k=4*z*(1-z)
  const end=sample(x0)[0]*(1-z)+sample(x0+w)[0]*z
  const closed=end+(type==='smile'?-15:10)*s*k
  const mood=(type==='angry'?1:type==='sad'?-1:0)*dir*(z-.5)*s*k*26
  return [x,closed*(1-open)+(lower?b:a+mood)*open]
 }
 const path=(bottom,extend=0)=>{
  for(let j=0;j<=64;j++){
   const z=bottom?1-j/64:j/64,x=x0+w*z
   c.lineTo(x,sample(x)[+bottom]+extend*s)
  }
 }
 // Broad feather around the painted lashes, narrow falloff along the cheek.
 const tone=c.createLinearGradient(x0,0,x0+w,0)
 ;(i?['#fbe2e3','#f8dcdc','#e6b9b9']:['#d8aaae','#f5d4d5','#fce4e4']).forEach((v,j)=>tone.addColorStop(j/2,v))
 c.fillStyle=tone
 for(let j=0;j<14;j++){
  const d=j*s*.65
  c.globalAlpha=1/(j+1);c.beginPath()
  c.moveTo(x0-d,sample(x0)[0]-d)
  path(false,-11-j*.62);c.lineTo(x0+w+d,sample(x0+w)[0]-d)
  path(true,3+j*.56);c.closePath();c.fill()
 }
 c.globalAlpha=1
 c.save();c.beginPath()
 for(let j=0;j<=64;j++)c.lineTo(...line(j/64))
 for(let j=64;j>=0;j--)c.lineTo(...line(j/64,true))
 c.closePath();c.clip();c.drawImage(original.canvas,0,0);c.restore()
 function stroke(dy,thick,color){
  c.fillStyle=color;c.beginPath()
  for(let j=0;j<=64;j++){
   const z=j/64,[x,y]=line(z),arc=Math.sin(z*Math.PI)**.59
   c.lineTo(x,y+(dy-thick*(.72+.65*(i?z:1-z)))*s*arc)
  }
  for(let j=64;j>=0;j--){const z=j/64,[x,y]=line(z);c.lineTo(x,y+dy*s*Math.sin(z*Math.PI)**.59)}
  c.closePath();c.fill()
 }
 stroke(-6-open*4,5,'#ae53661a');stroke(-10-open*5,1.25,'#a74c5255')
 stroke(1,5.1+open*4,'#573039');stroke(-.45,2.2+open*3,'#38212e')
 for(let j=0;j<4;j++){
  const t=.04+j*.057,[x,y]=line(i?1-t:t),dx=dir*s*(15-j*2)
  c.fillStyle='#4d2833';c.beginPath();c.moveTo(x-dir*5*s,y)
  c.quadraticCurveTo(x+dx*.5,y-2*s,x+dx,y-(7+open*5-j)*s)
  c.quadraticCurveTo(x+dx*.45,y-4*s,x-dir*5*s,y-4*s);c.fill()
 }
 // Preserve the fine silver strands that run over the upper lash line.
 c.save();c.scale(s,s);c.beginPath()
 for(const [x,y,a,b,r,t] of (i?[[651,298,648,319,648,336],[674,294,685,315,693,363],[703,303,710,339,695,370]]:[[430,390,431,433,421,466],[450,376,453,407,437,443],[483,356,497,384,478,404]])){
  c.moveTo(x,y);c.quadraticCurveTo(a,b,r,t);c.quadraticCurveTo(a+3,b,x+1,y)
 }
 c.clip();c.fillStyle='#c7aab6';c.fillRect(400,294,340,180);c.globalAlpha=.45;c.drawImage(original.canvas,0,0,1086,1448);c.restore();c.restore()
}
export function giftMouth(c,original,u,v,mx,my,key,width,height,d){
 const s=d/182
 c.save();c.resetTransform();c.clearRect(0,0,c.canvas.width,c.canvas.height)
 c.translate(mx-u,my-v);c.scale(s,s)
 const col=c.createLinearGradient(-18,-16,16,17)
 col.addColorStop(0,'#fee6e4');col.addColorStop(1,'#f9ddda')
 c.fillStyle=col
 for(let j=0;j<9;j++){c.globalAlpha=1/(j+1);c.beginPath();c.ellipse(0,0,23+j,38+j,.42,0,7);c.fill()}
 c.globalAlpha=1
 if(height){
  const w=key==='u'?.78:key==='o'?.91:width
  c.rotate(-.46);c.scale(w,Math.max(.31,height));c.rotate(.46)
  c.beginPath();c.ellipse(0,0,15,17,0,0,7);c.clip()
  c.drawImage(original.canvas,-627,-459,1086,1448)
 }else{
  c.rotate(-.4);c.fillStyle='#973f47';const k=key==='sad'||key==='angry'?-5:key==='shy'?4:7
  c.beginPath();c.moveTo(-14,0);c.quadraticCurveTo(0,k,14,-1);c.quadraticCurveTo(0,k+3,-14,0);c.fill()
 }
 c.restore()
}
