'use client'
import Script from 'next/script'
import {useEffect,useRef,useState} from 'react'

export type Controls=Record<string,boolean|number|string|string[]>
export type Avatar = {
  name:string
  moves:string[]
  configure:(values:Controls)=>Controls
  play:(name:string,duration?:number)=>string
  setThinking:(enabled?:boolean)=>void
  setMood:(mood:string,duration?:number)=>string
  reply:(msg:{text?:string,emotion?:string,duration?:number})=>string
  playAllMoves:()=>void
  stopAllMoves:()=>void
  followMouse:(on:boolean)=>void
  setBackground:(scene:string)=>void
  setWeather:(weather:string)=>void
  setZoom:(zoom:number)=>void
  setMotion:(opts:Record<string,boolean|number|string>)=>void
  setOutfit:(id:string)=>Promise<Avatar>
  attachAudio:(audio:HTMLAudioElement,options?:object)=>Promise<void>
  attachStream:(stream:MediaStream)=>Promise<void>
  attachAnalyser:(analyser:AnalyserNode,isSpeaking?:()=>boolean)=>void
  speak:(audio:HTMLAudioElement,options?:object)=>Promise<void>
  detachVoice:()=>void
  blink:()=>void
  destroy:()=>void
}

declare global {
 interface Window {
  TsukinagiMesh?:{mountAvatar:(el:HTMLElement,options:{character:string,controls?:Controls,outfits?:Record<string,string>})=>Promise<Avatar>}
 }
}

export default function TsukinagiPanel({url,outfits,controls,onActor}:{url:string,controls?:Controls,outfits?:Record<string,string>,onActor:(a:Avatar|null)=>void}){
 const [ready,setReady]=useState(false)
 const [error,setError]=useState('')
 const host=useRef<HTMLDivElement>(null)
 const callback=useRef(onActor)
 useEffect(()=>{callback.current=onActor},[onActor])
 const controlKey=JSON.stringify(controls||{})
 const lookKey=JSON.stringify(outfits||{})
 useEffect(()=>{
  if(!ready||!host.current||!window.TsukinagiMesh)return
  let cancelled=false,actor:Avatar|undefined
  const node=document.createElement('div')
  node.style.cssText='position:relative;height:100%;width:100%;overflow:hidden'
  host.current.append(node)
  setError('')
  window.TsukinagiMesh.mountAvatar(node,{character:url,controls:JSON.parse(controlKey),outfits:JSON.parse(lookKey)})
    .then(result=>{if(cancelled)result.destroy();else{actor=result;callback.current(result)}})
    .catch(e=>{if(!cancelled)setError(String(e.message))})
  return ()=>{cancelled=true;callback.current(null);actor?.destroy();node.remove()}
 },[ready,url,lookKey,controlKey])
 return <>
  <Script src="/ts-mesh/register.js" type="module" strategy="afterInteractive"
   onReady={()=>setReady(true)} onError={()=>setError('Unable to load the player')}/>
  {error&&<p role="alert">{error}</p>}
  <div ref={host} style={{height:'100%',width:'100%',minHeight:320,position:'relative'}}/>
 </>
}
