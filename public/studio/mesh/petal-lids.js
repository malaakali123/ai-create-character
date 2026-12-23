// Hand registered lash and lower-lid curves in Petal's untrimmed art.
// A single texture is used for the closed drawing, never for the whole face.
const profiles=[
 {rect:[488,425,154,128],start:500,
  top:[513,511,507,498,484,474,467,463,461,461,463,467,475,483],
  tips:[503,487,469,462,451,443,441,439,442,440,443,447,457,470],
  seam:[513,517,516,516,515,514,513,511,508,503,499,496,495,495],
  low:[513,517,520,525,532,535,535,531,525,520,516,513,509,495],
  area:'M497 515 Q501 494 509 476 L523 455 L544 442 Q581 423 605 440 L626 469 Q643 504 616 524 L560 543 Q511 541 497 515Z'},
 {rect:[696,365,160,134],start:710,
  top:[455,442,429,418,412,408,407,408,410,414,421,424,421,416],
  tips:[429,414,397,387,385,381,377,382,375,383,386,395,406,411],
  seam:[476,474,470,465,464,462,460,457,453,449,445,441,437,433],
  low:[460,463,473,477,475,473,471,469,468,462,453,442,431,416],
  area:'M709 431 Q718 395 746 386 L773 379 L803 375 Q827 393 845 414 L827 438 L811 463 Q789 486 743 485 L716 480Z'}
]
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
function curve(a,x){
 const t=clamp(x/(a.length-1))*(a.length-1),j=Math.min(a.length-2,Math.floor(t)),s=t-j
 const l=a[j],r=a[j+1]
 return l+(r-l)*smooth(s)+.5*s*(1-s)*((1-s)*(r-(a[j-1]??l))-s*((a[j+2]??r)-l))
}
let art
export async function preparePetal(src){
 if(src.petalClosed)return
 art??=fetch(new URL('../assets/petal-closed.png',import.meta.url)).then(r=>r.blob()).then(create=>createImageBitmap(create)).catch(e=>{art=null;throw e})
 src.petalClosed=await art
}
const sequence={seven:.875,wide:.75,five:.625,half:.5,three:.375,quarter:.25,eighth:.125,closed:0,smile:0,sad:.68,angry:.72}
export function paintPetalLids({i,original,surface,sprites,add,only,f,o,scale}){
 const profile=profiles[i],sx=original.canvas.width/1230,sy=original.canvas.height/1278
 const rect=profile.rect.map((n,k)=>Math.round(n*(k%2?sy:sx)))
 const [u,v,w,h]=rect,closed=surface(w,h),mask=surface(w,h)
 closed.drawImage(original.petalClosed,-u,-v,1230*sx,1278*sy)
 mask.setTransform(sx,0,0,sy,-u,-v)
 mask.filter='blur('+Math.max(.7,1.95*sx)+'px)'
 mask.fill(new Path2D(profile.area))
 const alpha=mask.getImageData(0,0,w,h).data
 const base=original.getImageData(u,v,w,h).data,shut=closed.getImageData(0,0,w,h).data
 const clampY=y=>Math.min(h-1.001,Math.max(0,y*sy-v-.5))
 for(const [pose,openness] of Object.entries(sequence)){
  if(only&&only!==pose)continue
  const c=surface(w,h),frame=c.createImageData(w,h),out=frame.data
  for(let j=0;j<w;j++){
   const x=(u+j+.5)/sx,t=(x-profile.start)/10
   const q=clamp((x-(i?719:526))/(i?96:98)),arc=4*q*(1-q),inner=i?1-q:q
   const up=curve(profile.top,t),lo=curve(profile.low,t)
   const inkDepth=Math.max(11,up-curve(profile.tips,t))
   const shift=((f['shut'+i]??.73)-.73)*34*arc
   const seam=curve(profile.seam,t)+shift-(pose==='smile'?12*arc:0)
   const aperture=o.at(x*sx/scale)
   const thickness=(f['lash'+i]-.077)*80
   const emotion=(pose==='angry'?1:pose==='sad'?-1:0)*(inner-.5)*27
   const weight=smooth((x-(i?710:505))/19)*smooth(((i?837:633)-x)/22)
   const edge=up+weight*openness*(Math.max(-5,Math.min(5,aperture[0]*scale/sy-up))+emotion)
   const U=seam+(edge-seam)*openness,L=Math.max(U,seam+(lo-seam)*openness)
   for(let k=0;k<h;k++){
    const p=(k*w+j)*4,y=(v+k+.5)/sy
    if(!alpha[p+3])continue
    let sourceY=y,paintY=y,blend=0,shade=1
    if(!openness){
     blend=1;paintY=y+(curve(profile.seam,t)-seam)*smooth((40-Math.abs(y-seam))/22)
    }else if(y<=U+1){
     // Sweep the original ink down over an unmoving iris. The painted upper lid
     // appears behind the moving lashes. Neither cheek nor iris is stretched.
     const dist=U-y,lift=U-up
     sourceY=up-dist/(1+thickness/18)
     paintY=y+(curve(profile.seam,t)-U)*smooth((55-dist)/39)
     // Keep the fine dark tips at the outer corners. Each column has its
     // own ink depth so no part of the resting lash remains as a grey echo.
     const band=inkDepth*(1+thickness/18)
     const ry=clampY(sourceY),g0=(Math.floor(ry)*w+j)*4+1
     const green=base[g0]*(1-ry%1)+base[g0+4*w]*(ry%1)
     const ink=(1-smooth((green-52)/96))*(1-smooth((dist-band+5)/6))*(1-smooth((dist-18)/8))
     const skin=smooth((dist-12-thickness)/8)*(1-ink)
     blend=skin*smooth((lift+.2)/5)
     sourceY+=(y-sourceY)*smooth((dist-band)/9)
    }else if(y<L){
     shade=1
    }else{
     sourceY=y+(lo-L)*smooth((30-(y-L))/25)
    }
    const a=clampY(sourceY),b=clampY(paintY),a0=(Math.floor(a)*w+j)*4,b0=(Math.floor(b)*w+j)*4
    for(let ch=0;ch<3;ch++){
     const m=base[a0+ch]+(base[a0+4*w+ch]-base[a0+ch])*(a%1)
     const n=shut[b0+ch]+(shut[b0+4*w+ch]-shut[b0+ch])*(b%1)
     out[p+ch]=(m+(n-m)*blend)*shade
    }
    // A true aperture lets the moving iris show through without
    // comparing iris colors with the dark ink of the moving lashes.
    const gap=openness?smooth((y-U+1)/2)*smooth((L+1-y)/2):0
    out[p+3]=Math.round(alpha[p+3]*(1-gap))
   }
  }
  c.putImageData(frame,0,0)
  const key='eyes_'+pose+'_'+i
  sprites.layers[key]=rect;add('sprites/'+key,c)
 }
}
