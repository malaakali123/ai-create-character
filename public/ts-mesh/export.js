const textEncoder = new TextEncoder()
const crcTable = Uint32Array.from({length:256},(_,value)=>{
  for(let bit=0;bit<8;bit++) value=(value&1)?0xedb88320^(value>>>1):value>>>1
  return value>>>0
})

function crc32(bytes) {
  let crc=0xffffffff
  for(const byte of bytes) crc=(crc>>>8)^crcTable[(crc^byte)&255]
  return (crc^0xffffffff)>>>0
}
function header(size,fields) {
  const bytes=new Uint8Array(size)
  const view=new DataView(bytes.buffer)
  for(const [offset,value,width=2] of fields) {
    if(width===4) view.setUint32(offset,value,true)
    else view.setUint16(offset,value,true)
  }
  return bytes
}
// Store entries without compression. Artwork and audio are already compressed.
export function makeZip(files) {
  const local=[], directory=[]
  let offset=0, directorySize=0
  for(const [path,content] of files) {
    const name=textEncoder.encode(path)
    const data=typeof content==='string'?textEncoder.encode(content):content
    const crc=crc32(data)
    const localHeader=header(30,[[0,0x04034b50,4],[4,20],[6,2048],[12,33],[14,crc,4],[18,data.length,4],[22,data.length,4],[26,name.length]])
    const entry=header(46,[[0,0x02014b50,4],[4,20],[6,20],[8,2048],[14,33],[16,crc,4],[20,data.length,4],[24,data.length,4],[28,name.length],[42,offset,4]])
    local.push(localHeader,name,data)
    directory.push(entry,name)
    offset+=localHeader.length+name.length+data.length
    directorySize+=entry.length+name.length
  }
  const end=header(22,[[0,0x06054b50,4],[8,files.length],[10,files.length],[12,directorySize,4],[16,offset,4]])
  return new Blob([...local,...directory,end],{type:'application/zip'})
}

async function fetchAsset(url) {
  const response=await fetch(url)
  if(!response.ok) throw new Error('A character asset is unavailable.')
  return {bytes:new Uint8Array(await response.arrayBuffer()), type:response.headers.get('Content-Type')?.split(';')[0]}
}

export const ZIP_LIMIT=4000000

async function encodeImage(source,quality,scale) {
  if(source.type==='image/webp' && quality===1 && scale===1) return source
  const bitmap=await createImageBitmap(new Blob([source.bytes],{type:source.type}))
  const canvas=document.createElement('canvas')
  try {
    canvas.width=Math.max(1,Math.round(bitmap.width*scale))
    canvas.height=Math.max(1,Math.round(bitmap.height*scale))
    const ctx=canvas.getContext('2d')
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality))
    if(blob?.type!=='image/webp' || blob.size>=source.bytes.length) return source
    return {bytes:new Uint8Array(await blob.arrayBuffer()),type:blob.type}
  } finally {
    bitmap.close()
    canvas.width=canvas.height=0
  }
}

