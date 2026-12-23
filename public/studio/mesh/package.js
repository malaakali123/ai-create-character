// The compact upload format uses stored entries in a fixed order. Never extract
// an untrusted filename or import scripts supplied by a character.
import {preferences} from './preferences.js'
import {makeZip} from '../export.js'
import {unpackAvatar,validateAvatarFiles} from './engine.js'

// Validate texture dimensions before a browser can hand them to an image decoder.
function validateLayers(data){
 const files=unpackAvatar(data)
 let pixels=0
 for(const [path,bytes] of Object.entries(files)){
  if(!/^(avatar\.json|rig\.json|source\.png|thumbnail\.png|built\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:png|json))$/.test(path))fail('Unsupported avatar asset')
  if(!path.endsWith('.png'))continue
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  if(bytes.length<33||view.getUint32(0)!==0x89504e47||view.getUint32(4)!==0x0d0a1a0a||view.getUint32(8)!==13||view.getUint32(12)!==0x49484452)fail('Invalid PNG layer')
  const w=view.getUint32(16),h=view.getUint32(20)
  if(!w||!h||w>4096||h>4096)fail('Layer dimensions out of range')
  pixels+=w*h
 }
 if(pixels>40000000)fail('Layer pixel budget exceeded')
 const issues=validateAvatarFiles(files)
 if(issues.length)fail(issues[0])
 const {mesh,image}=JSON.parse(new TextDecoder().decode(files['rig.json']))
 if(image.width>4096||image.height>4096||mesh.baseCell<5||mesh.fine.cell<2||mesh.fine.x1>image.width||mesh.fine.y1>image.height)fail('Rig exceeds supported complexity')
}
function validateRoom(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
 if(bytes.length<30||v.getUint32(4,true)+8!==bytes.length)fail('Invalid background')
 const type=v.getUint32(12)
 let w,h
 if(type===0x56503820){
  w=v.getUint16(26,true)&16383;h=v.getUint16(28,true)&16383
 }else if(type===0x5650384c){
  const bits=v.getUint32(21,true);w=1+(bits&16383);h=1+((bits>>>14)&16383)
 }else if(type===0x56503858&&!(bytes[20]&2)){
  w=1+(v.getUint32(24,true)&0xffffff);h=1+(v.getUint32(26,true)>>>8)
 }
 if(!w||!h||w>4096||h>4096)fail('Invalid or oversized background')
}
export const format='tsukinagi.mesh.v1'
const fail=message=>{throw Error(message)}
export async function readCharacter(input){
 let blob=input
 if(typeof input==='string'||input instanceof URL){
  const res=await fetch(input,{credentials:'same-origin'})
  if(!res.ok)fail('Character download failed ('+res.status+')')
  if(+res.headers.get('Content-Length')>4000000)fail('ZIP exceeds 4 MB')
  const stream=res.body?.getReader()
  if(!stream)fail('No character data')
  const chunks=[];let length=0
  for(;;){
   const {value,done}=await stream.read()
   if(done)break
   length+=value.byteLength
   if(length>4000000){await stream.cancel();fail('ZIP exceeds 4 MB')}
   chunks.push(value)
  }
  blob=new Blob(chunks)
 }
 if(!(blob instanceof Blob)||!blob.size||blob.size>4000000)fail('Choose a compact chatbot ZIP up to 4 MB.')
 const bin=new Uint8Array(await blob.arrayBuffer()),v=new DataView(bin.buffer)
 const text=new TextDecoder('utf-8',{fatal:true}),files=[]
 let pos=0
 function entry(name,max){
  if(pos+30>bin.length||v.getUint32(pos,true)!==0x04034b50||v.getUint16(pos+8,true)!==0)fail('Use Chatbot ZIP from Mesh Live. Standalone ZIPs are not supported.')
  const len=v.getUint32(pos+18,true),off=pos+30+v.getUint16(pos+26,true)
  if(text.decode(bin.subarray(pos+30,off))!==name||len>max||!len||off+len>bin.length)fail('Unexpected file or size. Expected '+name)
  const bytes=bin.subarray(off,off+len);files.push([name,bytes]);pos=off+len;return bytes
 }
 const manifest=JSON.parse(text.decode(entry('manifest.json',32768)))
 if(manifest?.format!==format)fail('Unsupported character format')
 const a=manifest.settings
 if(!a||typeof a.name!=='string'||a.name.length>160)fail('Invalid character metadata')
 const cfg={...preferences(a),name:a.name,bundled:true,hasVoice:false}
 for(const name of ['eyesOnly','pinShoulders','accents','indicator','blink','lips','follow','interactive','tapLoop','autoplay','hasRoom','created','custom','pageFollow'])if(typeof a[name]==='boolean')cfg[name]=a[name]
 if(['calm','reduced','still'].includes(a.comfort))cfg.comfort=a.comfort
 for(const [key,min,max] of [['gazeLeft',0,100],['gazeRight',0,100],['gazeUp',0,100],['gazeDown',0,100],['deadZone',0,20],['gazeDrift',0,100],['rangeX',0,2],['rangeY',0,2],['response',.25,2],['sensitivity',.25,3],['returnAfter',0,8],['shoulderGuard',0,1],['tears',0,1],['flush',0,1],['zoom',.6,3.6],['x',-.8,.8],['y',-.8,.8],['physics',0,2],['breath',0,2],['energy',0,2],['gain',0,2],['wind',0,2],['light',0,1]])if(Number.isFinite(a[key]))cfg[key]=Math.min(max,Math.max(min,a[key]))
 for(const [key,list] of Object.entries({scene:['Morning','Sunset','Twilight','Midnight','Clear'],weather:['Stars','Rain','Snow','Off'],personality:['Friendly','Serious','Shy','Calm','Playful','Energetic']})){
  if(!list.includes(a[key]))fail('Invalid '+key)
  cfg[key]=a[key]
 }
 if(!cfg.hasRoom)cfg.scene='Clear'
 cfg.skip=Array.isArray(a.skip)?a.skip.filter(k=>typeof k==='string'&&k.length<30).slice(0,50):[]
 if(Array.isArray(a.zones)){
  if(a.zones.length>16)fail('Too many motion zones')
  cfg.zones=a.zones.map(z=>{
   if(typeof z.name!=='string'||z.name.length>64||!['cx','cy','rx','ry','dx','dy','power'].every(k=>Number.isFinite(z[k])&&Math.abs(z[k])<=16384)||z.rx<=0||z.ry<=0||Math.abs(z.power)>2)fail('Invalid motion zone')
   return {name:z.name,cx:z.cx,cy:z.cy,rx:z.rx,ry:z.ry,dx:z.dx,dy:z.dy,power:z.power}
  })
 }
 const avatar=entry('avatar.mavatar',4000000)
 if(avatar[0]!==80||avatar[1]!==75)fail('Missing mesh archive')
 const room=cfg.hasRoom?entry('room.webp',4000000):null
 if(room&&(text.decode(room.slice(0,4))!=='RIFF'||text.decode(room.slice(8,12))!=='WEBP'))fail('Invalid room image')
 const canonical=new Uint8Array(await makeZip(files).arrayBuffer())
 if(bin.length!==canonical.length||!bin.every((b,i)=>b===canonical[i]))fail('Archive modified, corrupted or contains extra files')
 validateLayers(avatar)
 if(room)validateRoom(room)
 return {cfg,avatar:avatar.slice().buffer,room:room?new Blob([room],{type:'image/webp'}):null}
}
