import {createCompanion} from './companion.js'
import {resolveMood} from '../audio-bridge.js'
const $=id=>document.getElementById(id)
const samples={ja:'また会えて嬉しい！',ko:'다시 만나서 정말 기뻐!',en:"I'm so happy to see you again!"}
let instance=0
export async function rehearse(zip){
 const modal=$('booth'),screen=$('screen'),ticket=++instance
 let url,player,cues
 const note=text=>$('now').textContent=text
 const line=$('line'),language=$('language')
 const update=()=>line.value=samples[language.value]
 language.onchange=update;update()
 const stop=()=>{player?.actor.stopAllMoves();player?.interrupt()}
 modal.onclose=()=>{
  instance++;player?.dispose();if(url)URL.revokeObjectURL(url)
  screen.replaceChildren();$('sound').value='';$('listen').textContent='Play sample'
 }
 $('exitBooth').onclick=()=>modal.close()
 $('lineup').replaceChildren()
 const lock=on=>modal.querySelectorAll('.audition').forEach(el=>el.inert=on)
 lock(true);note('Opening ZIP…');modal.showModal()
 const timings=fetch('./companion/audio/hello.json').then(r=>r.json()).catch(()=>null)
 try{
  player=await createCompanion(screen,{character:zip,onState:s=>{if(ticket===instance)note(s)}})
  if(ticket!==instance){player.dispose();return}
  const {actor}=player
  for(const key of ['Listening','Thinking','Shy','Laughing','Sad','Angry','Blink','All moves']){
   const b=document.createElement('button');b.textContent=key
   b.onclick=()=>{stop();if(key==='All moves')actor.playAllMoves();else actor.play(key);note(key)}
   $('lineup').append(b)
  }
  $('perform').onclick=()=>{stop();actor.reply({text:line.value});note(resolveMood(line.value))}
  line.oninput=()=>player.listen()
  line.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('perform').click()}
  $('stopVoice').onclick=stop
  $('attach').onclick=()=>$('sound').click()
  $('sound').onchange=e=>{
   const file=e.target.files[0];if(!file)return
   stop();if(url)URL.revokeObjectURL(url)
   url=URL.createObjectURL(file);$('listen').textContent='Play file';note(file.name)
  }
  $('listen').textContent='Play sample'
  $('listen').onclick=async()=>{
   stop()
   const audio=new Audio(url||'./companion/audio/hello.mp3')
   try{await player.perform({text:url?line.value:'',emotion:url?undefined:'Greeting',audio,cues:url?null:cues})}
   catch(e){if(ticket===instance)note('Voice failed. '+e.message)}
  }
  cues=await timings
  if(ticket===instance){lock(false);note('Ready · '+(zip.size/1e6).toFixed(2)+' MB')}
 }catch(e){if(ticket===instance)note(e.message)}
}
