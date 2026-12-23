// Multi-scale LBP cascade over integral luminance images. No pixel data leaves this worker.
export function proposals(image,cascade){
 const groups=[],size=Math.max(image.width,image.height)
 const canvas=new OffscreenCanvas(1,1),ctx=canvas.getContext('2d',{willReadFrequently:true})
 for(let k=Math.min(1,530/size);k*Math.min(image.width,image.height)>=26;k/=1.115){
  const w=canvas.width=Math.round(image.width*k),h=canvas.height=Math.round(image.height*k),stride=w+1
  ctx.fillStyle='#888';ctx.fillRect(0,0,w,h);ctx.drawImage(image,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h).data
  const integral=new Int32Array((w+1)*(h+1))
  for(let y=0,j=0;y<h;y++){
   let sum=0
   for(let x=0;x<w;x++,j+=4){
    sum+=pixels[j]+2*pixels[j+1]+pixels[j+2]
    integral[(y+1)*stride+x+1]=sum+integral[y*stride+x+1]
   }
  }
  function block(i,a,b){return integral[i]+integral[i+a+b]-integral[i+a]-integral[i+b]}
  function pass(offset){
   for(let s=0;s<cascade.length;s++){
    const stage=cascade[s],nodes=stage[1]
    let total=0
    for(let j=0;j<nodes.length;j++){
     const n=nodes[j],a=n[2],b=n[3]*stride,p=offset+n[0]+stride*n[1],m=block(p+a+b,a,b)
     const bits=((block(p,a,b)>=m)<<7)|((block(p+a,a,b)>=m)<<6)|((block(p+2*a,a,b)>=m)<<5)|
      ((block(p+b+2*a,a,b)>=m)<<4)|((block(p+2*b+2*a,a,b)>=m)<<3)|((block(p+2*b+a,a,b)>=m)<<2)|
      ((block(p+2*b,a,b)>=m)<<1)|(block(p+b,a,b)>=m)
     total+=n[6+(bits>>>5)]&(1<<(bits&31))?n[4]:n[5]
    }
    if(total<stage[0])return false
   }
   return true
  }
  for(let y=0;y<=h-24;y+=w>240?2:1)for(let x=0;x<=w-24;x+=w>240?2:1){
   if(!pass(y*stride+x))continue
   const cx=(x+12)/k,cy=(y+12)/k,d=24/k
   let g=groups.find(o=>Math.hypot(o.x-cx,o.y-cy)<d*.23&&o.d>.57*d)
   if(!g){g={x:cx,y:cy,d,n:0};groups.push(g)}
   g.n++;g.x+=(cx-g.x)/g.n;g.y+=(cy-g.y)/g.n;g.d+=(d-g.d)/g.n
  }
 }
 return groups.sort((a,b)=>b.n-a.n).slice(0,5)
}
