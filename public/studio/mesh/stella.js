import {mountAvatar} from './universal.js'
const $=id=>document.getElementById(id)
const faces={
 Happy:'M6 10q2-3 4 0m4 0q2-3 4 0M7 14q5 6 10 0',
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
 btn.onclick=()=>{release();stopVoice();if(playing)avatar.stopAllMoves();avatar.play(name)}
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
 avatar=await mountAvatar($('actor'),{character:'./Stella-Chatbot.zip?v=stella5',title:'Stella · interactive character'})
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
 const rightPanel=false
 const offset=rightPanel?-Math.min(.125,$('deck').offsetWidth/window.innerWidth*.45):0
 avatar.frame.contentWindow.tsReviewFace(on,offset)
}
$('zoom').onclick=()=>zoom(!$('world').classList.contains('close'))
const link=selector=>document.querySelector(selector)