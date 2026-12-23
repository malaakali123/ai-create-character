import { createHash, timingSafeEqual } from 'node:crypto'

const hash = value => createHash('sha256').update(value).digest()
const json = (res,status,data) => res.status(status).json(data)

export default async function generate(req,res) {
  res.setHeader('Cache-Control','no-store')
  if(req.method!=='POST') {
    res.setHeader('Allow','POST')
    return json(res,405,{error:'Use POST to generate a portrait.'})
  }

  const key=process.env.OPENAI_API_KEY
  const gate=process.env.STUDIO_ACCESS_TOKEN
  if(!key || !gate) return json(res,503,{error:'Live generation requires OPENAI_API_KEY and STUDIO_ACCESS_TOKEN on the server.'})
  const authorization=req.headers.authorization || ''
  if(typeof authorization!=='string' || !timingSafeEqual(hash(authorization),hash(`Bearer ${gate}`))) {
    return json(res,401,{error:'Enter the Studio access token set on your deployment.'})
  }

  let body=req.body
  if(typeof body==='string') try { body=JSON.parse(body) } catch { return json(res,400,{error:'Invalid request.'}) }
  if(body?.region==='eyes'||body?.region==='mouth'){
    const form=new FormData()
    for(const part of ['image','mask']){
      const match=/^data:image\/png;base64,([a-z0-9+/=]+)$/i.exec(body[part]||'')
      if(!match||match[1].length>3200000)return json(res,400,{error:'Invalid portrait crop or mask.'})
      const buf=Buffer.from(match[1],'base64')
      if(buf.length<24||buf.readUInt32BE(0)!==0x89504e47||buf.readUInt32BE(16)!==768||buf.readUInt32BE(20)!==768)return json(res,400,{error:'Expected 768 px square PNG files.'})
      form.append(part,new Blob([buf],{type:'image/png'}),part+'.png')
    }
    form.set('model',process.env.STUDIO_IMAGE_MODEL||'gpt-image-1')
    form.set('size','1024x1024')
    form.set('output_format','webp')
    form.set('prompt','Retouch only the transparent mask areas on the supplied portrait for an animation sprite. Match the exact face scale, pixel alignment, expression, colors and shading. Keep all surrounding artwork unchanged. '+(body.region==='eyes'?'Close both eyes fully in a relaxed natural blink, with the original eyelashes curved along the lower lids. No visible irises.':'Draw a gently open speaking mouth for vowel A with the original lip color and shape.'))
    try{
      const r=await fetch('https://api.openai.com/v1/images/edits',{method:'POST',headers:{Authorization:'Bearer '+key},body:form,signal:AbortSignal.timeout(100000)})
      const out=(await r.json()).data?.[0]?.b64_json
      if(!r.ok||!out||out.length>4000000)return json(res,502,{error:'Image edit unavailable. Check quota and model access.'})
      return json(res,200,{image:'data:image/webp;base64,'+out})
    }catch{return json(res,502,{error:'Image provider unavailable.'})}
  }
  const prompt=typeof body?.prompt==='string'?body.prompt.trim():''
  if(prompt.length<8 || prompt.length>900) return json(res,400,{error:'Use a description between 8 and 900 characters.'})

  try {
    if(body?.edit) {
      const form=new FormData()
      for(const key of ['portrait','garment']) {
        const match=/^data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(body[key]||'')
        if(!match) return json(res,400,{error:'Invalid portrait or clothing file.'})
        form.append('image[]',new Blob([Buffer.from(match[2],'base64')],{type:'image/'+match[1]}),key+'.'+match[1])
      }
      form.set('model','gpt-image-1')
      form.set('output_format','webp')
      form.set('background','transparent')
      form.set('size','1024x1536')
      form.set('prompt',body.pose?'Create a new full-length pose of the same adult character from image one, wearing the entire outfit from image two. Preserve identity and illustration style. Eyes open, facing camera, closed lips, whole figure in frame, transparent background. Pose direction: '+prompt:'Keep the adult character from image one, facial identity, pose and crop. Fit the clothing from image two, replace the original clothing. Transparent background. '+prompt)
      const edited=await fetch('https://api.openai.com/v1/images/edits',{method:'POST',headers:{Authorization:'Bearer '+key},body:form,signal:AbortSignal.timeout(90000)})
      const encoded=(await edited.json()).data?.[0]?.b64_json
      if(!edited.ok || !encoded || encoded.length>4000000) return json(res,502,{error:'The provider could not fit this outfit. Check image permissions and quota.'})
      return json(res,200,{image:'data:image/webp;base64,'+encoded})
    }
    const response=await fetch('https://api.openai.com/v1/images/generations',{
      method:'POST',
      headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`},
      body:JSON.stringify({
        model:'gpt-image-1',
        size:'1024x1536',
        quality:'medium',
        output_format:'webp',
        output_compression:90,
        n:1,
        prompt:`Create a single avatar portrait of one adult character for a real-time chatbot. Visual brief: ${prompt}. The character faces the camera straight on, eyes open, mouth closed, and both eyes and the whole head clearly visible. Chest-up to waist-up framing, with enough space above the head and room around shoulders for a vertical 9:16 center crop. Soft cinematic light. Balanced neutral expression. No captions, no typography, no borders or panels.`,
      }),
      signal:AbortSignal.timeout(90000),
    })
    if(!response.ok) {
      if(response.status===429) return json(res,429,{error:'Image generation is rate limited. Try again shortly.'})
      return json(res,502,{error:'The image provider could not generate this portrait. Check API access and usage, or revise the description.'})
    }
    const image=(await response.json()).data?.[0]?.b64_json
    if(typeof image!=='string' || !image || image.length>4_000_000) {
      return json(res,502,{error:'The image provider returned an unavailable or oversized portrait.'})
    }
    return json(res,200,{image:`data:image/webp;base64,${image}`})
  } catch {
    return json(res,502,{error:'Could not reach the image provider. Try again.'})
  }
}
