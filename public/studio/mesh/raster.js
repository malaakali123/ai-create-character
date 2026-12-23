// Read dimensions before assigning memory to a decoded canvas.
export async function checkRaster(file,edge=8192,pixels=24000000){
 const fail=()=>{throw Error('Choose a valid still PNG, JPEG or WebP with a supported size.')}
 if(!file?.size||file.size>25000000)fail()
 const bytes=new Uint8Array(await file.slice(0,1048576).arrayBuffer()),v=new DataView(bytes.buffer)
 if(bytes.length<30)fail()
 let w,h
 if(file.type==='image/png'&&v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a&&v.getUint32(12)===0x49484452){
  w=v.getUint32(16);h=v.getUint32(20)
 }else if(file.type==='image/jpeg'&&v.getUint16(0)===0xffd8){
  for(let j=2;j+9<bytes.length;){
   if(bytes[j++]!==255)fail()
   while(bytes[j]===255)j++
   const marker=bytes[j++]
   if(marker===0xda||marker===0xd9||j+7>=bytes.length)fail()
   const length=v.getUint16(j)
   if(length<2)fail()
   if(marker>=0xc0&&marker<=0xcf&&![0xc4,0xc8,0xcc].includes(marker)){
    h=v.getUint16(j+3);w=v.getUint16(j+5);break
   }
   j+=length
  }
 }else if(file.type==='image/webp'&&v.getUint32(0)===0x52494646&&v.getUint32(8)===0x57454250){
  const kind=v.getUint32(12)
  if(kind===0x56503820){w=v.getUint16(26,true)&16383;h=v.getUint16(28,true)&16383}
  if(kind===0x5650384c){const bits=v.getUint32(21,true);w=1+(bits&16383);h=1+((bits>>>14)&16383)}
  if(kind===0x56503858&&!(bytes[20]&2)){w=1+(v.getUint32(24,true)&0xffffff);h=1+(v.getUint32(26,true)>>>8)}
 }
 if(!w||!h)fail()
 if(w>edge||h>edge||w*h>pixels)throw Error('Image exceeds '+edge+' px per side or '+pixels/1e6+' megapixels.')
 return [w,h]
}
