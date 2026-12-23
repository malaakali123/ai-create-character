// The host owns the chat and audio. This controller only manages the performer.
import {mountAvatar} from './universal.js'
import {resolveMood} from '../audio-bridge.js'
export function sentiment(text,previous=''){
 const t=String(text).toLowerCase()
 if(/better now|feeling better|feel better|ab theek|sukoon|relieved|괜찮아졌|이제 괜찮|よかった|元気になった|not sad/.test(t))return 'Relieved'
 if(/sad|low today|lonely|bad day|miss my|passed away|heartbroken|tired|rough day|not (?:ok|good|happy)|anxious|failed|depressed|upset|udas|udaas|pareshan|اداس|😔|😞|悲しい|寂しい|つらい|疲れた|슬퍼|외로워|힘들어|속상해|괜찮지 않아/.test(t))return 'Sad'
 if(/angry|gussa|furious|frustrated|😡|怒っ|腹が立|화가|짜증/.test(t))return 'Concerned'
 if(/i won|got (?:a |the )?job|promoted|passed my|great news|yay|celebrate|khush|🥳|合格した|やった！|합격했|해냈어/.test(t))return 'Excited'
 if(previous==='Sad'&&/thanks|thank you|shukriya/.test(t))return 'Relieved'
 return resolveMood(text)
}
export async function createCompanion(element,{onState=()=>{},onTouch,...opts}){
 const actor=await mountAvatar(element,{...opts,onTouch})
 let phase='idle',turn=0,timers=new Set(),voice,rest,idleStep=0,last='',outfitBusy=false
 const set=v=>{phase=v;onState(v)}
 function after(ms,fn){
  const id=setTimeout(()=>{timers.delete(id);fn()},ms)
  timers.add(id)
 }
 function idle(){
  set('idle')
  clearTimeout(rest)
  rest=setTimeout(()=>{
   if(phase!=='idle')return
   if(!document.hidden&&actor.getState()?.comfort==='calm'){
    const reader=actor.settings.zones?.some(z=>['Teacup','Book'].includes(z.name))
    const repertoire=reader?[actor.outfit==='tea'?'Tea':'Reading','Window','Ponytail','Stretch','Look up',actor.outfit==='tea'?'Tea':'Writing','Sleepy']:['Listening','Blink','Nod','Curious']
    actor.play(repertoire[idleStep++%repertoire.length],3700)
   }
   idle()
  },11500+Math.random()*12500)
 }
 function interrupt(reset=true){
  ++turn;clearTimeout(rest);timers.forEach(clearTimeout);timers.clear()
  if(voice){voice.onended=voice.onerror=null;voice.pause();voice=null}
  actor.detachVoice();actor.setThinking(false)
  if(reset){actor.play('Neutral');idle()}
 }
 function listen(){
  if(phase!=='listening'){interrupt(false);set('listening');actor.play('Listening',4000)}
  clearTimeout(rest);rest=setTimeout(idle,4600)
 }
 function think(){
  interrupt(false);set('thinking');actor.setThinking(true)
 }
 function perform({text='',emotion,audio,cues,beats=[],duration=3800}={}){
  interrupt(false)
  const serial=turn
  let feeling=emotion||resolveMood(text)
  if(feeling==='Thinking')feeling='Curious'
  if(feeling==='Concerned')feeling='Listening'
  if(!actor.moves.includes(feeling))feeling='Listening'
  if(feeling===last&&['Happy','Excited','Greeting'].includes(feeling))feeling='Nod'
  last=feeling
  const begin=()=>{
   set(audio?'speaking':'acting');actor.play(feeling,duration)
   for(const [at,move,ms] of beats)after(at,()=>actor.play(move,ms))
  }
  if(!audio){begin();after(Math.max(duration,...beats.map(([at,,ms])=>at+ms)),idle);return}
  voice=audio
  const end=()=>{if(turn===serial){voice=null;actor.detachVoice();idle()}}
  audio.onended=audio.onerror=end
  return actor.speak(audio,{cues}).then(()=>{if(turn===serial)begin()}).catch(e=>{if(turn===serial){end();throw e}})
 }
 async function wear(look){
  if(outfitBusy||actor.outfit===look)return
  interrupt(false);outfitBusy=true;set('changing')
  try{await actor.setOutfit(look);actor.setBackground('transparent')}
  finally{outfitBusy=false;if(phase==='changing')idle()}
 }
 function dispose(){interrupt(false);actor.destroy()}
 idle()
 return {actor,interrupt,listen,think,perform,wear,dispose,get state(){return phase},get changing(){return outfitBusy}}
}
