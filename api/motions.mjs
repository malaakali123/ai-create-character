import { createHash,timingSafeEqual } from 'node:crypto'
const digest=value=>createHash('sha256').update(value).digest()
const allowed=new Set('Neutral Happy Sad Shy Angry Surprised Thinking Sleepy Laughing Listening Reading Sleeping Greeting Nod Shake Sway'.split(' '))

export default async function motions(req,res) {
  const {SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY:key, STUDIO_ACCESS_TOKEN:token}=process.env
  if(!SUPABASE_URL || !key || !token) return res.status(503).json({error:'Configure the shared motion library on your deployment.'})
  if(!['GET','POST'].includes(req.method)) return res.status(405).end()
  const headers={apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'}
  const url=SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/studio_motions'
  res.setHeader('Cache-Control','no-store')
  try {
    if(req.method==='GET') {
      const response=await fetch(url+'?select=name,frames&order=created_at.desc&limit=100',{headers})
      if(!response.ok) throw Error()
      return res.json(await response.json())
    }
    if(!timingSafeEqual(digest(String(req.headers.authorization||'')),digest('Bearer '+token))) return res.status(401).json({error:'Invalid Studio access token.'})
    const {name,frames}=req.body||{}
    if(typeof name!=='string'|| !name.trim() || name.length>64 || !Array.isArray(frames) || frames.length<1 || frames.length>60 ||
      frames.some(f=>!allowed.has(f?.pose)|| !Number.isFinite(f.duration)|| f.duration<.25||f.duration>12)) {
      return res.status(400).json({error:'Choose a name and a sequence of 1–60 valid keyframes.'})
    }
    const response=await fetch(url,{method:'POST',headers,body:JSON.stringify({name,frames:frames.map(({pose,duration})=>({pose,duration}))})})
    if(!response.ok) throw Error()
    return res.json({ok:true})
  } catch {return res.status(502).json({error:'Check the Supabase studio_motions table.'})}
}
