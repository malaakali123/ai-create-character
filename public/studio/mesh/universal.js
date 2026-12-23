import {preferences} from './preferences.js'
import {connectKoharu,resolveMood} from '../audio-bridge.js'
import {readCharacter} from './package.js'
export {readCharacter}
const channel='tsukinagi-koharu-v1'
const names='Neutral Happy Shy Laughing Thinking Curious Confused Relieved Excited Angry Sad Surprised Wink Listening Sleepy Sleeping Greeting Nod Shake Sway Reading Hop Blink Lips'.split(' ').concat(['Cute smile','Tearful','Ponytail','Look up','Writing','Window','Stretch','Tea','Ear flick','Tail wag','Chime','Head tilt'])
const aliases={laugh:'Laughing',think:'Thinking',anger:'Angry',smile:'Happy',headtilt:'Head tilt',earswiggle:'Ear flick',earwiggle:'Ear flick'}
const scenes={morning:'Morning',afternoon:'Morning',sunset:'Sunset',evening:'Sunset',twilight:'Twilight',midnight:'Midnight',night:'Midnight',transparent:'Clear',clear:'Clear'}
export async function mountAvatar(container,{character,outfits={},initial='default',title='Chat character',input,onTouch,controls={}}={}){
 if(!container)throw Error('Provide an element for the avatar panel')
 let defaults={},overrides=preferences(controls),available=names
 const looks=new Map(Object.entries(outfits))
 if(character)looks.set(initial,character)
 let frame,bridge,current,active,seq=0,disposed=false,cancel,voiceSession=0
 const send=(type,values={})=>frame?.contentWindow?.postMessage({channel,type,...values},location.origin)
 const typing=()=>{if(frame&&api.getState()?.mood!=='Thinking')api.play('Listening',1800)}
 const handleTouch=e=>{
  if(e.origin!==location.origin||e.source!==frame?.contentWindow||e.data?.channel!==channel||e.data.type!=='touch')return
  onTouch?.({zone:e.data.zone,action:e.data.action,x:e.data.x,y:e.data.y})
 }
 const api={
  getState(){return frame?.contentWindow?.tsMeshStatus?.()},
  get defaults(){return structuredClone(defaults)},get settings(){return structuredClone(active)},get frame(){return frame},get name(){return active?.name},get outfit(){return current},
  get looks(){return [...looks.keys()]},get moves(){return available.slice()},
  configure(values){
   if(disposed)throw Error('Player disposed')
   const patch=preferences(values)
   Object.assign(overrides,patch)
   if(!active.hasRoom&&patch.scene)patch.scene='Clear'
   Object.assign(active,patch)
   send('preferences',{values:patch})
   return api.settings
  },
  async setOutfit(key){
   if(disposed||!looks.has(key))throw Error('Unknown or unavailable outfit')
   const ticket=++seq;cancel?.()
   const pack=await readCharacter(looks.get(key))
   if(disposed||ticket!==seq)throw Error('Load superseded')
   const base={headGain:1,earGain:1,tailGain:1,blinkRate:1,irisSoft:-1,gazeLeft:75,gazeRight:75,gazeUp:65,gazeDown:65,deadZone:3,gazeDrift:0,rangeX:1.45,rangeY:1.2,response:1,sensitivity:1.35,returnAfter:0,follow:true,eyesOnly:true,blink:true,lips:true,interactive:true,indicator:true,accents:true,autoplay:false,tapLoop:false,pinShoulders:false,comfort:'calm',breath:1,physics:1,wind:.5,energy:1,gain:1.15,zoom:1,light:0,tears:1,flush:1,shoulderGuard:.88,skip:[],disabledMoves:[],...pack.cfg}
   Object.assign(pack.cfg,base,overrides)
   if(!pack.cfg.hasRoom)pack.cfg.scene='Clear'
   let options=names
   const next=document.createElement('iframe')
   next.title=title;next.style.cssText='display:block;width:100%;height:100%;border:0;color-scheme:light;background:transparent;visibility:hidden;position:absolute;inset:0'
   const url=new URL('./index.html?embed&shared',import.meta.url)
   if(url.origin!==location.origin)throw Error('Host the player on the chat origin')
   next.src=url.href
   await new Promise((ok,no)=>{
    const timeout=setTimeout(()=>finish('Player timed out. Check WebGL2, iframe permissions and player path.'),45000)
    function finish(error){
     clearTimeout(timeout);window.removeEventListener('message',receive);cancel=null
     if(error){next.remove();no(Error(error))}else ok()
    }
    function receive(e){
     if(e.origin!==location.origin||e.source!==next.contentWindow||e.data?.channel!==channel)return
     if(e.data.type==='requestCharacter')next.contentWindow.postMessage({channel,type:'character',pack},location.origin)
     if(e.data.type==='ready'){if(Array.isArray(e.data.available))options=['Neutral',...e.data.available];finish()}
     if(e.data.type==='error')finish(e.data.message||'Invalid character')
    }
    cancel=()=>finish('Load superseded')
    window.addEventListener('message',receive)
    container.append(next)
   })
   if(disposed||ticket!==seq){next.remove();throw Error('Load superseded')}
   voiceSession++;bridge?.destroy();frame?.remove();frame=next;frame.style.visibility='visible'
   frame.style.position='static';bridge=connectKoharu(frame);current=key;active=pack.cfg;defaults=base;available=options
   return api
  },
  followMouse(enabled=true){api.configure({follow:!!enabled})},
  setBackground(value){
   const scene=scenes[String(value).toLowerCase()]
   if(typeof scene!=='string'||(scene!=='Clear'&&!active.hasRoom))throw Error('Scene unavailable. Include room artwork on export.')
   send('scene',{scene})
  },
  setWeather(weather){if(!['Rain','Stars','Snow','Off'].includes(weather))throw Error('Unsupported weather');send('weather',{weather})},
  setZoom(zoom){if(!Number.isFinite(zoom))throw Error('Invalid zoom');send('zoom',{zoom})},
  setMotion(options){api.configure({...options,...options.tuning})},
  play(name,duration){
   const k=String(name).toLowerCase().replace(/[-_ ]/g,'')
   const move=names.find(n=>n.toLowerCase().replaceAll(' ','')===k)||(Object.hasOwn(aliases,k)&&aliases[k])
   if(!move)throw Error('Unknown move')
   if(active.disabledMoves?.includes(move)||!available.includes(move)||(move==='Lips'&&!active.lips))return 'Disabled'
   bridge.react(move,duration??({'Cute smile':2600,Tearful:4800,'Look up':2900,Ponytail:2400,Sad:6000,Angry:4200,Thinking:4700,Curious:3400,Confused:3500,Happy:3400,Excited:3100,Shy:3900,Laughing:2900,Relieved:3800,Surprised:2200,Sleepy:4100,Wink:1150,Listening:3200,Reading:3300}[move]??2400));return move
  },
  setThinking(enabled=true){send('pending',{enabled:!!enabled})},
  setMood(name,ms){return api.play(name,ms)},
  reply({text='',emotion,mood,duration}={}){const move=resolveMood(text,emotion||mood);return api.play(move,duration)},
  playAllMoves(){bridge.setAllMoves(true)},stopAllMoves(){bridge.setAllMoves(false)},
  blink(){bridge.blink()},
  attachAudio(...args){return bridge.attachAudio(...args)},attachStream(...args){return bridge.attachStream(...args)},
  attachAnalyser(...args){return bridge.attachAnalyser(...args)},
  async speak(audio,options){
   const turn=++voiceSession
   try{
    await bridge.attachAudio(audio,options)
    if(turn===voiceSession&&!disposed)await audio.play()
   }catch(e){if(turn===voiceSession&&!disposed){bridge.detachVoice();throw e}}
  },
  detachVoice(){voiceSession++;bridge.detachVoice()},
  destroy(){window.removeEventListener('message',handleTouch);disposed=true;seq++;cancel?.();input?.removeEventListener('input',typing);bridge?.destroy();frame?.remove()}
 }
 await api.setOutfit(initial)
 if(onTouch)window.addEventListener('message',handleTouch)
 input?.addEventListener('input',typing)
 return api
}
