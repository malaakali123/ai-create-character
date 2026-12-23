// Framework-independent write handler. Call from the authenticated admin route.
// The repository must enforce tenant + character + version in ONE UPDATE.
import {preferences,switches,bounds,choices} from '../public/ts-mesh/preferences.js'
const known=new Set([...Object.keys(switches),...Object.keys(bounds),...Object.keys(choices),'skip','disabledMoves'])
export function cleanControls(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid settings')
 const out=preferences(input)
 for(const [k,v] of Object.entries(input)){
  if(!known.has(k)||!Object.hasOwn(out,k))throw Error('Unknown or invalid field')
  if(k==='skip'||k==='disabledMoves'){
   if(v.length>50||v.some(n=>typeof n!=='string'||n==='Neutral'||!/^[A-Za-z][A-Za-z ]{0,29}$/.test(n)))throw Error('Invalid move')
  }else if(out[k]!==v)throw Error('Out of bounds')
 }
 delete out.pageFollow
 return out
}
export async function saveControls(request,id,{authorize,write}){
 // authorize must check session, role, tenant, object access, CSRF/origin and rate limits.
 const admin=await authorize(request,id)
 if(!admin?.tenantId||!admin.userId)return new Response(null,{status:403})
 if(request.method!=='PUT')return new Response(null,{status:405})
 if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return new Response(null,{status:415})
 const version=request.headers.get('if-match')
 if(!version||!/^"[0-9]{1,15}"$/.test(version))return new Response(null,{status:428})
 let controls
 try{
  const reader=request.body.getReader()
  const buf=new Uint8Array(8192)
  let len=0
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   if(len+value.length>buf.length){await reader.cancel();return new Response(null,{status:413})}
   buf.set(value,len);len+=value.length
  }
  controls=cleanControls(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf.subarray(0,len))))
 }catch{return new Response(null,{status:400})}
 const next=await write({tenantId:admin.tenantId,userId:admin.userId,characterId:id,expectedVersion:Number(version.slice(1,-1)),controls})
 if(!Number.isSafeInteger(next))return new Response(null,{status:409})
 return Response.json({controls,version:next},{headers:{'Cache-Control':'no-store',ETag:'"'+next+'"'}})
}
