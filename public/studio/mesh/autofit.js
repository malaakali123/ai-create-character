import {mountAvatar} from './universal.js'
const $=id=>document.getElementById(id)
const names=['Momo','Leo','Yuzu','Roselle']
const cues=fetch('companion/audio/hello.json').then(r=>r.json()).catch(()=>undefined)
let actor,audio,close,follow,room,turn=0
function note(text){$('overlay').textContent=text}
function stop(){
 turn++;audio?.pause();audio=null
 actor?.detachVoice();actor?.stopAllMoves();actor?.play('Neutral',300)
 note('Ready')
}
for(const name of ['Blink','Wink','Thinking','Happy','Sad','Shy','Curious','Angry','Laughing']){
 const btn=document.createElement('button');btn.textContent=name
 btn.onclick=()=>{stop();name==='Blink'?actor.blink():actor.play(name);note(name)}
 $('moves').append(btn)
}
$('stop').onclick=stop
$('all').onclick=()=>{stop();actor.playAllMoves();note('All moves')}
$('voice').onclick=async()=>{
 stop();const token=turn
 const clip=audio=new Audio('companion/audio/hello.mp3')
 clip.onended=()=>{if(turn===token)stop()}
 try{
  const timing=await cues
  if(token!==turn)return
  actor.play('Greeting');note('Speaking')
  await actor.speak(clip,{cues:timing})
 }catch{if(token===turn)note('Voice unavailable. Tap to retry.')}
}
$('zoom').onclick=()=>{close=!close;actor.setZoom(close?1.68:1.01);$('zoom').textContent=close?'Full view':'Face zoom'}
$('follow').onclick=()=>{follow=!follow;actor.followMouse(follow);$('follow').setAttribute('aria-pressed',follow);$('follow').textContent=follow?'Follow on':'Follow off'}
$('room').onclick=()=>{room=!room;actor.setBackground(room?'Twilight':'Clear');$('room').textContent=room?'Hide room':'Show room'}
async function open(name){
 stop();actor?.destroy();actor=null
 const key=name.toLowerCase(),url='./examples/'+name+'.zip'
 $('title').textContent=name;$('zip').style.display='none';$('actions').disabled=true
 $('summary').textContent='Loading the exported ZIP…';$('overlay').className='';note('Opening '+name+'…')
 $('again').href='create.html?scan=fresh&example='+key
 for(const b of $('picks').children){b.disabled=true;b.setAttribute('aria-pressed',b.textContent===name)}
 try{
  const res=await fetch(url)
  if(!res.ok)throw Error('Download failed')
  const zip=await res.blob()
  actor=await mountAvatar($('screen'),{character:zip,title:name+' motion preview'})
  close=false;room=follow=true
  $('zoom').textContent='Face zoom';$('follow').setAttribute('aria-pressed',true);$('follow').textContent='Follow on';$('room').textContent='Hide room'
  $('zip').href=url;$('zip').style.display='block';$('zip').hidden=false
  $('zip').textContent='Download '+name+' ZIP · '+(zip.size/1e6).toFixed(2)+' MB ↓'
  $('summary').textContent='28 facial landmarks · 5 vowel shapes · Shoulder lock'
  $('actions').disabled=false;$('overlay').className='live';note('Ready')
  history.replaceState(null,'','#'+key)
 }catch(e){note('Could not open character');$('summary').textContent=e.message}
 finally{for(const b of $('picks').children)b.disabled=false}
}
for(const name of names){
 const b=document.createElement('button'),img=new Image()
 img.src='../assets/'+name.toLowerCase()+'.png';img.alt='';b.append(img,name)
 b.onclick=()=>open(name);$('picks').append(b)
}
open(names.find(n=>n.toLowerCase()===location.hash.slice(1))||names[0])