export async function prepareCharacter(character,sampleVoice,{limit=ZIP_LIMIT,signal,progress=()=>{}}={}) {
  limit=Math.min(limit,ZIP_LIMIT)
  const id=[...character.id].filter(char=>/^[a-z0-9-]$/.test(char)).join('').slice(0,36)
  const slug=character.id==='koharu-live'?'koharu-live':(character.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,38)||'character')
    + (id && id!==character.name.toLowerCase()?'-'+id.slice(0,8):'')
  const base=`public/characters/${slug}/`
  const files=[]
  const output=structuredClone(character)
  delete output.voices
  delete output.originalArt
  delete output.blinkImage
  delete output.speechImage
  delete output.outfitImage
  const extensions={'image/webp':'webp','image/png':'png','image/jpeg':'jpg','audio/mpeg':'mp3','audio/wav':'wav',
    'audio/x-wav':'wav','audio/wave':'wav','audio/ogg':'ogg','audio/opus':'opus','audio/mp4':'m4a','audio/aac':'aac','audio/webm':'webm','audio/flac':'flac','audio/x-m4a':'m4a','audio/mp3':'mp3'}
  const images=[[output,'image','portrait'],...(output.dresses||[]).map((d,i)=>[d,'image','dress-'+i])]
  if(output.background) images.push([output,'background','background'])
  if(output.voice || sampleVoice) {
    const {bytes,type}=await fetchAsset(output.voice || sampleVoice)
    if(bytes.length>=limit) throw new Error('Voice alone exceeds this limit. Uncheck preview voice or choose a shorter clip.')
    const filename='voice.'+(extensions[type]||'audio')
    output.voice='./'+filename
    files.push([base+filename,bytes])
  }
  const originals=await Promise.all(images.map(([item,key])=>fetchAsset(item[key])))
  await Promise.all(['runtime.js','performance.js','camera.js','speech.js','motion.js','viewer.js','viewer.css','moves.js','moves.css','audio-bridge.js','controls.html'].map(async(filename)=>{
    const {bytes}=await fetchAsset(new URL(filename,import.meta.url))
    files.push([base+filename,bytes])
  }))

  files.push([base+'index.html',`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tsukinagi Character</title><link rel="icon" href="data:,"><link rel="stylesheet" href="./viewer.css">
<script type="module" src="./viewer.js"></script></head>
<body><main id="portrait"><canvas role="img" aria-label="Live character portrait"></canvas>
<span id="status" role="status">Loading portrait</span><div class="controls"><div id="wardrobe" role="group" aria-label="Wardrobe"></div>
<button id="listen" type="button" hidden>Play sample voice</button></div><audio preload="none"></audio></main></body></html>
`])
  const route=`/characters/${slug}/index.html`
  files.push(['vercel.json',JSON.stringify({framework:null,outputDirectory:'public',redirects:[{source:'/',destination:route,permanent:false}]},null,2)])
  files.push(['README.md',`# Tsukinagi character package

## Add to Tsukinagi on Vercel

Copy \`public/characters/${slug}/\` into your existing app at the same path. Keep your existing Vercel configuration. In the chat right panel, give the parent a defined height and use:

\`\`\`html
<iframe id="chat-avatar" src="${route}" title="Live chat character"
  style="display:block;width:100%;height:100%;border:0"></iframe>
\`\`\`

Wire the existing reply player to the character once the iframe mounts:

\`\`\`js
import { connectChat } from '/characters/${slug}/audio-bridge.js'

const avatar = connectChat(document.querySelector('#chat-avatar'))
const replyAudio = document.querySelector('#reply-audio') // your current reply player

async function playReply(ttsUrl, text, emotion) {
  avatar.reply({text, emotion, duration:4000})
  replyAudio.src = ttsUrl
  const lipSync = avatar.attachAudio(replyAudio).catch(console.warn)
  await Promise.all([lipSync, replyAudio.play()])
}

// Optional wardrobe control. Also available inside the iframe.
avatar.setOutfit('rose')
\`\`\`

If your app already calls play(), add attachAudio() just before that call. Start from a user click or tap. Stop the bridge with avatar.destroy() when the chat panel unmounts. In React, initialize it in useEffect and destroy it in the cleanup callback.

The chat page and avatar must share an origin for this bridge. For TTS, use a same-origin or Blob URL. For direct remote audio, configure crossOrigin before setting src, ensure the server permits CORS, and pass { allowCorsAudio: true } to attachAudio. If your player already uses a Web Audio graph, use avatar.attachAnalyser(replyAnalyser, () => replyIsPlaying).

## Chat and voice calls

Open /characters/${slug}/controls.html on your server to test this package.
On each assistant reply call avatar.reply({text, emotion}) with the assistant's own mood label. For example use Laughing, Thinking, Angry, Happy or Shy. Missing labels use simple text cues. This stops the preview loop. During a long answer call avatar.react('Thinking', 3000) at a phrase boundary.

For WebRTC keep the existing playback in your app. From a user gesture, call await avatar.attachStream(assistantStream) with an assistant-only audio MediaStream. Never use a microphone or mixed call track. Call avatar.detachVoice() at hangup and avatar.destroy() at unmount. Neither stops your actual call. Use attachAudio for a regular audio element, or attachAnalyser for an existing audio graph. Use one source at a time.

Use avatar.blink() for one blink and avatar.setMotion({blink:true, lips:true, follow:true, interactive:true, tapLoop:false}) to enable or disable automatic motion. These are session settings. The app supplies speech and mood labels. No TTS or call service is bundled.

## All Moves

Click All Moves to start or stop the loop. The adjacent menu selects moves and optionally binds the loop to character taps. These settings are saved when exported from Studio. Viewer changes last for the session. Use avatar.setAllMoves(true) and avatar.setAllMoves(false) from the chat bridge. The Lips step is a silent preview and yields to incoming speech.

## Wardrobe and framing

The viewer opens at the saved zoom and position. Drag to pan, scroll or pinch to zoom, and double-click to reset. Use avatar.setOutfit('dress-0') for the first saved dress, 'dress-1' for the second (Sakura in the default Koharu wardrobe), or 'original' for the base look.

Use avatar.react('Listening', 2500) on typing, avatar.react('Greeting') on return and avatar.react(reply.emotion, 3500) for assistant responses. Supported names include Happy, Sad, Thinking, Angry, Surprised, Shy, Laughing, Sleepy, Reading, Sleeping, Nod, Shake and Sway.

## Optional timed speech cues

For precise sync, map your TTS provider's viseme events to this timeline in seconds. Pass it to the existing attachAudio call. Replace these example times with timings from the current reply.

    const cues = [
      { time: 0, shape: 'rest' },
      { time: 0.10, shape: 'MBP' },
      { time: 0.17, shape: 'A' },
      { time: 0.32, shape: 'O' },
      { time: 0.50, shape: 'rest' }
    ]
    const lipSync = avatar.attachAudio(replyAudio, { cues })

Available shapes are rest, MBP, FV, S, A, E, I, O, U and L. Playback uses the audio element clock. Without cues the viewer estimates articulation from speech energy and frequency bands.

## Standalone Vercel deployment

Deploy the extracted ZIP contents as a new Vercel project. Set the framework preset to Other if prompted and keep the supplied vercel.json. The root redirects to the standalone character viewer. This deployment lets you preview the character and sample voice. To animate your live chat replies, copy the public folder into the Tsukinagi project as described above.

## Local preview

Run \`python -m http.server 3000 --directory public\` and open \`http://localhost:3000${route}\`.

The viewer is static and requires no AI key, server function, or external runtime dependency. Face motion is a browser-based 2D rig with audio-driven lip movement.
`])
  // Try originals first. Spend the byte budget on the visible face, then clothing.
  const active=output.outfit==='custom'?output.dressIndex+1:0
  const face=output.dresses?.[active-1]?.pose?active:0
  const priority=i=>i===face?3:i===active?2:images[i][2]==='background'?0:1
  const order=images.map((_,i)=>i).sort((a,b)=>priority(a)-priority(b)||originals[b].bytes.length-originals[a].bytes.length)
  const chosen=originals.slice()
  const settings=images.map(()=>({quality:1,scale:1}))
  let smallest=Infinity
  function packageIfReady(){
    const entries=files.slice()
    let converted=0
    for(const [i,[item,key,label]] of images.entries()) {
      const art=chosen[i]
      if(art!==originals[i]) converted++
      const ext=extensions[art.type]
      if(!ext) throw new Error('Use PNG, WebP or JPEG artwork.')
      const filename=label+'.'+ext
      item[key]='./'+filename
      entries.push([base+filename,art.bytes])
    }
    if(output.outfit==='custom') output.outfitImage=output.dresses[output.dressIndex].image
    entries.push([base+'character.json',JSON.stringify({schemaVersion:1,...output})])
    // This ZIP stores files verbatim, so include both path headers in the exact budget.
    const bytes=entries.reduce((n,[path,data])=>n+76+2*textEncoder.encode(path).length+
      (typeof data==='string'?textEncoder.encode(data).length:data.length),22)
    smallest=Math.min(smallest,bytes)
    if(bytes>limit) return
    const zip=makeZip(entries)
    if(zip.size<=limit) return {zip,filename:slug+'-vercel.zip',converted,
      originalFace:chosen[face]===originals[face],quality:Math.min(...settings.map(s=>s.quality)),
      scale:Math.min(...settings.map(s=>s.scale))}
  }
  const full=packageIfReady()
  if(full) return full
  const ultra=limit===ZIP_LIMIT
  const passes=ultra?[[1,1],[.99,1],[.97,1],[.94,1],[.91,1],[.88,1]]:
    [[.97,1],[.94,1],[.9,1],[.86,1],[.88,.9],[.86,.8],[.85,.7]]
  for(const [quality,scale] of passes) {
    for(const i of order) {
      signal?.throwIfAborted()
      progress('Optimizing '+images[i][2]+' · '+Math.round(quality*100)+'% quality')
      if(ultra && i===face && quality>=.99) continue
      const art=await encodeImage(originals[i],quality,scale)
      signal?.throwIfAborted()
      if(art.bytes.length>=chosen[i].bytes.length) continue
      chosen[i]=art
      settings[i]={quality,scale}
      const result=packageIfReady()
      if(result) return result
    }
  }
  throw new Error('Smallest ZIP was '+(smallest/1e6).toFixed(2)+' MB. Remove an outfit, background or preview voice, or choose a different preset. Your project is unchanged.')
}

export function downloadCharacter({zip,filename}) {
  if(!(zip instanceof Blob) || zip.size>ZIP_LIMIT) throw new Error('ZIP exceeds 4 MB.')
  const url=URL.createObjectURL(zip)
  const link=document.createElement('a')
  link.href=url
  link.download=filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
  return link.download
}
