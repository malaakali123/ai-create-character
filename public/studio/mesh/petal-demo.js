import {mountAvatar} from './universal.js'
const $=id=>document.getElementById(id)
const faces={
 Happy:'M6 10q2-3 4 0m4 0q2-3 4 0M7 14q5 6 10 0',
 'Ear flick':'M6 12V5l5 4m2 0 5-4v7m-9 3q3 3 6 0',
 'Tail wag':'M7 17Q2 8 15 5q-3 4 1 7 5 7-6 6q6-2 1-6',
 Laughing:'M6 10q2-4 4 0m4 0q2-4 4 0M7 13h10q-5 10-10 0Z',
 Shy:'M6 9q2 3 4 0m4 0q2 3 4 0M10 15q2 2 4 0M5 14l1-1m1 1 1-1m8 1 1-1m1 1 1-1',
 Thinking:'M6 9h3m5-2 3 1M8 11v.6m7-1.6v.6m-5 6 4-1',
 Wink:'M6 10q2-3 4 0m6-1v2m-8 3q4 5 8 0',
 Sad:'M6 9l3-2m6 0 3 2M7 11v.5m10-.5v.5M9 17q3-4 6 0M6 14v1',
 Excited:'M8 6v6m-3-3h6m5-3v6m-3-3h6M8 15q4 5 8 0',
 Angry:'M5 7l5 3m4 0 5-3M8 11v.5m8-.5v.5M9 17q3-4 6 0',
 Surprised:'M6 7q2-2 4 0m4 0q2-2 4 0M8 10v1m8-1v1M10 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 Blink:'M5 10q2.5 4 5 0m4 0q2.5 4 5 0M10 16h4'
}
const audio=$('audio'),feedback=$('feedback')
let avatar,userFile,watch,lastMood,playing=false
function voiceUI(on){
 $('voice').querySelector('span').textContent=on?'Stop voice':userFile?'Play my audio':'Play voice sample'
 $('voice').querySelector('use').setAttribute('href',on?'#stop':'#talk')
}
function stopVoice(){
 audio.pause();avatar?.detachVoice();voiceUI(false)
}
function update(){
 const s=avatar?.getState()
 if(!s)return
 if(playing!==s.playing){
  playing=s.playing
  $('all').setAttribute('aria-pressed',playing)
  $('all').querySelector('span').textContent=playing?'Stop':'All moves'
  $('all').querySelector('use').setAttribute('href',playing?'#stop':'#play')
 }
 const mood=audio.paused?s.mood:'Speaking'
 if(mood!==lastMood){
  $('state').textContent=mood==='Neutral'?'Live':mood
  for(const btn of $('reactions').children)btn.setAttribute('aria-pressed',btn.dataset.name===mood)
  lastMood=mood
 }
}
for(const [name,path] of Object.entries(faces)){
 const btn=document.createElement('button')
 btn.dataset.name=name
 btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="'+path+'"/></svg>'+name
 btn.onclick=()=>{release();stopVoice();if(playing)avatar.stopAllMoves();if(name==='Tail wag'||name==='Ear flick')zoom(false);avatar.play(name)}
 $('reactions').append(btn)
}
$('all').onclick=()=>{release();stopVoice();if(avatar.getState()?.playing)avatar.stopAllMoves();else avatar.playAllMoves()}
$('follow').onclick=()=>{
 const on=$('follow').getAttribute('aria-pressed')!=='true'
 avatar.followMouse(on);$('follow').setAttribute('aria-pressed',on)
}
$('scene').onchange=e=>{avatar.setBackground(e.target.value);$('world').classList.toggle('clear',e.target.value==='Clear')}
audio.onended=stopVoice
async function speak(){
 release()
 if(!audio.paused){stopVoice();return}
 avatar.stopAllMoves();feedback.textContent=''
 try{audio.currentTime=0;await avatar.speak(audio);voiceUI(!audio.paused)}
 catch{stopVoice();feedback.textContent='Could not play this audio. Try an MP3 or WAV file.'}
}
$('voice').onclick=speak
$('file').onchange=e=>{
 const file=e.target.files[0];if(!file)return
 stopVoice()
 if(userFile)URL.revokeObjectURL(userFile)
 userFile=URL.createObjectURL(file);audio.src=userFile;voiceUI(false)
 e.target.value='';speak()
}
try{
 avatar=await mountAvatar($('actor'),{character:'./Petal-Chatbot.zip?v=plume',title:'Petal · interactive character'})
 $('deck').inert=false;$('waiting').hidden=true
 watch=setInterval(update,150)
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)avatar.play('Greeting',2100)
}catch(error){
 $('waiting').firstElementChild.textContent=error.message
 const retry=document.createElement('button')
 retry.textContent=' · Retry';retry.onclick=()=>location.reload()
 $('waiting').firstElementChild.append(retry)
}
window.addEventListener('pagehide',e=>{
 if(e.persisted){stopVoice();return}
 clearInterval(watch);avatar?.destroy();if(userFile)URL.revokeObjectURL(userFile)
})

