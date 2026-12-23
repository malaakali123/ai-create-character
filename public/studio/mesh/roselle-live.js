import {mountAvatar} from './universal.js'
const $=id=>document.getElementById(id),video=$('ref'),audio=new Audio('../assets/voice.mp3')
const status=t=>$('status').textContent=t
let previousRoom=false,avatar,room=false,follow=true,loop=false,compare=false,anim,clip='../../Reference.mp4',custom,localClip
const cues=[[0,'Sleepy'],[.93,'Laughing'],[2.1,'Sleeping'],[2.97,'Surprised'],[4.01,'Happy'],[5,'Angry'],[6.12,'Sleeping'],[7,'Thinking'],[8,'Sleepy']]
let scheduled=[]
function cancelFlow(){scheduled.forEach(clearTimeout);scheduled=[];$('flow').classList.remove('active')}
function later(ms,fn){scheduled.push(setTimeout(fn,ms))}
function clearSelection(){document.querySelectorAll('#moves button').forEach(el=>el.classList.remove('active'))}
function stop(){
 cancelFlow()
 clearSelection()
 cancelAnimationFrame(anim);video.pause();audio.pause();avatar.detachVoice();avatar.stopAllMoves()
 if(compare){avatar.setMotion({blink:true,follow});scene(previousRoom)}
 compare=loop=false;document.body.classList.remove('compare');video.hidden=true
 $('compare').textContent='▷ Reference test';$('all').classList.remove('active')
 $('note').textContent='Tap the book to read or the pen to think. Drag to frame the portrait. Pinch or scroll to zoom.'
 status('● Live')
}
function scene(on){room=on;avatar.setBackground(on?'Twilight':'Transparent');$('scene').classList.toggle('active',on)}
async function reference(){
 if(compare)return stop()
 stop();previousRoom=room;scene(false);video.hidden=false;compare=true;document.body.classList.add('compare')
 $('compare').textContent='Exit comparison';avatar.setMotion({blink:false,follow:false})
 try{
  if(!clip.startsWith('blob:')){
   const res=await fetch(clip)
   if(!res.ok)throw Error()
   const data=await res.blob()
   if(!compare)return
   clip=localClip=URL.createObjectURL(data)
  }
  video.src=clip
  await video.play()
 }catch{if(!compare)return;stop();$('local').hidden=false;$('note').textContent='Select the original reference MP4 to compare.';return}
 let last=''
 function tick(){
  if(!compare||video.ended)return
  const move=cues.filter(([start])=>start<=video.currentTime).at(-1)[1]
  if(move!==last){avatar.play(move,15000);last=move;$('note').textContent='Original clip  /  Live ZIP     •     '+move+'   ·   approximate timing'}
  anim=requestAnimationFrame(tick)
 }
 tick()
}
video.onended=()=>{cancelAnimationFrame(anim);$('note').textContent='Sequence complete. Left is the silent reference. Right is the rendered character.';avatar.play('Neutral')}
$('clip').onchange=e=>{const f=e.target.files[0];if(f){if(localClip)URL.revokeObjectURL(localClip);clip=localClip=URL.createObjectURL(f);$('local').hidden=true;reference()}}
async function speak(){
 stop();audio.currentTime=0
 try{await avatar.speak(audio);status('● Speaking')}catch{status('Unable to play this audio file')}
}
audio.onended=()=>{avatar.detachVoice();if(scheduled.length){cancelFlow();avatar.play('Nod',1300)}status('● Live')}
try{
 avatar=await mountAvatar($('stage'),{character:'Roselle-Chatbot.zip',input:$('msg'),title:'Roselle live portrait'})
 scene(true);status('● Live');$('panel').disabled=$('player').disabled=false
 $('compare').onclick=reference;$('stop').onclick=stop
 $('msg').addEventListener('input',()=>{if(scheduled.length||loop){stop();avatar.play('Listening')}})
 $('scene').onclick=()=>scene(!room)
 $('follow').onclick=()=>{avatar.followMouse(follow=!follow);$('follow').classList.toggle('active',follow)}
 $('all').onclick=()=>{if(loop)return stop();stop();loop=true;avatar.playAllMoves();$('all').classList.add('active');status('● All moves')}
 for(const name of ['Reading','Look up','Ponytail','Thinking','Curious','Confused','Happy','Laughing','Excited','Shy','Sad','Angry','Surprised','Relieved','Wink','Listening','Sleepy','Blink','Nod','Chime','Head tilt','Lips','Sleeping','Greeting','Shake','Sway','Hop']){
  const b=document.createElement('button');b.textContent=name
  b.onclick=()=>{if(loop||scheduled.length)stop();avatar.play(name)}
  $('moves').append(b)
 }
 $('comfort').value=avatar.getState().comfort
 $('eyesOnly').checked=avatar.settings.eyesOnly!==false
 $('eyesOnly').onchange=()=>avatar.setMotion({eyesOnly:$('eyesOnly').checked})
 $('pinShoulders').checked=!!avatar.settings.pinShoulders
 $('comfort').onchange=()=>{avatar.setMotion({comfort:$('comfort').value});setTimeout(()=>$('comfort').value=avatar.getState().comfort,200)}
 $('pinShoulders').onchange=()=>avatar.setMotion({pinShoulders:$('pinShoulders').checked})
 $('effects').onchange=()=>avatar.setMotion({accents:$('effects').checked})
 import('./movie-ui.js').then(({installMovie})=>{
  installMovie($('makeFilm'),()=>avatar.frame.contentWindow.tsFilm,stop)
  $('makeFilm').disabled=false
 }).catch(()=>status('Reload to enable video export'))
 $('ind').onchange=()=>avatar.setMotion({indicator:$('ind').checked})
 $('flow').onclick=()=>{
  if(scheduled.length)return stop()
  stop();$('flow').classList.add('active')
  audio.src='../assets/voice.mp3';audio.currentTime=0
  // Unlock Web Audio during the original tap.
  const ready=avatar.attachAudio(audio).then(()=>true,()=>false)
  avatar.play('Listening',2100)
  later(1700,()=>avatar.setThinking(true))
  later(5100,async()=>{
   const ok=await ready
   if(!scheduled.length)return
   avatar.setThinking(false);avatar.reply({emotion:'Happy',duration:3500})
   try{if(!ok)throw Error();await audio.play()}catch{status('Tap Play sample for audio');cancelFlow()}
  })
 }
 let last=''
 setInterval(()=>{
  const info=avatar.getState()
  if(!info||compare)return
  const name=info.mood
  const label=(audio.paused?'':'Speaking · ')+(name==='Neutral'?'Live':name)
  if(last===label)return
  last=label;status('● '+label)
  for(const btn of $('moves').children)btn.classList.toggle('active',btn.textContent===name)
 },120)
 $('intensity').oninput=e=>{const v=+e.target.value/100;$('strength').value=e.target.value+'%';avatar.setMotion({tears:v,flush:v})}
 $('voice').onclick=()=>{audio.src='../assets/voice.mp3';speak()}
 $('file').onchange=e=>{const f=e.target.files[0];if(f){if(custom)URL.revokeObjectURL(custom);audio.src=custom=URL.createObjectURL(f);speak()}}
 document.querySelector('form').onsubmit=e=>{e.preventDefault();if(loop||scheduled.length)stop();status('● '+avatar.reply({text:$('msg').value}))}
}catch(e){status(e.message)}
