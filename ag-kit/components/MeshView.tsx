'use client'
import React,{useState,useEffect,useRef} from 'react'
import {loadPlayer} from './mesh-runtime'
import type {Controls,TsukinagiAvatar,VoiceSource} from './mesh-runtime'

export interface AssistantReplySignal {
  id:string
  text:string
  timestamp:number
  emotion?:string
  final?:boolean
}
type Action={move:string,duration:number}
export interface MeshProps {
  url:string
  characterId?:string
  outfits?:Record<string,string>
  posterImage?:string|null
  characterName?:string
  className?:string
  controls?:Controls|null
  voice?:VoiceSource|null
  isSpeaking?:boolean
  isThinking?:boolean
  latestReply?:AssistantReplySignal|null
  userTypingAt?:number
  showMoves?:boolean
  idleGapSec?:number
  onActor?:(actor:TsukinagiAvatar|null)=>void
  onIssue?:(error:Error)=>void
  getSource?:(url:string)=>Promise<string|Blob>
  reaction?:(text:string)=>{mood:string,duration:number}
  idleMove?:(age:number,recent:string[])=>Action
}
const err=(v:unknown)=>v instanceof Error?v:new Error(String(v))
function canPlay(a:TsukinagiAvatar,name:string){
  return a.moves.includes(name)&&!a.settings.disabledMoves?.includes(name)&&(name!=='Lips'||a.settings.lips!==false)
}
function play(a:TsukinagiAvatar,name:string,duration?:number){
  if(!canPlay(a,name))return
  return a.play(name,duration)
}
// The key isolates timers, audio and previous replies between different characters.
export default function MeshView(props:MeshProps){
  const key=JSON.stringify([props.characterId,props.url,props.outfits])
  return <Character key={key} {...props}/>
}
function Character(props:MeshProps){
  const {url,voice,latestReply,isThinking=false,userTypingAt=0,posterImage,characterName='Character'}=props
  const host=useRef<HTMLDivElement>(null)
  const [actor,setActor]=useState<TsukinagiAvatar|null>(null)
  const [failure,setFailure]=useState('')
  const [menu,setMenu]=useState(false)
  const [moves,setMoves]=useState<string[]>([])
  const [retry,setRetry]=useState(0)
  const latest=useRef(props)
  useEffect(()=>{latest.current=props})
  const last=useRef(0),lastTyping=useRef(0),seen=useRef(''),recent=useRef<string[]>([])
  const initial=useRef<Controls>({}),applied=useRef<Controls>({})
  const serialized=JSON.stringify(props.controls??{})
  useEffect(()=>{
    let closed=false,instance:TsukinagiAvatar|undefined
    const el=document.createElement('div')
    el.style.cssText='position:absolute;inset:0;overflow:hidden'
    host.current!.append(el)
    setFailure('')
    const start=async()=>{
      const p=latest.current
      const [api,character]=await Promise.all([loadPlayer(),p.getSource?p.getSource(url):url])
      if(closed)return
      const controls=api.preferences(latest.current.controls)
      const a=await api.mountAvatar(el,{character,outfits:p.outfits,controls,title:p.characterName})
      if(closed){a.destroy();return}
      instance=a
      initial.current=a.defaults
      applied.current=controls
      last.current=Date.now()
      if(!a.settings.autoplay&&!latest.current.isThinking&&!latest.current.isSpeaking&&!latest.current.latestReply)play(a,'Greeting',2000)
      setActor(a)
    }
    start().catch(e=>{if(!closed){setFailure(err(e).message);latest.current.onIssue?.(err(e))}})
    return ()=>{closed=true;instance?.destroy();el.remove()}
  },[url,retry])
  useEffect(()=>{
    if(!actor)return
    latest.current.onActor?.(actor)
    return ()=>latest.current.onActor?.(null)
  },[actor])
  useEffect(()=>{
    if(!actor)return
    const values:Controls=JSON.parse(serialized)
    const patch:Record<string,unknown>={}
    const prior=applied.current
    for(const k of Object.keys({...prior,...values}) as (keyof Controls)[]){
      const v=values[k]??initial.current[k]
      if(JSON.stringify(v)!==JSON.stringify(prior[k]))patch[k]=v
    }
    if(Object.keys(patch).length)actor.configure(patch)
    applied.current=values
    setMoves(actor.moves.filter(n=>canPlay(actor,n)))
  },[actor,serialized])

  const audio=voice?.kind==='audio'?voice.audio:null
  const options=voice?.kind==='audio'?voice.options:undefined
  const stream=voice?.kind==='stream'?voice.stream:null
  const analyser=voice?.kind==='analyser'?voice.analyser:null
  const active=voice?.kind==='analyser'?voice.active:undefined
  useEffect(()=>{
    if(!actor)return
    let closed=false
    const report=(e:unknown)=>{
      if(closed)return
      if(latest.current.onIssue)latest.current.onIssue(err(e))
      else console.warn('Mesh audio unavailable',err(e).message)
    }
    const detach=()=>actor.detachVoice()
    const attach=()=>{if(audio)actor.attachAudio(audio,options).catch(report)}
    if(analyser)actor.attachAnalyser(analyser,active)
    else if(stream)actor.attachStream(stream).catch(report)
    else if(audio){
      audio.addEventListener('playing',attach)
      for(const event of ['pause','ended','emptied','error','waiting'])audio.addEventListener(event,detach)
      if(!audio.paused&&!audio.ended)attach()
    }
    return ()=>{
      closed=true
      audio?.removeEventListener('playing',attach)
      for(const event of ['pause','ended','emptied','error','waiting'])audio?.removeEventListener(event,detach)
      detach()
    }
  },[actor,audio,options,analyser,active,stream])

  useEffect(()=>{
    if(!actor||!userTypingAt||props.isSpeaking||isThinking)return
    const now=Date.now()
    if(now-lastTyping.current<2800||now-userTypingAt>5000)return
    lastTyping.current=last.current=now
    play(actor,'Listening',1800)
  },[actor,userTypingAt,props.isSpeaking,isThinking])
  useEffect(()=>{
    if(!actor)return
    last.current=Date.now()
    actor.setThinking(isThinking)
  },[actor,isThinking])
  useEffect(()=>{
    if(!actor||!latestReply?.text||latestReply.final===false||isThinking||seen.current===latestReply.id)return
    seen.current=latestReply.id
    last.current=Date.now()
    const r=latest.current.reaction?.(latestReply.text)
    const move=latestReply.emotion||r?.mood
    if(move&&actor.moves.includes(move))play(actor,move,r?.duration??3600)
    else actor.reply({text:latestReply.text,emotion:latestReply.emotion})
  },[actor,latestReply,isThinking])
  useEffect(()=>{
    if(!actor)return
    let timer:ReturnType<typeof setTimeout>
    const schedule=()=>{
      const gap=Math.max(4,latest.current.idleGapSec??14)
      timer=setTimeout(()=>{
        const p=latest.current,s=actor.getState(),age=Date.now()-last.current
        if(!document.hidden&&!p.isSpeaking&&!p.isThinking&&!s?.playing&&!s?.level&&s?.mood==='Neutral'&&s.comfort==='calm'&&age>7500){
          const action=p.idleMove?.(age,recent.current)
          if(action&&play(actor,action.move,action.duration))recent.current=[action.move,...recent.current].slice(0,2)
        }
        schedule()
      },gap*1000)
    }
    schedule()
    return ()=>clearTimeout(timer)
  },[actor])
  return <div className={props.className} style={{position:'relative',overflow:'hidden',width:'100%',height:'100%',minHeight:320}}>
    <div ref={host} style={{position:'absolute',inset:0}}/>
    {!actor&&posterImage&&<img alt={characterName} src={posterImage} style={{width:'100%',height:'100%',objectFit:'contain',pointerEvents:'none'}}/>}
    {failure&&<div role="alert" style={{position:'absolute',bottom:10,padding:10,background:'#171326',color:'white'}}>{failure} <button onClick={()=>setRetry(n=>n+1)} type="button">Retry</button></div>}
    {actor&&props.showMoves!==false&&<div style={{position:'absolute',bottom:12,right:12,color:'white',background:'#151127df',borderRadius:14,padding:8,fontSize:13}}>
      {menu&&<div style={{maxHeight:210,overflow:'auto',display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:6}}>
        <button type="button" onClick={()=>actor.playAllMoves()}>All moves</button>
        <button type="button" onClick={()=>actor.stopAllMoves()}>Stop</button>
        {moves.map(n=><button key={n} type="button" onClick={()=>{last.current=Date.now();play(actor,n);setMenu(false)}}>{n}</button>)}
      </div>}
      <button type="button" aria-expanded={menu} onClick={()=>setMenu(!menu)}>✧ Moves</button>
    </div>}
  </div>
}
