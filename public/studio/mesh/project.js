// Editable local backups are deliberately separate from compact chatbot uploads.
import {makeZip} from '../export.js'
import {unpackAvatar} from './engine.js'
import {preferences} from './preferences.js'
const check=value=>{if(!value)throw Error('Invalid or unsupported Studio project.')}
const bytes=async blob=>new Uint8Array(await blob.arrayBuffer())
const allowed=['portrait','background','eyes','mouth']
function inspect(v,depth=0){
 check(depth<12)
 if(typeof v==='string')check(v.length<=256&&!/[<>]/.test(v))
 if(typeof v==='number')check(Number.isFinite(v)&&Math.abs(v)<=16384)
 if(v&&typeof v==='object'){
  for(const [key,value] of Object.entries(v)){
   check(!['constructor','__proto__','prototype'].includes(key))
   inspect(value,depth+1)
  }
 }
}
export async function backup(row){
 const {background,art,...data}=row.settings
 const files=[],images={}
 for(const key of allowed){
  const {image,...pose}=key==='portrait'?{image:row.image}:key==='background'?{image:background}:art?.[key]??{}
  if(!image)continue
  files.push([key,await bytes(image)])
  images[key]={type:image.type,...pose}
 }
 const json=JSON.stringify({version:1,name:row.name,data,images})
 check(new TextEncoder().encode(json).length<2000000)
 return makeZip([['project.json',json],...files])
}
export async function restore(file,decode){
 check(file.size>0&&file.size<=80000000)
 const archive=await bytes(file),files=unpackAvatar(archive)
 check(files['project.json']?.length<2000000&&Object.keys(files).every(k=>k==='project.json'||allowed.includes(k)))
 const canonical=await bytes(makeZip(Object.entries(files)))
 check(canonical.length===archive.length&&canonical.every((v,i)=>v===archive[i]))
 const {version,name,data,images}=JSON.parse(new TextDecoder().decode(files['project.json']))
 check(version===1&&typeof name==='string'&&name.length<=160&&images.portrait)
 inspect(data)
 const {points,fit,tracking,strokes,room,cut}=data
 const pair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
 check(Array.isArray(points)&&points.length===5&&points.every(pair))
 for(const k of ['lw','rw','lh','rh','mw','open'])check(Number.isFinite(fit[k])&&fit[k]>0&&fit[k]<=1.5)
 check(!fit.motion||Array.isArray(fit.motion)&&fit.motion.length<=16&&fit.motion.every(m=>Array.isArray(m)&&m.length===7&&typeof m[0]==='string'&&m.slice(1).every(Number.isFinite)))
 for(const eye of [fit.finish0,fit.finish1]){
  if(!eye)continue
  check(!eye.color||/^#[0-9a-f]{6}$/i.test(eye.color))
  if(eye.strokes)check(Array.isArray(eye.strokes)&&eye.strokes.length<=1000&&eye.strokes.every(d=>Number.isFinite(d.x)&&Number.isFinite(d.y)&&d.r>0&&d.r<=.2))
 }
 if(strokes)check(Array.isArray(strokes)&&strokes.every(s=>s.size>0&&Array.isArray(s.path)&&s.path.every(pair)))
 const settings={points,fit,tracking:preferences(tracking),strokes,room:!!room,cut:!!cut,art:{}}
 let image
 for(const key of allowed){
  if(!images[key])continue
  const {type,x,y,size,height}=images[key]
  check(files[key]?.length<=25000000)
  const blob=new Blob([files[key]],{type})
  const bitmap=await decode(blob);bitmap.close()
  if(key==='portrait')image=blob
  else if(key==='background')settings.background=blob
  else{
   check([x,y,size,height??size].every(n=>Number.isFinite(n)&&Math.abs(n)<=8192)&&size>0)
   settings.art[key]={image:blob,x,y,size,height}
  }
 }
 return {id:crypto.randomUUID(),name,image,settings}
}
