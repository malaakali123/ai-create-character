import { createHash, timingSafeEqual } from 'node:crypto'
const digest=value=>createHash('sha256').update(value).digest()

export default async function publish(req,res) {
  res.setHeader('Cache-Control','no-store')
  const {SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY:key, STUDIO_ACCESS_TOKEN:token}=process.env
  if(!SUPABASE_URL || !key || !token) return res.status(503).json({error:'Configure Supabase and Studio access on the Vercel server.'})
  const read=req.method==='GET'
  if(!read && req.method!=='POST') return res.status(405).end()
  const id=read?req.query.id:req.body?.id
  if(typeof id!=='string'|| !/^[a-z0-9-]{1,64}$/.test(id)) return res.status(400).json({error:'Invalid character ID.'})
  const storage=SUPABASE_URL.replace(/\/$/,'')+'/storage/v1'
  const path='characters/'+id+'.json'
  if(read) return res.json({url:storage+'/object/public/'+path})
  if(!timingSafeEqual(digest(String(req.headers.authorization||'')),digest('Bearer '+token))) return res.status(401).json({error:'Invalid Studio access token.'})
  try {
    const result=await fetch(storage+'/object/upload/sign/'+path,{
      method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json','x-upsert':'true'},body:'{}'
    })
    const data=await result.json()
    if(!result.ok || !data.url) throw new Error()
    return res.json({id,upload:storage+data.url})
  } catch {return res.status(502).json({error:'Storage unavailable. Check the characters bucket and credentials.'})}
}
