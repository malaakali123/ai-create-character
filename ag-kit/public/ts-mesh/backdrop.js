// Only decoded, re-encoded raster images enter the character package.
async function encode(source,budget=1800000){
 if(!['image/png','image/jpeg','image/webp'].includes(source.type)||source.size>25000000)throw Error('Choose a PNG, JPG or WebP up to 25 MB.')
 const image=await createImageBitmap(source).catch(()=>{throw Error('Could not decode this image.')})
 const canvas=document.createElement('canvas')
 try{
  const edge=Math.max(image.width,image.height)
  if(edge>12000||image.width*image.height>45000000)throw Error('Choose an image under 45 megapixels and 12,000 px per side.')
  if(budget<1000)throw Error('No space for a background. Try transparent export.')
  const ctx=canvas.getContext('2d')
  let width=Math.min(edge,2560)
  for(let i=0;i<7;i++){
   canvas.width=Math.max(1,Math.round(image.width*width/edge))
   canvas.height=Math.max(1,Math.round(image.height*width/edge))
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(image,0,0,canvas.width,canvas.height)
   const out=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',[.96,.90,.84,.84,.8,.78,.76][i]))
   if(out?.type!=='image/webp')throw Error('Use a browser with WebP encoding, such as Chrome.')
   if(out.size<=budget)return out
   if(i>=2)width=Math.min(width*.85,width*Math.sqrt(budget/out.size)*.97)
   if(width<Math.min(480,edge))break
  }
  throw Error('Background too detailed for the remaining space. Choose a simpler image or turn off the background.')
 }finally{image.close();canvas.width=canvas.height=1}
}
export async function roomBytes(custom,budget=Infinity){
 let blob=custom
 if(!blob){
  const r=await fetch('room.webp')
  if(!r.ok)throw Error('Library background unavailable.')
  blob=await r.blob()
 }
 if(blob.size>budget)blob=await encode(blob,budget)
 return new Uint8Array(await blob.arrayBuffer())
}
export function backgroundPicker(host,changed,pending){
 host.innerHTML='<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="primary" id="uploadBg">Upload background</button><button type="button" id="libraryBg">Library</button><input hidden id="bgInput" type="file" accept="image/png,image/jpeg,image/webp"></div><small role="status" style="display:block;margin:8px 0 14px;color:#cfbfeb;overflow-wrap:anywhere"></small>'
 const [choose,reset]=host.querySelectorAll('button'),input=host.querySelector('input'),status=host.querySelector('small')
 let url='',job=0
 const set=(blob,label='Custom background')=>{
  ++job
  if(url)URL.revokeObjectURL(url)
  url=blob?URL.createObjectURL(blob):''
  status.textContent=blob?label+' · '+Math.ceil(blob.size/1000)+' KB':'Library room · PNG, JPG or WebP up to 25 MB'
  reset.disabled=!blob
  return url||'room.webp'
 }
 choose.onclick=()=>input.click()
 reset.onclick=()=>changed(null,set(null))
 input.onchange=async()=>{
  const file=input.files[0];input.value=''
  if(!file)return
  const id=++job
  choose.disabled=reset.disabled=true;pending(true);status.textContent='Preparing background…'
  try{
   const blob=await encode(file)
   if(id===job)changed(blob,set(blob,file.name))
  }catch(e){if(id===job)status.textContent=e.message}
  finally{choose.disabled=false;reset.disabled=!url;pending(false)}
 }
 return set
}