import {petal,matchesPetal} from './petal.js'
import {vault,fitIndex} from './vault.js'
import {readCharacter} from './package.js'
import {unpackAvatar} from './engine.js'
import {forge,surface} from './forge.js'
import {checkedExport} from './creator-checks.js'
let frameID,customURL,sourceURL
function inspect(step){
 const auto=step==null
 $('auto').setAttribute('aria-pressed',auto)
 $('hold').setAttribute('aria-pressed',step===0)
 $('lids').value=step??8
 $('value').textContent=(step??8)*12.5+'%'
 avatar?.frame?.contentWindow?.tsReviewLids?.(auto?null:step/8)
}
function release(){cancelAnimationFrame(frameID);inspect(null)}
function pauseMood(){
 release()
 if(avatar.getState()?.playing)avatar.stopAllMoves()
 avatar.play('Neutral')
}
$('lids').oninput=()=>{const val=+$('lids').value;pauseMood();inspect(val)}
$('hold').onclick=()=>{pauseMood();inspect(0)}
$('auto').onclick=release
$('slow').onclick=()=>{
 pauseMood()
 const start=performance.now()
 function tick(t){
  const ms=t-start
  if(ms>2450){release();return}
  const phase=Math.max(0,Math.min(1,ms/860,(2450-ms)/1190))
  inspect(Math.round(4+4*Math.cos(Math.PI*phase)))
  frameID=requestAnimationFrame(tick)
 }
 tick(start)
}
function zoom(on){
 $('world').classList.toggle('close',on)
 $('zoom').setAttribute('aria-pressed',on)
 $('zoom').textContent=on?'Full view':'Close-up'
 const rightPanel=getComputedStyle($('deck')).position==='absolute'
 const offset=rightPanel?-Math.min(.125,$('deck').offsetWidth/window.innerWidth*.45):0
 avatar.frame.contentWindow.tsReviewFace(on,offset)
}
$('zoom').onclick=()=>zoom(!$('world').classList.contains('close'))
const link=selector=>document.querySelector(selector)
async function useSource(file){
 if(!file)return
 const deck=$('deck')
 avatar.frame.contentWindow.tsReviewPause(true)
 deck.inert=true;feedback.textContent='Checking eye alignment…'
 try{
  let raw=file,room
  if(file.size>25000000)throw Error('Choose an original PNG up to 25 MB.')
  if(/\.(zip|mavatar)$/i.test(file.name)){
   const pack=/\.zip$/i.test(file.name)?await readCharacter(file):{avatar:await file.arrayBuffer()}
   const bytes=unpackAvatar(pack.avatar)['built/base.png']
   if(!bytes)throw Error('The archive is missing its base portrait.')
   raw=new Blob([bytes],{type:'image/png'});room=pack.room
  }
  const header=new DataView(await raw.slice(0,24).arrayBuffer())
  if(header.byteLength<24||header.getUint32(0)!==0x89504e47||header.getUint32(16)>4096||header.getUint32(20)>4096)throw Error('Use a PNG up to 4096 px per side or a Mesh Chatbot ZIP.')
  const im=await createImageBitmap(raw),width=im.width,height=im.height
  const src=surface(width,height);src.drawImage(im,0,0);im.close()
  if(!await matchesPetal(src.canvas))throw Error('The face does not match this pose. Choose the uncropped Petal PNG.')
  const obj=petal(width,height);obj.background=room
  feedback.textContent='Fitting both lids and checking the ZIP…'
  src.roselleSource=new Uint8Array(await raw.arrayBuffer())
  let rig,pack,ratio=1
  for(const k of [1,.965,.925,.88,.8,.72,.65,.58,.5,.42,.36,.32,.28]){
   if(k!==1&&width*k>1500)continue
   ratio=k
   rig=await forge(src,obj,k)
   if(rig.size>3920000)continue
   try{pack=await checkedExport(rig,obj,true);break}
   catch(e){if(!/4 MB|background|space/i.test(e.message))throw e}
  }
  if(!pack)throw Error('Could not fit within 4 MB. Try the 1230 × 1278 original.')
  release();stopVoice()
  feedback.textContent='Loading the new ZIP in the player…'
  const next=await mountAvatar($('actor'),{character:pack.archive,title:'Petal · your portrait'})
  avatar.destroy();avatar=next;lastMood=null;playing=true;update()
  $('scene').value='Twilight';$('world').classList.remove('clear')
  $('follow').setAttribute('aria-pressed','true')
  zoom(false)
  if(customURL)URL.revokeObjectURL(customURL)
  if(sourceURL)URL.revokeObjectURL(sourceURL)
  link('.download').href=customURL=URL.createObjectURL(pack.archive)
  link('.download').download='Petal-Fitted-Chatbot.zip'
  link('.original').href=sourceURL=URL.createObjectURL(raw)
  $('sourceNote').textContent='Your portrait · '+(ratio===1?'Original PNG preserved':Math.round(width*ratio)+' × '+Math.round(height*ratio)+' compact export')+' · '+(pack.archive.size/1e6).toFixed(2)+' MB'
  feedback.textContent='Ready. Chatbot ZIP now contains your portrait.'
  const id=crypto.randomUUID()
  try{
   await vault('put',{name:'Petal',id,w:width,h:height,updated:Date.now(),settings:{...obj,cut:false},image:raw,blob:rig},id)
   link('.edit').href='create.html?project='+id;link('#foot a').href='./?project='+id
  }catch{
   link('.edit').hidden=true;link('#foot a').hidden=true
   feedback.textContent+=' Storage unavailable. Download before leaving.'
  }
 }catch(e){feedback.textContent=e.message+' The current download has not changed.'}
 finally{avatar.frame.contentWindow.tsReviewPause(false);deck.inert=false;$('portrait').value=''}
}
$('portrait').onchange=e=>useSource(e.target.files[0])
fitIndex().then(rows=>{
 const found=rows.find(r=>r.w===1230&&r.h===1278&&!r.settings.fit.petal)
 if(!found)return
 $('draft').hidden=false;$('draft').textContent='Try saved draft · '+found.name
 $('draft').onclick=async()=>useSource((await vault('get',found.id))?.image)
}).catch(()=>{})

if(avatar){
 zoom(false)
 window.addEventListener('resize',()=>zoom($('world').classList.contains('close')))
}
