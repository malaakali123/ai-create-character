export type Controls = Partial<Record<
  'follow'|'eyesOnly'|'blink'|'lips'|'pinShoulders'|'interactive'|'tapLoop'|'indicator'|'accents'|'autoplay',boolean
>> & Partial<Record<
  'blinkRate'|'headGain'|'earGain'|'tailGain'|'irisSoft'|'gazeLeft'|'gazeRight'|'gazeUp'|'gazeDown'|'deadZone'|'gazeDrift'|'rangeX'|'rangeY'|'response'|'sensitivity'|'returnAfter'|'zoom'|'energy'|'gain'|'physics'|'breath'|'wind'|'tears'|'flush'|'shoulderGuard'|'light',number
>> & {
  comfort?:'calm'|'reduced'|'still'
  scene?:'Twilight'|'Morning'|'Sunset'|'Midnight'|'Clear'
  weather?:'Stars'|'Snow'|'Rain'|'Off'
  personality?:'Friendly'|'Calm'|'Shy'|'Playful'|'Energetic'|'Serious'
  disabledMoves?:string[]
  skip?:string[]
}
export type AudioOptions={allowCorsAudio?:boolean,cues?:Array<{time:number,shape?:string,phone?:string}>}
export type VoiceSource =
  | {kind:'audio', audio:HTMLAudioElement, options?:AudioOptions}
  | {kind:'stream', stream:MediaStream}
  | {kind:'analyser', analyser:AnalyserNode, active?:()=>boolean}
export type TsukinagiAvatar={
  name:string
  frame:HTMLIFrameElement
  defaults:Controls
  settings:Controls & {hasRoom?:boolean}
  moves:string[]
  looks:string[]
  getState():Controls & {iris?:{offset:[number,number],eyes:Array<[number,number,number]|null>},mood:string,level:number,mouthOpen:number,playing:boolean,follow:boolean,comfort:string}|undefined
  configure(patch:Controls):Controls
  play(name:string,ms?:number):string
  setMood(name:string,ms?:number):string
  reply(msg:{text?:string,emotion?:string,duration?:number}):string
  setThinking(on?:boolean):void
  playAllMoves():void
  stopAllMoves():void
  followMouse(enabled:boolean):void
  setBackground(name:string):void
  setWeather(name:string):void
  setZoom(zoom:number):void
  setMotion(patch:Controls):void
  setOutfit(id:string):Promise<TsukinagiAvatar>
  blink():void
  speak(audio:HTMLAudioElement,options?:AudioOptions):Promise<void>
  attachAudio(audio:HTMLAudioElement,options?:AudioOptions):Promise<void>
  attachAnalyser(analyser:AnalyserNode,active?:()=>boolean):void
  attachStream(stream:MediaStream):Promise<void>
  detachVoice():void
  destroy():void
}
export interface Runtime {
  version:string
  mountAvatar(el:HTMLElement,opts:{character:string|Blob,outfits?:Record<string,string>,controls?:Controls,title?:string}):Promise<TsukinagiAvatar>
  unlockSpeech():Promise<void>|undefined
  preferences(values:unknown):Controls
  switches:Record<string,string>
  bounds:Record<string,[number,number,string]>
  choices:Record<string,string[]>
}
let loading:Promise<Runtime>|undefined
const current=()=> (window as unknown as {TsukinagiMesh?:Runtime}).TsukinagiMesh
export function loadPlayer(){
  if(loading)return loading
  loading=new Promise<Runtime>((resolve,reject)=>{
    const check=()=>{
      const api=current()
      if(api?.version==='mesh-3')resolve(api)
      else reject(new Error('Mixed Mesh player versions. Refresh the complete /ts-mesh folder.'))
    }
    if(current()){check();return}
    const el=document.createElement('script')
    el.type='module'
    el.src='/ts-mesh/register.js'
    el.onload=check
    el.onerror=()=>reject(new Error('Cannot load /ts-mesh/register.js'))
    document.head.append(el)
  })
  loading.catch(()=>{loading=undefined})
  return loading
}
// Call directly during the user's Enable voice / Join call gesture.
export function unlockMeshVoice(){
  const api=current()
  if(!api)throw new Error('Wait for the avatar to load before enabling voice.')
  return api.unlockSpeech()
}
