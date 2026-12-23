import {movePlayer} from './moves.js'
import {bindCamera} from './camera.js'
import { mountAvatar } from './runtime.js'
import { createVoiceMeter } from './motion.js'

const canvas=document.querySelector('canvas')
const stage=document.querySelector('#portrait')
const status=document.querySelector('#status')
const wardrobe=document.querySelector('#wardrobe')
const listen=document.querySelector('#listen')
const audio=document.querySelector('audio')
const embedding=window.parent!==window
const avatar=mountAvatar(canvas,stage)
let character,pendingMoves,pendingReaction,ready=false
const overrides={}
const movesUI=movePlayer(avatar,stage,stage,()=>character,changes=>{
  if(character){Object.assign(character,changes);avatar.update(changes)}
})
let audioDeadline

const view={zoom:1,panX:0,panY:0}
function changeView(values) {
  Object.assign(view,values)
  avatar.update(values)
}
bindCamera(stage,()=>view,changeView,null,()=>{})
stage.ondblclick=()=>changeView({zoom:1,panX:0,panY:0})
async function outfit(value) {
  if(!character) return
  let name=value==='midnight'?'original':value
  if(name==='custom') name='dress-'+(character.dressIndex??0)
  const index=Number(String(name).split('-')[1])
  const dress=character.dresses?.[index]
  const rig=dress?.pose?dress.rig:character.baseRig
  const model={...character,...rig,...overrides}
  Object.assign(view,{zoom:model.zoom||1,panX:model.panX||0,panY:model.panY||0})
  if(dress && name==='dress-'+index) {
    if(!await avatar.setCharacter({...model,...view,dressIndex:index,outfit:'custom',outfitImage:dress.image,fit:dress.fit})) return
  } else if(['original','rose','jade'].includes(name)) {
    await avatar.setCharacter({...model,...view,outfit:name,outfitImage:null})
  } else return
  for(const button of wardrobe.children) button.setAttribute('aria-pressed',String(button.dataset.outfit===name))
}
if(embedding) {
  listen.hidden=true
  window.addEventListener('message',(event)=>{
    if(event.source!==window.parent || event.origin!==window.location.origin) return
    const message=event.data
    if(message?.channel!=='tsukinagi-koharu-v1') return
    if(message.type==='blink') avatar.blink()
    if(message.type==='options') {
      for(const key of ['blink','lips','follow','interactive','tapLoop']){
        if(typeof message[key]==='boolean') overrides[key]=message[key]
      }
      if(character) Object.assign(character,overrides)
      avatar.update(overrides)
    }
    if(message.type==='react' && typeof message.expression==='string') {
      const ms=Math.min(30000,Math.max(100,Number(message.duration)||2000))
      if(ready) avatar.react(message.expression,ms)
      else pendingReaction={name:message.expression,end:performance.now()+ms}
    }
    if(message.type==='moves' && typeof message.enabled==='boolean') {
      pendingMoves=message.enabled
      if(character) movesUI.run(pendingMoves)
    }
    if(message.type==='outfit') {
      if(character) outfit(message.outfit)
      else pendingOutfit=message.outfit
    }
    if(message.type==='voice' && Number.isFinite(message.level)) {
      avatar.setLevel(message.level,message.round,message.spread)
      clearTimeout(audioDeadline)
      audioDeadline=setTimeout(()=>avatar.setLevel(0),300)
    }
  })
}
let pendingOutfit
try {
  const params=new URLSearchParams(location.search)
  let data
  if(document.body.hasAttribute('data-published')) {
    const {loadPublished}=await import('./projects.js')
    data=await loadPublished(params)
  } else {
    const response=await fetch('./character.json')
    if(!response.ok) throw new Error('Character configuration is missing.')
    data=await response.json()
  }
  Object.assign(view,{zoom:data.zoom||1,panX:data.panX||0,panY:data.panY||0})
  character=Object.assign(data,overrides)
  document.title=character.name
  canvas.setAttribute('aria-label',`Animated portrait of ${character.name}`)
  for(const [id,label] of [['original','Original'],['rose','Rose'],['jade','Jade'],...(character.dresses||[]).map((dress,index)=>['dress-'+index,dress.name])]) {
    if(id==='custom' && !character.outfitImage) continue
    const button=document.createElement('button')
    button.type='button'
    button.textContent=label
    button.dataset.outfit=id
    button.onclick=()=>outfit(id)
    wardrobe.append(button)
  }
  await outfit(pendingOutfit || character.outfit)
  ready=true
  avatar.update(overrides)
  movesUI.run(pendingMoves===true)
  if(pendingReaction?.end>performance.now()) avatar.react(pendingReaction.name,pendingReaction.end-performance.now())
  status.textContent=avatar.animated?'Live':'Still portrait'
  if(!embedding && character.voice) {
    audio.src=character.voice
    const meter=createVoiceMeter(audio,(...values)=>avatar.setLevel(...values))
    listen.hidden=false
    listen.onclick=async()=>{
      if(!audio.paused) audio.pause()
      else try { await meter.play() } catch { status.textContent='Audio playback unavailable' }
    }
    for(const event of ['play','pause','ended']) audio.addEventListener(event,()=>{
      listen.textContent=audio.paused?'Play sample voice':'Pause sample voice'
    })
  }
} catch(error) { status.textContent=error.message }
